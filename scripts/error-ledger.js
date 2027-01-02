#!/usr/bin/env node
"use strict";

/**
 * Error ledger — persistent, similarity-merged record of historical project
 * errors, with per-chapter collective re-checks, a 5-clean-check whitelist and
 * explicit external recurrence reopening.
 *
 * CLI (run from the repo root):
 *   node scripts/error-ledger.js list [--status=active|whitelisted|manual] [--json]
 *   node scripts/error-ledger.js show --id=<id> [--json]
 *   node scripts/error-ledger.js record --summary="..." [--key=...] [--detector=...]
 *        [--example="..."]... [--source="..."]... [--external] [--json]
 *   node scripts/error-ledger.js merge --from=<id>[,<id>...] --into=<id> [--force] [--json]
 *   node scripts/error-ledger.js reopen --id=<id> [--source=external] [--note="..."] [--json]
 *   node scripts/error-ledger.js check --run-id=<run> --chapter=<n|A|B|C>
 *        [--output-root=<step4 parent or book root>] [--data=...] [--include-excluded]
 *        [--fail-on-hit] [--json]
 *   node scripts/error-ledger.js seed [--force] [--data=...] [--json]
 *
 * Shared API (require this file): DETECTORS, createLedger, loadLedger,
 * saveLedger, recordError, mergeEntries, reopenEntry, runCheck, listEntries,
 * chapterOf, normalizeChapter, normalizeKey, tokenize, jaccard, findSimilarEntry,
 * buildSeedEntries, createSeedLedger, parseArgs, main, and helpers exported at
 * the bottom of this file.
 *
 * Write scope: this script, data/error-ledger.json, tests/workflow/error-ledger.test.js,
 * docs/error-ledger.md. It does not modify generated questions or evaluation files.
 */

const fs = require("node:fs");
const path = require("node:path");
const { detectSourceScaffolding } = require("../src/workflow/services/question-contract");

const SCRIPT_PATH = __filename;
const REPO_ROOT = path.resolve(__dirname, "..");
const LEDGER_VERSION = 1;

const DEFAULT_BOOK_ID = "Introduction to Geophysical Fluid Dynamics";
const DEFAULT_BOOK_ROOT = "/Users/xsc/d/try/book";
const DEFAULT_STEP4_ROOT = path.join(
  DEFAULT_BOOK_ROOT,
  DEFAULT_BOOK_ID,
  "earth corpus graphy-section-review",
  "step 04-knowledge-questions"
);
const DEFAULT_DATA_PATH = path.join(REPO_ROOT, "data", "error-ledger.json");

const DEFAULT_SETTINGS = Object.freeze({
  cleanChecksToWhitelist: 5,
  similarityThreshold: 0.5,
  maxExamples: 60,
  maxSources: 80,
  maxMatchesPerCheck: 25,
  maxEvents: 300,
  maxCheckHistory: 100,
});

const VALID_SEVERITIES = new Set(["low", "medium", "high"]);

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

function nowIso() {
  return new Date().toISOString();
}

function asArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function cleanText(value) {
  return String(value == null ? "" : value).replace(/\r\n/g, "\n").trim();
}

function cleanLine(value) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
}

function truncate(text, max = 160) {
  const s = cleanLine(text);
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function uniqueStrings(list) {
  const seen = new Set();
  const out = [];
  for (const item of asArray(list)) {
    if (typeof item !== "string") continue;
    const t = item.trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

// Keep existing items; append unseen strings up to cap. Returns a new array.
function appendUnique(existing, incoming, cap) {
  const out = asArray(existing).filter((x) => typeof x === "string").slice();
  const seen = new Set(out.map((x) => x.trim().toLowerCase()));
  for (const item of asArray(incoming)) {
    if (typeof item !== "string") continue;
    const t = item.trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    if (cap && out.length >= cap) break;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function normalizeSeverity(value) {
  const s = String(value == null ? "medium" : value).trim().toLowerCase();
  if (!s) return "medium";
  if (!VALID_SEVERITIES.has(s)) {
    throw new Error(`Invalid severity "${value}". Use one of: low, medium, high.`);
  }
  return s;
}

// ---------------------------------------------------------------------------
// Text normalisation, tokenisation and similarity
// ---------------------------------------------------------------------------

// Split camelCase so "optionTruth" and "correctOptions" tokenise as words.
function splitCamel(text) {
  return String(text == null ? "" : text)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
}

function normalizeText(text) {
  return splitCamel(String(text == null ? "" : text).normalize("NFKC"))
    .toLowerCase()
    .replace(/\bpost[-\s]?hoc\b/g, "posthoc")
    .replace(/\\[a-z]+/g, " ")
    .replace(/[`*_~$#]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Normalised family key: lowercase letters/digits/CJK joined with single "-".
function normalizeKey(value) {
  return splitCamel(String(value == null ? "" : value).normalize("NFKC"))
    .toLowerCase()
    .replace(/\bpost[-\s]?hoc\b/g, "posthoc")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "by", "with",
  "from", "as", "at", "is", "are", "was", "were", "be", "been", "being", "it",
  "its", "this", "that", "these", "those", "not", "no", "but", "if", "then",
  "than", "so", "such", "via", "per", "into", "over", "under", "after",
  "before", "when", "while", "which", "who", "whom", "whose", "what", "where",
  "why", "how", "all", "any", "each", "both", "either", "neither", "some",
  "more", "most", "less", "least", "very", "can", "could", "should", "would",
  "may", "might", "must", "will", "shall", "do", "does", "did", "done",
  "have", "has", "had", "having", "also", "about", "across", "between",
  "during", "within", "without", "up", "down", "out", "off", "only", "just",
  "same", "other", "another", "one", "two", "three", "four", "five", "i",
]);

const CJK_RUN_RE = /[\u3400-\u9fff\uf900-\ufaff]+/g;

// Latin/digit words plus CJK bigrams (so Chinese summaries also work without
// whitespace word boundaries).
function tokenize(text) {
  const norm = normalizeText(text);
  const tokens = [];
  const latin = norm.match(/[a-z0-9]+/g) || [];
  for (const tok of latin) {
    if (STOPWORDS.has(tok)) continue;
    tokens.push(tok);
  }
  const runs = norm.match(CJK_RUN_RE) || [];
  for (const run of runs) {
    if (run.length === 1) {
      tokens.push(run);
      continue;
    }
    for (let i = 0; i < run.length - 1; i += 1) tokens.push(run.slice(i, i + 2));
  }
  return tokens;
}

function tokenSet(text) {
  return new Set(tokenize(text));
}

function jaccard(a, b) {
  const A = a instanceof Set ? a : new Set(a);
  const B = b instanceof Set ? b : new Set(b);
  if (!A.size && !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  const union = A.size + B.size - inter;
  return union ? inter / union : 0;
}

function textSimilarity(a, b) {
  return jaccard(tokenSet(a), tokenSet(b));
}

function entryKeyTokens(entry) {
  return tokenSet(String(entry.key || "").replace(/-/g, " "));
}

function entryAliasTokens(entry) {
  return tokenSet((entry.aliases || []).map(normalizeKey).join(" ").replace(/-/g, " "));
}

function entryAllTokens(entry) {
  const parts = [
    entry.key,
    ...(entry.aliases || []),
    entry.summary,
    entry.description,
  ].filter(Boolean);
  return tokenSet(parts.join("\n"));
}

// Resolve a new report against existing families. Key equality wins; otherwise
// combine token Jaccard over (key, summary, description) and short key-phrase
// containment, taking the best score >= threshold.
function findSimilarEntry(ledger, probe = {}, options = {}) {
  const entries = ledger && Array.isArray(ledger.entries) ? ledger.entries : [];
  const settings = { ...DEFAULT_SETTINGS, ...(ledger && ledger.settings ? ledger.settings : {}) };
  const threshold = Number.isFinite(Number(options.threshold))
    ? Number(options.threshold)
    : Number(settings.similarityThreshold);
  const probeKey = probe.key ? normalizeKey(probe.key) : "";
  const probeText = [probe.key, probe.summary, probe.description].filter(Boolean).join("\n");
  const probeTokens = tokenSet(probeText);
  const probeKeyTokens = probeKey ? tokenSet(probeKey.replace(/-/g, " ")) : new Set();
  if (!probeTokens.size && !probeKey) return null;
  const normProbeText = normalizeText(probeText);

  let best = null;
  for (const entry of entries) {
    const entryKeyNorm = normalizeKey(entry.key || "");
    const aliasNorms = (entry.aliases || []).map((k) => normalizeKey(k)).filter(Boolean);

    if (probeKey && (probeKey === entryKeyNorm || aliasNorms.includes(probeKey))) {
      return { entry, score: 1, by: "key" };
    }

    const eKeyTokens = entryKeyTokens(entry);
    const eAliasTokens = entryAliasTokens(entry);
    const eAllTokens = entryAllTokens(entry);
    const comparisons = [
      ["tokens", jaccard(probeTokens, eAllTokens)],
      ["key-tokens", probeKeyTokens.size ? jaccard(probeKeyTokens, eKeyTokens) : 0],
      ["alias-tokens", probeKeyTokens.size ? jaccard(probeKeyTokens, eAliasTokens) : 0],
      ["key-in-entry", probeKeyTokens.size ? jaccard(probeKeyTokens, eAllTokens) : 0],
      ["entry-key-in-probe", jaccard(probeTokens, eKeyTokens)],
      ["entry-alias-in-probe", jaccard(probeTokens, eAliasTokens)],
    ];
    let bestComparison = comparisons.sort((a, b) => b[1] - a[1])[0];

    // A short multi-word family key (or alias) appearing verbatim in the probe
    // counts as a strong signal even if the rest of the summary adds noise.
    let bonus = 0;
    let bonusBy = null;
    const phrases = [entryKeyNorm, ...aliasNorms]
      .filter(Boolean)
      .map((k) => k.replace(/-/g, " "))
      .filter((p) => p.split(" ").length >= 2);
    for (const phrase of phrases) {
      if (normProbeText.includes(phrase)) {
        bonus = 0.8;
        bonusBy = "key-phrase";
        break;
      }
    }

    let score = bestComparison[1];
    let by = bestComparison[0];
    if (bonus > score) {
      score = bonus;
      by = bonusBy;
    }
    if (score >= threshold && (!best || score > best.score)) {
      best = { entry, score, by };
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Chapter helpers
// ---------------------------------------------------------------------------

// "7" / "07" / "Chapter 7" -> "7"; "A" / "Appendix A" -> "A". Kept uppercase
// for letter appendices so chapter A matches section key "A.2".
function normalizeChapter(value) {
  let s = String(value == null ? "" : value).trim();
  if (!s) return "";
  const m = /^(?:chapter|ch\.?|appendix)\s*([A-Za-z]|\d+)$/i.exec(s);
  if (m) s = m[1];
  if (/^\d+$/.test(s)) return String(Number(s));
  if (/^[A-Za-z]$/.test(s)) return s.toUpperCase();
  return s;
}

function chapterOf(row) {
  if (!row || typeof row !== "object") return null;
  const candidates = [row.sectionKey, row.sectionTitle, row.chunkTitle];
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    const text = String(candidate).trim();
    if (!text) continue;
    let m = /^\s*([A-Za-z]|\d+)(?:\.|\s|\)|:|$)/.exec(text);
    if (m) return /^\d+$/.test(m[1]) ? String(Number(m[1])) : m[1].toUpperCase();
    m =
      /^\s*(?:chapter|ch\.?|appendix)\s+([A-Za-z]|\d+)/i.exec(text) ||
      /\bSection\s+([A-Za-z]|\d+)(?:\.|\b)/i.exec(text);
    if (m) return /^\d+$/.test(m[1]) ? String(Number(m[1])) : m[1].toUpperCase();
  }
  return null;
}

// ---------------------------------------------------------------------------
// Ledger persistence
// ---------------------------------------------------------------------------

function createLedger(options = {}) {
  const now = options.now || nowIso();
  const settings = { ...DEFAULT_SETTINGS, ...(options.settings || {}) };
  if (!Number.isFinite(Number(settings.cleanChecksToWhitelist)) || Number(settings.cleanChecksToWhitelist) < 1) {
    throw new Error("settings.cleanChecksToWhitelist must be a positive integer");
  }
  return {
    version: LEDGER_VERSION,
    description:
      "Persistent error ledger for debugging: historical project error families, similarity-merged records, per-chapter rechecks, whitelist after 5 consecutive clean checks, external recurrence reopening.",
    createdAt: now,
    updatedAt: now,
    settings,
    entries: [],
    checks: [],
  };
}

function normalizeEntry(raw, index) {
  const at = raw && raw.createdAt ? raw.createdAt : nowIso();
  const detector = raw && raw.detector ? String(raw.detector) : null;
  const entry = {
    id: raw && raw.id ? String(raw.id) : `entry-${index + 1}`,
    key: raw && raw.key ? normalizeKey(raw.key) : normalizeKey((raw && raw.summary) || `entry-${index + 1}`),
    aliases: uniqueStrings((raw && raw.aliases) || []).map(normalizeKey).filter(Boolean),
    summary: cleanText((raw && raw.summary) || ""),
    description: cleanText((raw && raw.description) || ""),
    severity: VALID_SEVERITIES.has(String((raw && raw.severity) || "").toLowerCase())
      ? String(raw.severity).toLowerCase()
      : "medium",
    detector,
    manual: !detector,
    status: raw && raw.status === "whitelisted" ? "whitelisted" : "active",
    occurrences: Math.max(0, Number(raw && raw.occurrences) || 0),
    examples: uniqueStrings((raw && raw.examples) || []),
    sources: uniqueStrings((raw && raw.sources) || []),
    createdAt: at,
    updatedAt: (raw && raw.updatedAt) || at,
    lastSeenAt: raw && raw.lastSeenAt ? raw.lastSeenAt : null,
    lastSeenRunId: raw && raw.lastSeenRunId ? raw.lastSeenRunId : null,
    lastSeenChapter: raw && raw.lastSeenChapter ? String(raw.lastSeenChapter) : null,
    lastSeenItemIds: uniqueStrings((raw && raw.lastSeenItemIds) || []),
    lastCheckAt: raw && raw.lastCheckAt ? raw.lastCheckAt : null,
    lastCheckRunId: raw && raw.lastCheckRunId ? raw.lastCheckRunId : null,
    lastCheckChapter: raw && raw.lastCheckChapter ? String(raw.lastCheckChapter) : null,
    lastCleanAt: raw && raw.lastCleanAt ? raw.lastCleanAt : null,
    lastMatches: Array.isArray(raw && raw.lastMatches) ? raw.lastMatches : [],
    lastMatchCount: Math.max(0, Number(raw && raw.lastMatchCount) || 0),
    consecutiveClean: Math.max(0, Number(raw && raw.consecutiveClean) || 0),
    totalChecks: Math.max(0, Number(raw && raw.totalChecks) || 0),
    cleanChecks: Math.max(0, Number(raw && raw.cleanChecks) || 0),
    whitelistedAt: raw && raw.whitelistedAt ? raw.whitelistedAt : null,
    previousWhitelistedAt: raw && raw.previousWhitelistedAt ? raw.previousWhitelistedAt : null,
    reopenedAt: raw && raw.reopenedAt ? raw.reopenedAt : null,
    recurred: Boolean(raw && raw.recurred),
    recurrenceCount: Math.max(0, Number(raw && raw.recurrenceCount) || 0),
    lastRecurrenceSource: raw && raw.lastRecurrenceSource ? String(raw.lastRecurrenceSource) : null,
    lastRecurrenceAt: raw && raw.lastRecurrenceAt ? raw.lastRecurrenceAt : null,
    events: Array.isArray(raw && raw.events) ? raw.events.slice() : [],
  };
  if (entry.aliases.includes(entry.key)) entry.aliases = entry.aliases.filter((a) => a !== entry.key);
  // A whitelisted manual entry has no detector to have passed clean checks;
  // preserve the recorded state as-is, only the flag is derived from detector.
  entry.manual = !entry.detector;
  return entry;
}

function normalizeLedger(raw, options = {}) {
  const now = options.now || nowIso();
  const base = createLedger({ now });
  const source = raw && typeof raw === "object" ? raw : {};
  const ledger = {
    ...base,
    ...source,
    version: LEDGER_VERSION,
    createdAt: source.createdAt || now,
    updatedAt: source.updatedAt || now,
    settings: { ...base.settings, ...(source.settings || {}) },
    entries: Array.isArray(source.entries) ? source.entries.map(normalizeEntry) : [],
    checks: Array.isArray(source.checks) ? source.checks.slice() : [],
  };
  return ledger;
}

function loadLedger(dataPath = DEFAULT_DATA_PATH, options = {}) {
  const resolved = path.resolve(dataPath || DEFAULT_DATA_PATH);
  if (!fs.existsSync(resolved)) {
    if (options.allowMissing) return createLedger({ now: options.now });
    throw new Error(`Ledger not found at ${resolved}. Run "node scripts/error-ledger.js seed" or record an error first.`);
  }
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(resolved, "utf8"));
  } catch (err) {
    throw new Error(`Failed to parse ledger ${resolved}: ${err.message}`);
  }
  return normalizeLedger(raw, options);
}

function saveLedger(dataPath, ledger) {
  const resolved = path.resolve(dataPath || DEFAULT_DATA_PATH);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const tmp = `${resolved}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const json = JSON.stringify(ledger, null, 2) + "\n";
  fs.writeFileSync(tmp, json);
  fs.renameSync(tmp, resolved);
  return resolved;
}

function findEntry(ledger, idOrKey) {
  if (!ledger || !Array.isArray(ledger.entries)) return null;
  const needle = String(idOrKey == null ? "" : idOrKey).trim();
  if (!needle) return null;
  const byId = ledger.entries.find((e) => e.id === needle);
  if (byId) return byId;
  const nk = normalizeKey(needle);
  return (
    ledger.entries.find(
      (e) => e.key === nk || (e.aliases || []).some((a) => normalizeKey(a) === nk)
    ) || null
  );
}

function pushEvent(entry, event, at, limit = DEFAULT_SETTINGS.maxEvents) {
  if (!Array.isArray(entry.events)) entry.events = [];
  entry.events.push({ at, ...event });
  if (limit && entry.events.length > limit) {
    entry.events = entry.events.slice(-limit);
  }
}

// ---------------------------------------------------------------------------
// Detector 1 — source scaffolding
// ---------------------------------------------------------------------------

const SOURCE_TEXT_FIELDS = [
  "question",
  "stem",
  "statement",
  "rationale",
  "thinking",
  "answer",
  "referenceAnswer",
];
const SOURCE_PUBLIC_FIELDS = new Set(["question", "stem", "statement"]);

function collectItemTexts(row) {
  const texts = [];
  for (const field of SOURCE_TEXT_FIELDS) {
    if (typeof row[field] === "string" && row[field].trim()) {
      texts.push({ field, text: row[field], public: SOURCE_PUBLIC_FIELDS.has(field) });
    }
  }
  if (Array.isArray(row.options)) {
    row.options.forEach((opt, idx) => {
      if (opt && typeof opt.text === "string" && opt.text.trim()) {
        texts.push({
          field: `options[${opt.label || idx}].text`,
          text: opt.text,
          public: true,
        });
      }
    });
  }
  return texts;
}

// The shared helper is intentionally broad. These are the only false-positive
// shapes we suppress, all aligned with its documented intent ("source term"
// is a mathematical term; "during the passage of a wave" is physical; a
// citation "as discussed by Author (2001)" is literature, not scaffolding).
function isBenignScaffoldingOccurrence(hit, before, after) {
  const h = hit.toLowerCase();
  if (h === "by source") return true; // "error types by source" = by origin
  if (/(?:^|\s)source$/.test(h) && /^\s*(?:terms?|equations?|functions?|coefficients?|variables?|fields?)\b/i.test(after)) {
    return true; // "in the source terms", "from the source equation"
  }
  if (/(?:^|\s)passage$/.test(h) && /^\s+of\b/i.test(after)) return true; // "the passage of a gravity wave"
  if (/^from the source$/.test(h) && /away\s*$/.test(before)) return true; // "away from the source"
  if (h === "as discussed" && /^\s+(?:for example\s+)?by\s+[A-Z]/.test(after)) return true; // citation
  return false;
}

function hasNonBenignScaffolding(text) {
  const hit = detectSourceScaffolding(text);
  if (!hit) return null;
  const lower = text.toLowerCase();
  const h = hit.toLowerCase();
  let idx = lower.indexOf(h);
  while (idx !== -1) {
    const before = lower.slice(Math.max(0, idx - 24), idx);
    // Keep original case in `after` so the citation guard can recognise an
    // author name ("as discussed by Burchard ...") while other guards use /i.
    const after = text.slice(idx + h.length, idx + h.length + 48);
    if (!isBenignScaffoldingOccurrence(hit, before, after)) {
      const excerpt = truncate(
        text.slice(Math.max(0, idx - 70), idx + hit.length + 90),
        170
      );
      return { hit, excerpt };
    }
    idx = lower.indexOf(h, idx + Math.max(1, h.length));
  }
  return null;
}

function scanSourceScaffoldingRow(row) {
  const matches = [];
  const texts = collectItemTexts(row);
  for (const { field, text, public: isPublic } of texts) {
    const found = hasNonBenignScaffolding(text);
    if (!found) continue;
    matches.push({
      itemId: String(row.id || row.questionId || "(no id)"),
      kind: row.kind || row.assessmentKind || "",
      sectionKey: row.sectionKey || row.sectionTitle || "",
      field,
      public: isPublic,
      code: "source_scaffolding",
      codes: ["source_scaffolding"],
      hit: found.hit,
      reason: `${isPublic ? "public" : "non-public"} text references an unprovided discourse: "${found.hit}"`,
      excerpt: found.excerpt,
    });
  }
  return matches;
}

// ---------------------------------------------------------------------------
// Detector 2 — notation generic / missing / mislabelled
// ---------------------------------------------------------------------------

const OBJECTIVE_KIND_SET = new Set([
  "truefalse", "true_false", "tf", "boolean",
  "singlechoice", "single_choice", "sc", "single",
  "multichoice", "multi_choice", "mc", "multi", "multiplechoice",
]);

function isObjectiveItem(row) {
  if (!row) return false;
  const kind = String(row.kind || row.assessmentKind || row.questionType || "").toLowerCase();
  if (OBJECTIVE_KIND_SET.has(kind)) return true;
  if (Array.isArray(row.options) && row.options.length) return true;
  return (
    row.correctOption !== undefined ||
    row.correctOptions !== undefined ||
    row.expectedAnswer !== undefined
  );
}

function itemBodyText(row) {
  const parts = [
    row.question,
    row.stem,
    row.statement,
    ...(Array.isArray(row.options) ? row.options.map((o) => (o && o.text) || "") : []),
    row.rationale,
    row.thinking,
    row.answer,
    row.referenceAnswer,
  ];
  return parts.filter((p) => typeof p === "string" && p.trim()).join("\n");
}

function itemPublicText(row) {
  const parts = [
    row.question,
    row.stem,
    row.statement,
    ...(Array.isArray(row.options) ? row.options.map((o) => (o && o.text) || "") : []),
  ];
  return parts.filter((p) => typeof p === "string" && p.trim()).join("\n");
}

function normalizeSymbolName(raw) {
  return String(raw == null ? "" : raw)
    .trim()
    .replace(/^\$+|\$+$/g, "")
    .replace(/\\/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Expand notationSymbols (or the markdown bullets as a fallback) into entries.
// Combined symbols such as "$U,V$" become U and V; "$T_p$" stays T_p.
function expandNotationSymbols(row) {
  const entries = [];
  const add = (rawSym, definition) => {
    const full = normalizeSymbolName(rawSym);
    const def = cleanLine(definition || "");
    const parts = full.split(/\s*[,;/]\s*/).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) entries.push({ name: part, full, def, raw: rawSym });
  };
  if (Array.isArray(row.notationSymbols) && row.notationSymbols.length) {
    for (const item of row.notationSymbols) {
      if (!item) continue;
      if (typeof item === "string") add(item, "");
      else add(item.symbol || item.name || "", item.definition || item.def || "");
    }
    return entries;
  }
  const text = String(row.notation || "");
  if (!text) return entries;
  const body = text.split(/\*\*Assumptions/i)[0];
  for (const line of body.split(/\r?\n/)) {
    const m = /^\s*[-*]\s*(.+?)\s*[—–]\s*(.+)$/.exec(line) || /^\s*[-*]\s*(.+?)\s+-\s+(.+)$/.exec(line);
    if (m) add(m[1], m[2]);
  }
  return entries;
}

function notationPreAssumptions(notation) {
  return String(notation || "").split(/\*\*Assumptions/i)[0];
}

function notationMentionsSymbol(row, entries, symbol) {
  if (entries.some((e) => e.name === symbol)) return true;
  const pre = notationPreAssumptions(row.notation);
  if (!pre) return false;
  const re = new RegExp(`(^|[^A-Za-z])${escapeRegExp(symbol)}([^A-Za-z]|$)`);
  return re.test(pre);
}

function notationExcerpt(row) {
  const notation = String(row.notation || "");
  if (!notation.trim()) return "(no notation legend)";
  const pre = notationPreAssumptions(notation);
  const bullets = pre
    .split(/\r?\n/)
    .filter((l) => /^\s*[-*]/.test(l))
    .map((l) => cleanLine(l.replace(/^\s*[-*]\s*/, "")));
  if (!bullets.length) return truncate(pre, 160);
  return truncate(bullets.join(" | "), 170);
}

// Deterministic notation checks. Each rule is item-aware: it only fires when
// the notation definition conflicts with how the item itself uses the symbol.
function detectNotationIssues(row) {
  const issues = [];
  if (!row || typeof row !== "object") return issues;
  const notation = cleanText(row.notation);
  const publicText = itemPublicText(row);
  const bodyText = itemBodyText(row);
  const entries = expandNotationSymbols(row);
  const hasMathInPublic = /\$[^$]+\$|\\\(|\\\[/.test(publicText);
  const noMathPlaceholder = /no mathematical symbols are used|symbols follow the definitions/i.test(notation);
  const objective = isObjectiveItem(row);
  const substantive = entries.length > 0 || (hasMathInPublic && !noMathPlaceholder);

  if (objective && !notation) {
    issues.push({
      code: "missing_notation",
      message: "objective item has no notation legend",
    });
  }
  if (
    objective &&
    notation &&
    entries.length === 0 &&
    hasMathInPublic &&
    !noMathPlaceholder
  ) {
    issues.push({
      code: "empty_notation_symbols",
      message: "objective item uses mathematical symbols but notationSymbols is empty",
    });
  }
  if (notation && substantive) {
    const source = row.notationSource ? String(row.notationSource) : "";
    if (!/^llm-notation-audit/.test(source)) {
      issues.push({
        code: "unaudited_notation_source",
        message: source
          ? `notationSource "${source}" is not an llm-notation-audit source`
          : "notation has no llm-notation-audit notationSource (legacy or generic dictionary)",
      });
    }
  }

  const findEntries = (name) => entries.filter((e) => e.name === name);

  // U = "horizontal velocity scale" while the item's U is an absolute-velocity component.
  if (/absolute velocity/i.test(publicText)) {
    for (const e of findEntries("U")) {
      if (/horizontal velocity scale/i.test(e.def)) {
        issues.push({
          code: "u_horizontal_velocity_scale",
          message: '"$U$ — horizontal velocity scale" conflicts with the item\'s absolute-velocity usage',
        });
      }
    }
    if (/\bV\b/.test(publicText) && !notationMentionsSymbol(row, entries, "V")) {
      issues.push({
        code: "missing_symbol_v",
        message: "public text uses V (absolute-velocity component) but the notation has no V entry",
      });
    }
  }

  // S = salinity while the item's S is the advection-diffusion source term.
  if (/source\s+term/i.test(publicText) && !/salinity|\bsalt\b/i.test(publicText)) {
    for (const e of findEntries("S")) {
      if (/salinity/i.test(e.def)) {
        issues.push({
          code: "s_salinity_for_source_term",
          message: '"$S$ — salinity" conflicts with the item\'s source term S',
        });
      }
    }
  }

  // c = phase speed while the item's c is a concentration field.
  if (/concentration/i.test(publicText) && !/phase speed|phase velocity|\bwave\b/i.test(publicText)) {
    for (const e of findEntries("c")) {
      if (/phase speed|phase velocity/i.test(e.def)) {
        issues.push({
          code: "c_phase_speed_for_concentration",
          message: '"$c$ — phase speed" conflicts with the item\'s concentration usage',
        });
      }
    }
  }

  // T = temperature while the item's T is a period / final time.
  if (
    /(?:orbital |ambient |rotation )?period|final time|time interval|fixed final time/i.test(publicText) &&
    !/temperature/i.test(publicText)
  ) {
    for (const e of findEntries("T")) {
      if (/temperature/i.test(e.def)) {
        issues.push({
          code: "t_temperature_for_period_or_time",
          message: '"$T$ — temperature" conflicts with the item\'s period/final-time usage',
        });
      }
    }
  }

  // p / P = pressure while the item's p/P is a period.
  if (/period/i.test(publicText) && !/pressure/i.test(publicText)) {
    for (const e of [...findEntries("p"), ...findEntries("P")]) {
      if (/pressure/i.test(e.def)) {
        issues.push({
          code: "p_pressure_for_period",
          message: '"$p$ — pressure" conflicts with the item\'s period usage',
        });
        break;
      }
    }
  }

  // φ = latitude while the item's φ is a phase angle.
  if (/phase/i.test(publicText) && !/latitude/i.test(publicText)) {
    for (const e of entries) {
      if (/^(?:phi|varphi|φ|ϕ)$/i.test(e.name) && /latitude/i.test(e.def)) {
        issues.push({
          code: "phi_latitude_for_phase",
          message: '"$φ$ — latitude" conflicts with the item\'s phase-angle usage',
        });
        break;
      }
    }
  }

  // f = 2Ω sin φ on an f-plane item whose f is the constant 2Ω. The old
  // generic dictionary stored the whole formula as one symbol entry, so match
  // either the "$f$" entry or the "$f=2\\Omega\\sin\\varphi$" entry.
  const fPlaneContext = /f\s*=\s*2\s*\\?Omega|f\s*=\s*2\s*Ω|rotating plane|f-plane|constant \$?f\$?/i.test(publicText);
  const usesLatitude = /latitude|sin\s*\(?\s*\\?varphi|sin\s*\(?\s*φ|sin\s*\(?\s*\\?phi\b/i.test(publicText);
  if (fPlaneContext && !usesLatitude) {
    for (const e of entries) {
      const isF = e.name === "f" || /^f\s*=/.test(e.full) || /coriolis parameter/i.test(e.def);
      const blob = `${e.full} ${e.def}`;
      if (isF && /\bsin\b/i.test(blob) && /(?:omega|ω)/i.test(blob) && /(?:varphi|phi|φ)/i.test(blob)) {
        issues.push({
          code: "f_sin_latitude_on_f_plane",
          message: '"$f = 2Ω sin φ$" conflicts with the item\'s f-plane / f=2Ω setting',
        });
        break;
      }
    }
  }

  return issues;
}

function scanNotationRow(row) {
  const issues = detectNotationIssues(row);
  if (!issues.length) return [];
  const codes = issues.map((i) => i.code);
  return [
    {
      itemId: String(row.id || row.questionId || "(no id)"),
      kind: row.kind || row.assessmentKind || "",
      sectionKey: row.sectionKey || row.sectionTitle || "",
      field: "notation",
      public: isObjectiveItem(row),
      code: codes[0],
      codes,
      reason: issues.map((i) => i.message).join("; "),
      excerpt: notationExcerpt(row),
    },
  ];
}

// ---------------------------------------------------------------------------
// Detector 3 — optionTruth / answer-key mismatch
// ---------------------------------------------------------------------------

function normalizeTruthValue(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (["true", "t", "yes", "y", "1"].includes(s)) return true;
    if (["false", "f", "no", "n", "0"].includes(s)) return false;
  }
  if (value && typeof value === "object") {
    if (Object.prototype.hasOwnProperty.call(value, "truth")) return normalizeTruthValue(value.truth);
    if (Object.prototype.hasOwnProperty.call(value, "value")) return normalizeTruthValue(value.value);
  }
  return null;
}

function truthyLabelsFromOptionTruth(optionTruth) {
  const truthy = [];
  const rawKeys = Object.keys(optionTruth || {});
  for (const rawKey of rawKeys) {
    const value = normalizeTruthValue(optionTruth[rawKey]);
    if (value === true) truthy.push(String(rawKey).trim().toUpperCase());
  }
  return truthy;
}

function normalizeLabel(label) {
  return String(label == null ? "" : label).trim().toUpperCase();
}

function labelsEqual(a, b) {
  const A = [...new Set(a.map(normalizeLabel))].sort();
  const B = [...new Set(b.map(normalizeLabel))].sort();
  return A.length === B.length && A.every((x, i) => x === B[i]);
}

function detectOptionTruthIssues(row) {
  const issues = [];
  if (!row || typeof row !== "object") return issues;
  const kind = String(row.kind || row.assessmentKind || "").toLowerCase();
  const isTF = ["truefalse", "true_false", "tf", "boolean"].includes(kind);
  const isSC = ["singlechoice", "single_choice", "sc", "single"].includes(kind);
  const isMC = ["multichoice", "multi_choice", "mc", "multi", "multiplechoice"].includes(kind);
  if (!isTF && !isSC && !isMC) return issues;

  const labels = Array.isArray(row.options)
    ? row.options.map((o) => normalizeLabel(o && o.label)).filter(Boolean)
    : [];
  const labelSet = new Set(labels);
  const ot = row.optionTruth;

  if (isTF) {
    let expected = null;
    if (Object.prototype.hasOwnProperty.call(row, "expectedAnswer")) {
      expected = normalizeTruthValue(row.expectedAnswer);
      if (expected === null) {
        issues.push({ code: "invalid_tf_expected_answer", message: `expectedAnswer "${row.expectedAnswer}" is not boolean` });
      }
    } else if (row.correctOption !== undefined && /^(?:t|f|true|false)$/i.test(String(row.correctOption).trim())) {
      expected = normalizeTruthValue(row.correctOption);
    } else {
      issues.push({ code: "missing_tf_expected_answer", message: "trueFalse item has no expectedAnswer" });
    }

    // Structured conclusion / answer fields that must agree with expectedAnswer.
    const comparisonFields = ["conclusion", "expected", "correctAnswer"];
    for (const field of comparisonFields) {
      if (!Object.prototype.hasOwnProperty.call(row, field)) continue;
      const v = normalizeTruthValue(row[field]);
      if (v === null) continue;
      if (expected !== null && v !== expected) {
        issues.push({
          code: "tf_conclusion_expected_mismatch",
          message: `${field} (${v}) disagrees with expectedAnswer (${expected})`,
        });
      }
    }
    if (Object.prototype.hasOwnProperty.call(row, "answer") && expected !== null) {
      const answerTruth = normalizeTruthValue(row.answer);
      if (answerTruth !== null && answerTruth !== expected) {
        issues.push({
          code: "tf_conclusion_expected_mismatch",
          message: `answer (${answerTruth}) disagrees with expectedAnswer (${expected})`,
        });
      }
    }

    if (ot && typeof ot === "object" && !Array.isArray(ot) && expected !== null) {
      const entries = Object.keys(ot).map((k) => ({ key: normalizeLabel(k), val: normalizeTruthValue(ot[k]) }));
      if (entries.some((e) => e.val === null)) {
        issues.push({ code: "invalid_option_truth", message: "trueFalse optionTruth contains a non-boolean value" });
      } else {
        const truthy = entries.filter((e) => e.val === true).map((e) => e.key);
        let consistent;
        if (expected === true) {
          consistent = truthy.length > 0 && !truthy.every((k) => normalizeTruthValue(k) === false);
        } else {
          consistent = truthy.every((k) => normalizeTruthValue(k) === false);
        }
        if (!consistent) {
          issues.push({
            code: "tf_option_truth_expected_mismatch",
            message: `optionTruth true set [${truthy.join(",")}] disagrees with expectedAnswer ${expected}`,
          });
        }
      }
    }
    return issues;
  }

  // MC / SC
  let key = [];
  if (isMC) {
    if (Array.isArray(row.correctOptions)) key = row.correctOptions.map(normalizeLabel);
    else if (row.correctOption !== undefined && row.correctOption !== null) key = [normalizeLabel(row.correctOption)];
    if (!key.length) {
      issues.push({ code: "missing_answer_key", message: "multiChoice item has no correctOptions key" });
    }
    if (new Set(key).size !== key.length) {
      issues.push({ code: "duplicate_key_labels", message: `correctOptions contains duplicates: [${key.join(",")}]` });
    }
    for (const k of key) {
      if (labels.length && !labelSet.has(k)) {
        issues.push({ code: "key_label_not_in_options", message: `key label "${k}" is not present in options [${labels.join(",")}]` });
      }
    }
  } else {
    if (row.correctOption !== undefined && row.correctOption !== null && String(row.correctOption).trim()) {
      key = [normalizeLabel(row.correctOption)];
    } else if (Array.isArray(row.correctOptions) && row.correctOptions.length === 1) {
      key = [normalizeLabel(row.correctOptions[0])];
    }
    if (!key.length) {
      issues.push({ code: "missing_answer_key", message: "singleChoice item has no correctOption key" });
    }
    for (const k of key) {
      if (labels.length && !labelSet.has(k)) {
        issues.push({ code: "key_label_not_in_options", message: `key label "${k}" is not present in options [${labels.join(",")}]` });
      }
    }
    if (Array.isArray(row.correctOptions) && row.correctOption !== undefined && row.correctOptions.length) {
      if (!labelsEqual(row.correctOptions, key)) {
        issues.push({
          code: "key_field_conflict",
          message: `correctOptions [${row.correctOptions.join(",")}] conflicts with correctOption "${row.correctOption}"`,
        });
      }
    }
  }

  // If optionTruth is absent, only key-structure checks run. If present, every
  // option must have a truth value and the true set must equal the key.
  if (ot === undefined || ot === null) return issues;
  if (typeof ot !== "object" || Array.isArray(ot)) {
    issues.push({ code: "invalid_option_truth", message: "optionTruth is not an object" });
    return issues;
  }
  const otKeys = Object.keys(ot).map(normalizeLabel);
  const parsed = {};
  let invalid = false;
  for (const rawKey of Object.keys(ot)) {
    const v = normalizeTruthValue(ot[rawKey]);
    if (v === null) invalid = true;
    parsed[normalizeLabel(rawKey)] = v === true;
  }
  if (invalid) {
    issues.push({ code: "invalid_option_truth", message: "optionTruth contains a non-boolean truth value" });
  }
  if (labels.length) {
    const missing = labels.filter((l) => !otKeys.includes(l));
    if (missing.length) {
      issues.push({
        code: "incomplete_option_truth",
        message: `optionTruth is missing labels [${missing.join(",")}]`,
      });
    }
    const extra = otKeys.filter((k) => !labelSet.has(k));
    if (extra.length) {
      issues.push({
        code: "option_truth_label_not_in_options",
        message: `optionTruth has labels not present in options: [${extra.join(",")}]`,
      });
    }
  }
  const truthy = Object.keys(parsed).filter((k) => parsed[k] === true).sort();
  const keySet = key.slice().sort();
  if (!labelsEqual(truthy, keySet)) {
    issues.push({
      code: "option_truth_key_mismatch",
      message: `optionTruth true set [${truthy.join(",")}] does not equal key [${keySet.join(",")}]`,
    });
  }
  return issues;
}

function scanOptionTruthRow(row) {
  const issues = detectOptionTruthIssues(row);
  if (!issues.length) return [];
  const codes = issues.map((i) => i.code);
  return [
    {
      itemId: String(row.id || row.questionId || "(no id)"),
      kind: row.kind || row.assessmentKind || "",
      sectionKey: row.sectionKey || row.sectionTitle || "",
      field: "optionTruth/key",
      public: false,
      code: codes[0],
      codes,
      reason: issues.map((i) => i.message).join("; "),
      excerpt: truncate(
        [
          `key=${JSON.stringify(
            row.kind === "multiChoice"
              ? row.correctOptions
              : row.kind === "singleChoice"
              ? row.correctOption
              : row.expectedAnswer
          )}`,
          row.optionTruth ? `optionTruth=${JSON.stringify(row.optionTruth)}` : "",
        ]
          .filter(Boolean)
          .join(" "),
        170
      ),
    },
  ];
}

// ---------------------------------------------------------------------------
// Detector registry
// ---------------------------------------------------------------------------

const DETECTORS = Object.freeze({
  source_scaffolding: Object.freeze({
    name: "source_scaffolding",
    label: "source scaffolding / unprovided-discourse references",
    description:
      "Uses question-contract detectSourceScaffolding on public question/stem/statement/options and on rationale/thinking/answer/referenceAnswer. Suppresses only the helper's known benign shapes (mathematical 'source terms', adverbial 'by source', physical 'passage of a wave', 'away from the source', literature 'as discussed by Author').",
    detect(rows) {
      const matches = [];
      for (const row of rows) matches.push(...scanSourceScaffoldingRow(row));
      return matches;
    },
  }),
  notation_generic_or_missing: Object.freeze({
    name: "notation_generic_or_missing",
    label: "generic / missing / mislabelled notation",
    description:
      "Flags objective items without a notation legend, substantive notation without an llm-notation-audit notationSource, empty notationSymbols on items that use math, and item-aware conflicts: U='horizontal velocity scale' for absolute velocity / missing V; S='salinity' for a source term; c='phase speed' for concentration; T='temperature' for period/final time; p='pressure' for period; φ='latitude' for phase; f=2Ω sinφ on an f-plane.",
    detect(rows) {
      const matches = [];
      for (const row of rows) matches.push(...scanNotationRow(row));
      return matches;
    },
  }),
  option_truth_key_mismatch: Object.freeze({
    name: "option_truth_key_mismatch",
    label: "optionTruth / answer-key mismatch",
    description:
      "Compares MC correctOptions and SC correctOption with the true set of optionTruth when present; validates key labels; checks trueFalse expectedAnswer against conclusion/optionTruth when present. Structural only: semantic key defects live in the manual answer-key-defect family.",
    detect(rows) {
      const matches = [];
      for (const row of rows) matches.push(...scanOptionTruthRow(row));
      return matches;
    },
  }),
});

const DETECTOR_NAMES = Object.keys(DETECTORS);

// ---------------------------------------------------------------------------
// Record / merge / reopen operations
// ---------------------------------------------------------------------------

function normalizeStringList(value) {
  if (value === undefined || value === null) return [];
  const items = Array.isArray(value) ? value : [value];
  return uniqueStrings(items.map((x) => (typeof x === "string" ? x : String(x))));
}

function resolveDetectorInput(value) {
  if (value === undefined || value === null || value === "") return null;
  const raw = String(value).trim();
  if (/^(manual|none|null)$/i.test(raw)) return null;
  if (!DETECTORS[raw]) {
    throw new Error(`Unknown detector "${raw}". Known detectors: ${DETECTOR_NAMES.join(", ")} (or omit/--detector=manual).`);
  }
  return raw;
}

function deriveKeyFromSummary(summary) {
  const tokens = [...new Set(tokenize(summary))];
  const key = normalizeKey(tokens.slice(0, 10).join(" "));
  return key || "error";
}

function uniqueEntryId(ledger, base) {
  let stem = normalizeKey(base) || "error";
  if (stem.length > 64) stem = stem.slice(0, 64).replace(/-+$/g, "") || "error";
  let candidate = stem;
  let n = 2;
  const used = new Set(ledger.entries.map((e) => e.id));
  while (used.has(candidate)) {
    candidate = `${stem}-${n}`;
    n += 1;
  }
  return candidate;
}

function uniqueEntryKey(ledger, key) {
  let stem = normalizeKey(key) || "error";
  let candidate = stem;
  let n = 2;
  const used = new Set(ledger.entries.flatMap((e) => [e.key, ...(e.aliases || [])]));
  while (used.has(candidate)) {
    candidate = `${stem}-${n}`;
    n += 1;
  }
  return candidate;
}

function applyRecurrence(entry, { now, source, wasWhitelisted }) {
  entry.status = "active";
  entry.recurred = true;
  entry.recurrenceCount = (Number(entry.recurrenceCount) || 0) + 1;
  entry.lastRecurrenceSource = source || "external";
  entry.lastRecurrenceAt = now;
  entry.lastSeenAt = now;
  entry.consecutiveClean = 0;
  entry.lastCleanAt = null;
  if (wasWhitelisted) {
    entry.previousWhitelistedAt = entry.whitelistedAt || null;
    entry.whitelistedAt = null;
    entry.reopenedAt = now;
  }
}

function recordError(ledger, input = {}, options = {}) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new Error("Invalid ledger object");
  const now = options.now || input.now || nowIso();
  const settings = { ...DEFAULT_SETTINGS, ...(ledger.settings || {}) };
  const external = Boolean(options.external !== undefined ? options.external : input.external);
  const countRaw = options.count !== undefined ? options.count : input.count !== undefined ? input.count : input.occurrences !== undefined ? input.occurrences : 1;
  const count = Number(countRaw);
  if (!Number.isFinite(count) || count < 1 || Math.floor(count) !== count) {
    throw new Error("occurrences/count must be a positive integer");
  }

  let summary = cleanText(input.summary !== undefined ? input.summary : input.title !== undefined ? input.title : input.error !== undefined ? input.error : "");
  let description = cleanText(input.description || "");
  if (!summary && description) {
    summary = description;
    description = "";
  }
  const detector = resolveDetectorInput(input.detector);
  const severity = normalizeSeverity(input.severity);
  const examples = normalizeStringList(input.examples !== undefined ? input.examples : input.example);
  const sources = normalizeStringList(input.sources !== undefined ? input.sources : input.source);
  const threshold = Number.isFinite(Number(options.threshold))
    ? Number(options.threshold)
    : Number.isFinite(Number(input.threshold))
    ? Number(input.threshold)
    : Number(settings.similarityThreshold);

  // Resolve an explicit id first, then an explicit key, then similarity.
  let target = null;
  let matchedBy = null;
  let score = null;
  if (input.id) {
    target = ledger.entries.find((e) => e.id === String(input.id)) || null;
    if (target) matchedBy = "id";
  }
  if (!target && input.key) {
    const nk = normalizeKey(input.key);
    target =
      ledger.entries.find(
        (e) => e.key === nk || (e.aliases || []).some((a) => normalizeKey(a) === nk)
      ) || null;
    if (target) matchedBy = "key";
  }
  if (!target && !options.noMerge && !input.noMerge) {
    const probe = {
      key: input.key ? String(input.key) : "",
      summary: summary || description,
      description,
    };
    const match = findSimilarEntry(ledger, probe, { threshold });
    if (match) {
      target = match.entry;
      matchedBy = match.by;
      score = match.score;
    }
  }

  let action;
  let wasWhitelisted = false;

  if (!target) {
    if (!summary) {
      throw new Error("A non-empty --summary (or an existing --id) is required to record an error.");
    }
    let key = input.key ? normalizeKey(input.key) : deriveKeyFromSummary(summary);
    key = uniqueEntryKey(ledger, key);
    const id = input.id ? String(input.id).trim() : uniqueEntryId(ledger, `err-${key.split("-").slice(0, 6).join("-")}`);
    if (!id || /[\s/\\]/.test(id)) throw new Error(`Invalid entry id "${input.id}"`);
    if (ledger.entries.some((e) => e.id === id)) throw new Error(`Entry id "${id}" already exists`);
    target = {
      id,
      key,
      aliases: [],
      summary,
      description,
      severity,
      detector,
      manual: !detector,
      status: "active",
      occurrences: count,
      examples: [],
      sources: [],
      createdAt: now,
      updatedAt: now,
      lastSeenAt: now,
      lastSeenRunId: null,
      lastSeenChapter: null,
      lastSeenItemIds: [],
      lastCheckAt: null,
      lastCheckRunId: null,
      lastCheckChapter: null,
      lastCleanAt: null,
      lastMatches: [],
      lastMatchCount: 0,
      consecutiveClean: 0,
      totalChecks: 0,
      cleanChecks: 0,
      whitelistedAt: null,
      previousWhitelistedAt: null,
      reopenedAt: null,
      recurred: false,
      recurrenceCount: 0,
      lastRecurrenceSource: null,
      lastRecurrenceAt: null,
      events: [],
    };
    target.examples = appendUnique(target.examples, examples, settings.maxExamples);
    target.sources = appendUnique(target.sources, sources, settings.maxSources);
    pushEvent(
      target,
      {
        type: "recorded",
        merged: false,
        summary,
        examples: target.examples.slice(),
        sources: target.sources.slice(),
        ...(external ? { external: true } : {}),
      },
      now,
      settings.maxEvents
    );
    ledger.entries.push(target);
    action = "created";
  } else {
    wasWhitelisted = target.status === "whitelisted";
    const isRecurrence = external || wasWhitelisted;
    if (input.key) {
      const nk = normalizeKey(input.key);
      if (nk && nk !== target.key && !(target.aliases || []).includes(nk)) {
        target.aliases = [...(target.aliases || []), nk];
      }
    }
    if (summary && !target.summary) target.summary = summary;
    if (description && !target.description) target.description = description;
    if (input.severity !== undefined) target.severity = severity;
    if (detector && !target.detector) target.detector = detector;
    target.manual = !target.detector;
    const addedExamples = [];
    for (const ex of examples) {
      if ((target.examples || []).some((x) => x.toLowerCase() === ex.toLowerCase())) continue;
      if ((target.examples || []).length >= settings.maxExamples) break;
      addedExamples.push(ex);
    }
    target.examples = appendUnique(target.examples, addedExamples, settings.maxExamples);
    target.sources = appendUnique(target.sources, sources, settings.maxSources);
    target.occurrences = (Number(target.occurrences) || 0) + count;
    target.lastSeenAt = now;
    if (isRecurrence) {
      const source = external ? "external" : "record";
      applyRecurrence(target, { now, source, wasWhitelisted });
      pushEvent(
        target,
        {
          type: wasWhitelisted ? "reopened" : "external_recurrence",
          source,
          previousStatus: wasWhitelisted ? "whitelisted" : "active",
          ...(wasWhitelisted ? { previousWhitelistedAt: target.previousWhitelistedAt } : {}),
          recurrenceCount: target.recurrenceCount,
          merged: true,
          matchedBy,
          summary: summary || target.summary,
          examples: addedExamples,
        },
        now,
        settings.maxEvents
      );
      action = wasWhitelisted ? "reopened" : "recurred";
    } else {
      target.consecutiveClean = 0;
      target.lastCleanAt = null;
      pushEvent(
        target,
        {
          type: "recorded",
          merged: true,
          matchedBy,
          ...(score !== null ? { similarity: Number(score.toFixed(3)) } : {}),
          summary: summary || target.summary,
          examples: addedExamples,
        },
        now,
        settings.maxEvents
      );
      action = "merged";
    }
    target.updatedAt = now;
  }

  ledger.updatedAt = now;
  return {
    action,
    entry: target,
    matchedBy,
    similarity: score !== null ? Number(score.toFixed(3)) : null,
    created: action === "created",
    merged: action !== "created",
    reopened: action === "reopened",
    external,
  };
}

function mergeEntries(ledger, options = {}) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new Error("Invalid ledger object");
  const now = options.now || nowIso();
  const settings = { ...DEFAULT_SETTINGS, ...(ledger.settings || {}) };
  const fromInput = options.fromIds !== undefined ? options.fromIds : options.from;
  const fromIds = (Array.isArray(fromInput) ? fromInput : String(fromInput == null ? "" : fromInput).split(","))
    .map((s) => String(s).trim())
    .filter(Boolean);
  const intoId = options.intoId !== undefined ? options.intoId : options.into;
  if (!fromIds.length) throw new Error("merge requires --from=<id>[,<id>...]");
  if (!intoId) throw new Error("merge requires --into=<id>");
  const target = findEntry(ledger, intoId);
  if (!target) throw new Error(`Target entry not found: ${intoId}`);
  const sources = [];
  const seenIds = new Set([target.id]);
  for (const id of fromIds) {
    const src = findEntry(ledger, id);
    if (!src) throw new Error(`Source entry not found: ${id}`);
    if (seenIds.has(src.id)) {
      if (src.id === target.id) throw new Error(`Cannot merge entry ${src.id} into itself`);
      continue;
    }
    seenIds.add(src.id);
    sources.push(src);
  }
  for (const src of sources) {
    if (target.detector && src.detector && target.detector !== src.detector && !options.force) {
      throw new Error(
        `Detector conflict: target ${target.id} uses "${target.detector}" but ${src.id} uses "${src.detector}". Pass --force to keep the target detector.`
      );
    }
  }

  const mergedIds = sources.map((s) => s.id);
  let wasWhitelistedAndActive = false;
  for (const src of sources) {
    const targetWasWhitelisted = target.status === "whitelisted";
    const targetHasRecurrence = Boolean(target.recurred);
    const srcWhitelisted = src.status === "whitelisted";
    const srcHadRecurrence = Boolean(src.recurred);

    target.occurrences = (Number(target.occurrences) || 0) + (Number(src.occurrences) || 0);
    target.examples = appendUnique(target.examples, src.examples, settings.maxExamples);
    target.sources = appendUnique(target.sources, src.sources, settings.maxSources);
    target.aliases = uniqueStrings([
      ...(target.aliases || []),
      src.key,
      ...(src.aliases || []),
    ])
      .map(normalizeKey)
      .filter((a) => a && a !== target.key);
    if (!target.description && src.description) target.description = src.description;
    if (!target.detector && src.detector) target.detector = src.detector;
    target.manual = !target.detector;
    if (src.severity === "high" || target.severity === "high") target.severity = "high";
    else if (src.severity === "medium" || target.severity === "medium") target.severity = "medium";

    const srcActive = src.status === "active";
    target.consecutiveClean = targetWasWhitelisted
      ? target.consecutiveClean
      : 0;

    if (targetWasWhitelisted && srcActive) {
      // The merged family is active again; record the whitelist->active move.
      wasWhitelistedAndActive = true;
      target.status = "active";
      target.previousWhitelistedAt = target.whitelistedAt || null;
      target.whitelistedAt = null;
      target.reopenedAt = now;
      target.recurred = true;
      target.recurrenceCount = (Number(target.recurrenceCount) || 0) + (Number(src.recurrenceCount) || 0) + 1;
      target.lastRecurrenceSource = "merge";
      target.lastRecurrenceAt = now;
      target.consecutiveClean = 0;
    } else if (targetWasWhitelisted && srcWhitelisted) {
      target.status = "whitelisted";
      target.whitelistedAt =
        !target.whitelistedAt || (src.whitelistedAt && src.whitelistedAt > target.whitelistedAt)
          ? src.whitelistedAt
          : target.whitelistedAt;
      target.recurrenceCount = (Number(target.recurrenceCount) || 0) + (Number(src.recurrenceCount) || 0);
      target.recurred = targetHasRecurrence || srcHadRecurrence;
      target.consecutiveClean = Math.min(
        Number(target.consecutiveClean) || 0,
        Number(src.consecutiveClean) || 0
      );
    } else if (!targetWasWhitelisted) {
      target.status = "active";
      target.consecutiveClean = 0;
      target.recurrenceCount = (Number(target.recurrenceCount) || 0) + (Number(src.recurrenceCount) || 0);
      target.recurred = targetHasRecurrence || srcHadRecurrence;
    }

    const latest = (a, b) => (a && b ? (a > b ? a : b) : a || b || null);
    target.lastSeenAt = latest(target.lastSeenAt, src.lastSeenAt);
    target.lastCheckAt = latest(target.lastCheckAt, src.lastCheckAt);
    target.totalChecks = (Number(target.totalChecks) || 0) + (Number(src.totalChecks) || 0);
    target.cleanChecks = (Number(target.cleanChecks) || 0) + (Number(src.cleanChecks) || 0);
    if (src.lastSeenAt && (!target.lastSeenAt || src.lastSeenAt >= target.lastSeenAt)) {
      target.lastSeenRunId = src.lastSeenRunId || target.lastSeenRunId;
      target.lastSeenChapter = src.lastSeenChapter || target.lastSeenChapter;
    }
    if (src.lastCheckAt && (!target.lastCheckAt || src.lastCheckAt >= target.lastCheckAt)) {
      target.lastCheckRunId = src.lastCheckRunId || target.lastCheckRunId;
      target.lastCheckChapter = src.lastCheckChapter || target.lastCheckChapter;
    }
    if (src.lastRecurrenceAt && (!target.lastRecurrenceAt || src.lastRecurrenceAt > target.lastRecurrenceAt)) {
      target.lastRecurrenceAt = src.lastRecurrenceAt;
      target.lastRecurrenceSource = src.lastRecurrenceSource;
    }
    target.events = [
      ...(target.events || []),
      ...(src.events || []).map((e) => ({ ...e, mergedFrom: src.id })),
    ];
    pushEvent(
      target,
      {
        type: "merged",
        fromId: src.id,
        fromKey: src.key,
        fromSummary: src.summary,
        fromStatus: src.status,
        fromOccurrences: Number(src.occurrences) || 0,
        fromRecurrenceCount: Number(src.recurrenceCount) || 0,
        fromExamples: (src.examples || []).length,
        fromSources: (src.sources || []).length,
      },
      now,
      settings.maxEvents
    );
    target.updatedAt = now;
  }

  ledger.entries = ledger.entries.filter((e) => !mergedIds.includes(e.id));
  ledger.updatedAt = now;
  return {
    target,
    mergedIds,
    mergedCount: mergedIds.length,
    reopened: wasWhitelistedAndActive,
  };
}

function reopenEntry(ledger, idOrKey, options = {}) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new Error("Invalid ledger object");
  const now = options.now || nowIso();
  const settings = { ...DEFAULT_SETTINGS, ...(ledger.settings || {}) };
  const entry = findEntry(ledger, idOrKey);
  if (!entry) throw new Error(`Entry not found: ${idOrKey}`);
  const source = cleanText(options.source || "external") || "external";
  const wasWhitelisted = entry.status === "whitelisted";
  const examples = normalizeStringList(options.examples);
  const count = Number(options.count === undefined ? 1 : options.count);
  if (!Number.isFinite(count) || count < 1 || Math.floor(count) !== count) {
    throw new Error("count must be a positive integer");
  }
  entry.examples = appendUnique(entry.examples, examples, settings.maxExamples);
  entry.occurrences = (Number(entry.occurrences) || 0) + count;
  applyRecurrence(entry, { now, source, wasWhitelisted });
  pushEvent(
    entry,
    {
      type: wasWhitelisted ? "reopened" : "external_recurrence",
      source,
      previousStatus: wasWhitelisted ? "whitelisted" : "active",
      ...(wasWhitelisted ? { previousWhitelistedAt: entry.previousWhitelistedAt } : {}),
      recurrenceCount: entry.recurrenceCount,
      ...(options.note ? { note: cleanText(options.note) } : {}),
      examples,
    },
    now,
    settings.maxEvents
  );
  entry.updatedAt = now;
  ledger.updatedAt = now;
  return { entry, reopened: wasWhitelisted, action: wasWhitelisted ? "reopened" : "recurred", source };
}

// ---------------------------------------------------------------------------
// Check engine
// ---------------------------------------------------------------------------

function resolveQuestionsPath(options = {}) {
  if (options.questions) return path.resolve(options.questions);
  if (options.questionsPath) return path.resolve(options.questionsPath);
  const runId = String(options.runId || "").trim();
  if (!runId) throw new Error("check requires --run-id=<run> (or --questions=<path>)");
  if (/[\\/]|\.\./.test(runId)) throw new Error(`Invalid run id "${runId}"`);
  const bookId = String(options.book || DEFAULT_BOOK_ID);
  const outputRoot = options.outputRoot ? path.resolve(options.outputRoot) : DEFAULT_STEP4_ROOT;
  const direct = path.join(outputRoot, runId, "section-questions.jsonl");
  const candidates = [direct];
  if (options.outputRoot) {
    // Also accept a book root or a review root, like other project scripts.
    candidates.push(
      path.join(outputRoot, bookId, "earth corpus graphy-section-review", "step 04-knowledge-questions", runId, "section-questions.jsonl"),
      path.join(outputRoot, "earth corpus graphy-section-review", "step 04-knowledge-questions", runId, "section-questions.jsonl"),
      path.join(outputRoot, "step 04-knowledge-questions", runId, "section-questions.jsonl")
    );
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return direct;
}

function readQuestionsFile(questionsPath) {
  const resolved = path.resolve(questionsPath);
  if (!fs.existsSync(resolved)) throw new Error(`Questions file not found: ${resolved}`);
  const raw = fs.readFileSync(resolved, "utf8");
  const rows = [];
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    try {
      const row = JSON.parse(line);
      if (!row || typeof row !== "object") throw new Error("row is not a JSON object");
      rows.push(row);
    } catch (err) {
      throw new Error(`Malformed JSON in ${resolved} at line ${i + 1}: ${err.message}`);
    }
  }
  return rows;
}

function formatMatchExample(match) {
  const sec = match.sectionKey ? `§${match.sectionKey} ` : "";
  const field = match.field ? `[${match.field}] ` : "";
  const code = match.codes && match.codes.length > 1 ? match.codes.join("+") : match.code || "";
  const excerpt = truncate(match.excerpt || match.reason || "", 130);
  return `${sec}${match.itemId} ${field}${code}: ${excerpt}`.replace(/\s+/g, " ").trim();
}

function validateChapterRows(rows, chapter) {
  const normalized = normalizeChapter(chapter);
  if (!normalized) throw new Error("check requires --chapter=<n|A|B|C>");
  return rows.filter((r) => normalizeChapter(chapterOf(r)) === normalized);
}

function runCheck(ledger, options = {}) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new Error("Invalid ledger object");
  const now = options.now || nowIso();
  const settings = { ...DEFAULT_SETTINGS, ...(ledger.settings || {}) };
  const chapter = normalizeChapter(options.chapter);
  if (!chapter) throw new Error("check requires --chapter=<n|A|B|C>");
  const hasInMemoryRows = Array.isArray(options.rows);
  const runId = String(
    options.runId || (hasInMemoryRows || options.questionsPath || options.questions ? "custom" : "")
  ).trim();
  if (!runId) throw new Error("check requires --run-id=<run>");
  const questionsPath = hasInMemoryRows
    ? options.questionsPath || options.questions || "(in-memory rows)"
    : resolveQuestionsPath({ ...options, runId });
  const allRows = hasInMemoryRows ? options.rows : readQuestionsFile(questionsPath);
  const chapterRows = validateChapterRows(allRows, chapter);
  if (!chapterRows.length) {
    throw new Error(
      `No items found for chapter ${chapter} in ${questionsPath} (${allRows.length} rows in file). Refusing to record clean checks.`
    );
  }
  const includeExcluded = Boolean(options.includeExcluded);
  const excludedRows = chapterRows.filter((r) => r.excludedFromActiveEval === true);
  const scannedRows = includeExcluded ? chapterRows : chapterRows.filter((r) => r.excludedFromActiveEval !== true);

  const results = [];
  const hitResults = [];
  const cleanResults = [];
  const whitelistedNow = [];
  const manualSkipped = [];
  const unsupportedSkipped = [];
  const whitelistedSkipped = [];
  let totalMatchCount = 0;

  for (const entry of ledger.entries) {
    if (entry.status === "whitelisted") {
      whitelistedSkipped.push({ id: entry.id, summary: entry.summary, whitelistedAt: entry.whitelistedAt });
      continue;
    }
    if (!entry.detector) {
      manualSkipped.push({
        id: entry.id,
        summary: entry.summary,
        manual: true,
        reason: "manual entry (no detector) — not auto-checked and never auto-whitelisted",
      });
      continue;
    }
    const detector = DETECTORS[entry.detector];
    if (!detector) {
      unsupportedSkipped.push({
        id: entry.id,
        summary: entry.summary,
        detector: entry.detector,
        reason: "detector not registered in this version",
      });
      continue;
    }

    const allMatches = detector.detect(scannedRows);
    const matchCount = allMatches.length;
    totalMatchCount += matchCount;
    const matchedItemIds = [...new Set(allMatches.map((m) => m.itemId))];
    entry.totalChecks = (Number(entry.totalChecks) || 0) + 1;
    entry.lastCheckAt = now;
    entry.lastCheckRunId = runId;
    entry.lastCheckChapter = chapter;

    if (matchCount > 0) {
      const beforeClean = Number(entry.consecutiveClean) || 0;
      entry.consecutiveClean = 0;
      entry.lastCleanAt = null;
      entry.lastSeenAt = now;
      entry.lastSeenRunId = runId;
      entry.lastSeenChapter = chapter;
      entry.lastSeenItemIds = matchedItemIds.slice(0, 100);
      entry.lastMatchCount = matchCount;
      entry.occurrences = (Number(entry.occurrences) || 0) + 1;
      const cappedMatches = allMatches.slice(0, settings.maxMatchesPerCheck).map((m) => ({
        itemId: m.itemId,
        kind: m.kind || "",
        sectionKey: m.sectionKey || "",
        field: m.field || "",
        public: Boolean(m.public),
        code: m.code || "",
        codes: m.codes || (m.code ? [m.code] : []),
        reason: m.reason || "",
        excerpt: m.excerpt || "",
        ...(m.hit ? { hit: m.hit } : {}),
      }));
      entry.lastMatches = cappedMatches;
      const examplesAdded = [];
      for (const m of allMatches) {
        if ((entry.examples || []).length >= settings.maxExamples) break;
        const example = formatMatchExample(m);
        if ((entry.examples || []).some((x) => x.toLowerCase() === example.toLowerCase())) continue;
        entry.examples.push(example);
        examplesAdded.push(example);
      }
      pushEvent(
        entry,
        {
          type: "check_hit",
          runId,
          chapter,
          detector: entry.detector,
          matchCount,
          matchedItemCount: matchedItemIds.length,
          previousConsecutiveClean: beforeClean,
          examplesAdded,
        },
        now,
        settings.maxEvents
      );
      const result = {
        id: entry.id,
        key: entry.key,
        summary: entry.summary,
        detector: entry.detector,
        manual: false,
        result: "hit",
        status: entry.status,
        matchCount,
        matchedItemCount: matchedItemIds.length,
        matchedItemIds: matchedItemIds.slice(0, 50),
        consecutiveClean: 0,
        neededCleanChecks: Number(settings.cleanChecksToWhitelist),
        occurrences: entry.occurrences,
        lastSeenAt: entry.lastSeenAt,
        examplesAdded,
        matches: cappedMatches,
      };
      results.push(result);
      hitResults.push({
        id: entry.id,
        summary: entry.summary,
        detector: entry.detector,
        matchCount,
        matchedItemCount: matchedItemIds.length,
        matchedItemIds: matchedItemIds.slice(0, 50),
        matches: cappedMatches,
      });
    } else {
      entry.consecutiveClean = (Number(entry.consecutiveClean) || 0) + 1;
      entry.cleanChecks = (Number(entry.cleanChecks) || 0) + 1;
      entry.lastCleanAt = now;
      entry.lastMatchCount = 0;
      entry.lastMatches = [];
      const needed = Number(settings.cleanChecksToWhitelist);
      let whitelistedNowFlag = false;
      if (entry.consecutiveClean >= needed) {
        entry.status = "whitelisted";
        entry.whitelistedAt = now;
        whitelistedNowFlag = true;
        whitelistedNow.push({ id: entry.id, summary: entry.summary, whitelistedAt: now, consecutiveClean: entry.consecutiveClean });
        pushEvent(
          entry,
          {
            type: "whitelisted",
            runId,
            chapter,
            detector: entry.detector,
            consecutiveClean: entry.consecutiveClean,
            neededCleanChecks: needed,
            whitelistedAt: now,
          },
          now,
          settings.maxEvents
        );
      } else {
        pushEvent(
          entry,
          {
            type: "check_clean",
            runId,
            chapter,
            detector: entry.detector,
            consecutiveClean: entry.consecutiveClean,
            neededCleanChecks: needed,
          },
          now,
          settings.maxEvents
        );
      }
      const result = {
        id: entry.id,
        key: entry.key,
        summary: entry.summary,
        detector: entry.detector,
        manual: false,
        result: "clean",
        status: entry.status,
        matchCount: 0,
        matchedItemCount: 0,
        consecutiveClean: entry.consecutiveClean,
        neededCleanChecks: needed,
        whitelistedNow: whitelistedNowFlag,
        whitelistedAt: entry.whitelistedAt,
      };
      results.push(result);
      if (whitelistedNowFlag) {
        cleanResults.push({
          id: entry.id,
          consecutiveClean: entry.consecutiveClean,
          neededCleanChecks: needed,
          whitelistedNow: true,
          whitelistedAt: entry.whitelistedAt,
        });
      } else {
        cleanResults.push({
          id: entry.id,
          consecutiveClean: entry.consecutiveClean,
          neededCleanChecks: needed,
          whitelistedNow: false,
        });
      }
    }
    entry.updatedAt = now;
  }

  ledger.updatedAt = now;
  const report = {
    ok: true,
    command: "check",
    runId,
    chapter,
    questionsPath,
    itemCount: allRows.length,
    chapterItemCount: chapterRows.length,
    scannedItemCount: scannedRows.length,
    excludedItemCount: excludedRows.length,
    includeExcluded,
    checked: results,
    hits: hitResults,
    clean: cleanResults,
    whitelistedNow,
    manualSkipped,
    unsupportedSkipped,
    whitelistedSkipped,
    totals: {
      entries: ledger.entries.length,
      checked: results.length,
      hits: hitResults.length,
      clean: cleanResults.length,
      whitelistedNow: whitelistedNow.length,
      manualSkipped: manualSkipped.length,
      unsupportedSkipped: unsupportedSkipped.length,
      whitelistedSkipped: whitelistedSkipped.length,
      matchCount: totalMatchCount,
    },
  };
  const checkHistory = {
    at: now,
    runId,
    chapter,
    questionsPath,
    itemCount: allRows.length,
    chapterItemCount: chapterRows.length,
    scannedItemCount: scannedRows.length,
    excludedItemCount: excludedRows.length,
    checked: results.length,
    hitIds: hitResults.map((h) => h.id),
    cleanIds: cleanResults.map((c) => c.id),
    whitelistedNowIds: whitelistedNow.map((w) => w.id),
    manualSkippedIds: manualSkipped.map((m) => m.id),
    whitelistedSkippedIds: whitelistedSkipped.map((w) => w.id),
    matchCount: totalMatchCount,
  };
  ledger.checks = [...(ledger.checks || []), checkHistory].slice(-Number(settings.maxCheckHistory));
  return report;
}

// ---------------------------------------------------------------------------
// Seed ledger (real historical project errors; grounded in docs/)
// ---------------------------------------------------------------------------

function seedEntrySpecs() {
  return [
    {
      id: "source-scaffolding",
      key: "source-scaffolding",
      aliases: [
        "discourse-reference",
        "discussion-reference",
        "source-reference",
        "supported-by-the-discussion",
        "according-to-the-discussion",
        "the-source-states",
      ],
      summary:
        "Source scaffolding: generated items refer to an unprovided discourse ('supported by the discussion', 'the text states', 'the source says'), so the public item is not self-contained.",
      description:
        "Root causes: prompt examples omitted the word 'discussion'; generation META_RE was missing discussion/'supported by'; precision scanner checked only numeric/quantifier patterns; DS audits had no self-containedness gate; no scope rule excluded Introduction. Fixed by shared detectSourceScaffolding(), hard generation validator, scanner+audit gates and skipping Introduction. Existing rationale/thinking references were found again by ledger check; old Ch1 items and the c38::qb7::base2 family remain historical evidence.",
      severity: "high",
      detector: "source_scaffolding",
      occurrences: 56,
      examples: [
        'Introduction to Geophysical Fluid Dynamics::c2::qb1::base3::mc (Ch1 §1.2, Sumatra / El Niño): public stem asks which options are "supported by the discussion" — an unprovided discourse; DS post-hoc reason said "I matched the discussion\'s claims".',
        'Introduction to Geophysical Fluid Dynamics::c38::qb7::base2::sc (Ch5 §5.1): "In the discussion of the Kolmogorov -5/3 energy spectrum..." — residual non-Introduction source-recall item, marked excludedFromActiveEval.',
        '39 Ch15–16 trap items: 54 occurrences of "The source states/says/the block says..." in referenceAnswer/answer/thinking (cleaned in the base/trap audit).',
        'Introduction to Geophysical Fluid Dynamics::c34::qb2::base2::tf (Ch4 §4.5): rationale says "The text states that even though $Ek$ is small, the dissipative terms need to be retained..." — a lingering rationale-only hit reported by the ledger check.',
      ],
      sources: [
        "docs/ch2-6-scope-update-2027-01-02.md",
        "docs/base-trap-objective-lessons-audit.md",
        "src/workflow/services/question-contract.js",
      ],
    },
    {
      id: "notation-generic-or-missing",
      key: "notation-generic-or-missing",
      aliases: [
        "notation",
        "generic-notation",
        "notation-dictionary",
        "generic-symbol-dictionary",
        "wrong-notation",
        "missing-notation",
        "notation-missing",
        "horizontal-velocity-scale",
        "notation-legends",
      ],
      summary:
        "Generic notation dictionary and missing/non-item-aware notation legends: wrong definitions such as 'horizontal velocity scale' for U, 'salinity' for a source term, 'phase speed' for concentration, 'temperature' for a period/final time, 'pressure' for a period, 'latitude' for a phase, plus missing V/K/C and unaudited notationSource.",
      description:
        "scripts/add-ch1-6-notation.js applied fixed textbook defaults by letter instead of reading the item; it had no V entry, no local definition extraction and no coverage check. 585/1314 Ch2–6 block-QA items were missing at least one meaningful symbol before the LLM notation audit; 1314/1314 were repaired on 2027-01-02. Legacy Ch7+ items have no notation at all; Ch1 notation has no notationSource.",
      severity: "high",
      detector: "notation_generic_or_missing",
      occurrences: 585,
      examples: [
        'Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc (Ch2 §2.1, rotating frame): old "$U$ — horizontal velocity scale" (actually the x-component of absolute velocity), "$V$" missing, and unused generic $x,y,z$/$u,v,w$ in a 2-D item.',
        'Introduction to Geophysical Fluid Dynamics::c44::qb2::tf (Ch6 §6.1): old "$S$ — salinity" (actually the source term), "$c$ — phase speed" (actually scalar concentration), and "$K$" missing.',
        'Introduction to Geophysical Fluid Dynamics::c15::qb2::base2::tf (Ch2 §2.3): old "$p$ — pressure" (actually orbital period), "$T$ — temperature" (actually period), "$\\phi$ — latitude" (actually phase), "$f=2\\Omega\\sin\\varphi$" on an f=2Ω plane, and "$V$" missing.',
        'Introduction to Geophysical Fluid Dynamics::c19::qb4::base1::tf (Ch2 §2.7): old "$T$ — temperature" (actually fixed final time) and "$C$" missing.',
        '585 / 1,314 Ch2–6 block-QA items lacked at least one meaningful symbol under deterministic coverage before the item-aware LLM notation audit; generic definitions changed included "rotation rate" (80), "$f=2\\Omega\\sin\\varphi$" (25), "gas constant" (19), "horizontal velocity scale" (11), "gravitational acceleration" (11), "latitude" (10), "time" (8).',
      ],
      sources: [
        "docs/notation-audit-ch2-6-2027-01-02.md",
        "docs/c13-qb3-rotating-frame-recheck-2027-01-02.md",
      ],
    },
    {
      id: "option-truth-key-mismatch",
      key: "option-truth-key-mismatch",
      aliases: ["option-truth-mismatch", "key-mismatch", "option-truth-missing", "option-truth-true-set", "wrong-answer-key"],
      summary:
        "OptionTruth / answer-key mismatch: the set of options marked true in optionTruth is not equal to the keyed answer, or trueFalse expectedAnswer conflicts with its conclusion/option_truth; structural key defects (missing key, key label absent from options) are also caught.",
      description:
        "The answer stage originally stored only a final letter, so a clean audit could call the mapping right even when its own derivation disagreed with option text. SC/MC answering now requires per-option optionTruth and a deterministic true-set == key check; TF now requires structured conclusion == answer. The historical families below were accepted key defects (semantic; cross-listed under answer-key-defect) repaired after re-audit.",
      severity: "high",
      detector: "option_truth_key_mismatch",
      occurrences: 3,
      examples: [
        "Introduction to Geophysical Fluid Dynamics::c16::qb2::base1::mc (Ch2 §2.4): with arbitrary $U_0$ the particle oscillates about a shifted point and does not pass through the origin twice per period unless $U_0=0$; option C is false and the key was repaired [A,B,C] → [A,B] (rationale, optionTruth and eval rows updated).",
        "Introduction to Geophysical Fluid Dynamics::c99::qb9::mc (Ch14 §14.3): option D is true under the stem; key A,C was incomplete (external review; unstated $c_1$ absorption convention made the item ambiguous).",
        "Introduction to Geophysical Fluid Dynamics::c107::qb6::mc (Ch15 §15.6): option D is true as written (cell-interface fluxes; a,b undefined); key A,C was incomplete (external review).",
      ],
      sources: [
        "docs/ch1-6-benchmark-workflow-2027-01-02.md",
        "docs/chapter14-15-question-defect-audit-2026-12-28.md",
      ],
    },
    {
      id: "answer-key-defect",
      key: "answer-key-defect",
      aliases: ["key-defect", "incomplete-key", "accepted-key-finding"],
      summary:
        "Accepted answer-key defects (manual audit): the keyed answer is wrong or incomplete under the item's public assumptions, even though keys and optionTruth are structurally consistent. Manual family — no deterministic detector.",
      description:
        "Manual entries have detector=null and are clearly flagged manual in list/check output. check never advances their clean streak or whitelists them; report them with --external/reopen after an external audit finds them again. These examples are accepted critique findings from the Ch1–6 benchmark, external question-defect review and DS post-analysis.",
      severity: "high",
      detector: null,
      occurrences: 4,
      examples: [
        "Introduction to Geophysical Fluid Dynamics::c16::qb2::base1::mc (Ch2 §2.4): key [A,B,C] was repaired to [A,B]; option C is false with arbitrary $U_0$.",
        "Introduction to Geophysical Fluid Dynamics::c99::qb9::mc (Ch14 §14.3): key A,C excluded the true option D; stem kept $c_1$ but no option contains it and no absorption convention was stated.",
        "Introduction to Geophysical Fluid Dynamics::c107::qb6::mc (Ch15 §15.6): key A,C excluded the true option D (cell-budget equation with fluxes at cell interfaces; a,b undefined).",
        "Introduction to Geophysical Fluid Dynamics::c108::qb4::tf (Ch15 §15.7): CFL assumption is 0≤C≤1; at C=1 the coefficient −CΦ(1−C)/2 vanishes, so 'always negative' is false. Keyed True was wrong under the stated range and DS's False was correct.",
      ],
      sources: [
        "docs/ch1-6-benchmark-workflow-2027-01-02.md",
        "docs/chapter14-15-question-defect-audit-2026-12-28.md",
      ],
    },
    {
      id: "missing-precondition-or-boundary-condition",
      key: "missing-precondition-or-boundary-condition",
      aliases: ["missing-precondition", "missing-boundary-condition", "unstated-assumption", "stem-precondition", "missing-premise"],
      summary:
        "Missing or overstated preconditions / boundary conditions (manual audit): options or stems need assumptions not stated publicly (e.g. nonzero horizontal density gradient, strict 0<C<1, c1 absorption, positive definiteness), or claim an exact equivalence where only an approximate criterion is given. Manual family — no deterministic detector.",
      description:
        "Introduced the stem-precondition rule: every option must be literally true under exactly the assumptions written in the public stem; block context never supplies a missing precondition. The DS post-analysis (v2.2) found c103/qb2/base1 and c105/qb3/base1 after external review; the accepted-defect loop also repaired c104 and c107/c108 items. Manual entries are never auto-whitelisted.",
      severity: "high",
      detector: null,
      occurrences: 7,
      examples: [
        "Introduction to Geophysical Fluid Dynamics::c103::qb2::base1::mc (Ch15 §15.2): option C (velocity must vary with height) needs a nonzero horizontal density gradient; the stem only states steady/geostrophic/hydrostatic/Boussinesq/f-plane/ρ0/f≠0. DS's [\"A\"] was defensible but graded wrong.",
        "Introduction to Geophysical Fluid Dynamics::c103::qb2::base1::sc (Ch15 §15.2): same missing nonzero horizontal density gradient precondition.",
        "Introduction to Geophysical Fluid Dynamics::c104::qb1::tf (Ch15 §15.3): asserts d=R=√(g'H)/f while block 1 only gives the qualitative setup, not the result.",
        "Introduction to Geophysical Fluid Dynamics::c104::qb1::mc (Ch15 §15.3): initial-state detail is not in the stem.",
        "Introduction to Geophysical Fluid Dynamics::c105::qb3::base1::tf (Ch15 §15.4): inferred a constrained minimum from unconstrained positive definiteness — a justification the source never makes.",
        "Introduction to Geophysical Fluid Dynamics::c108::qb4::tf (Ch15 §15.7): CFL stated as 0≤C≤1; 'always negative' requires the strict condition 0<C<1.",
        "Introduction to Geophysical Fluid Dynamics::c107::qb1::tf (Ch15 §15.6): 'equivalent to' overstates the source's approximate/on-average finite-difference criterion; DS's False is defensible under the literal wording.",
      ],
      sources: [
        "docs/chapter14-15-question-defect-audit-2026-12-28.md",
        "docs/verification.md",
      ],
    },
    {
      id: "posthoc-reason-mismatch",
      key: "posthoc-reason-mismatch",
      aliases: ["posthoc-mismatch", "posthoc-reason", "reason-answer-inconsistency", "posthoc-reason-inconsistency", "reason-answer", "post-hoc-reason-conflict"],
      summary:
        "Post-hoc reason mismatch (manual audit): the post-hoc decision-process reason says true/false, names a different letter, or contradicts the parsed answer / option truth; or a missing post-hoc reason was replaced by an audit sentence. Manual family — model-answer artifacts, not question metadata.",
      description:
        "TF answering now requires reasoning + conclusion + answer with conclusion == answer, and the post-hoc reason prompt must end in an explicit 'Final answer:' mapping; evaluation rows store reasonAnswerInconsistency/reasonAnswerCheck. Reports no longer fall back to an audit reason as the DS reason. Manual because these live in evaluation/answer artifacts rather than section-questions.jsonl.",
      severity: "medium",
      detector: null,
      occurrences: 4,
      examples: [
        "Introduction to Geophysical Fluid Dynamics::c32::qb4::base2::tf (Ch4 §4.6): post-hoc reason says true but the parsed answer is false — free text had no structured conclusion and no consistency check compared it to the parsed answer.",
        "Introduction to Geophysical Fluid Dynamics::c37::qb5::base2::tf (Ch4 §4.24): post-hoc reason says true but the parsed answer is false.",
        "Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc (Ch2 §2.1): post-hoc wrongReason gives $U=u-\\Omega y$, $V=v+\\Omega x$, never says A is true, and contradicts option_truth.A (false; its reason calls $U=u-\\Omega y$ wrong and says it should be $u+\\Omega y$) — incomplete post-hoc mapping.",
        "Introduction to Geophysical Fluid Dynamics::c26::qb2::base3::sc (Ch3 §3.8): report displayed an audit sentence as if it were the DS reason because the fallback used wrongReason || answer_audit.reason; the post-hoc reason itself was missing.",
      ],
      sources: [
        "docs/ch1-6-benchmark-workflow-2027-01-02.md",
        "docs/c13-qb3-rotating-frame-recheck-2027-01-02.md",
      ],
    },
    {
      id: "snapshot-drift",
      key: "snapshot-drift",
      aliases: ["stale-snapshot", "frozen-snapshot-drift", "evaluation-snapshot-drift"],
      summary:
        "Snapshot drift (manual audit): a retest, report or post-analysis compares against a different (mutable) question/notation version than the frozen evaluation row, or evaluates a stale row after a question repair. Manual family — drift is between evaluation artifacts and section-questions.jsonl, not inside the questions file.",
      description:
        "First double-check run used the repaired section-questions.jsonl instead of the original evaluated snapshot (84 flipped cells); fixed by restoring the evaluated notation snapshot into v2 rows and building prompts from the frozen result-row snapshot (0/1,576 prompt mismatches). c106::qb6::mc showed the opposite direction: the source was repaired after evaluation while DS/Qwen rows and the report still carried the old D. Manual because check only reads section-questions.jsonl; snapshot integrity is checked by double-check/post-analysis scripts.",
      severity: "high",
      detector: null,
      occurrences: 2,
      examples: [
        "Double-check wrong-answer retest (2027-01-02): first run compared repaired current notation/questions against the original evaluation and produced 84 flipped cells; fixed by restoring the evaluated notation snapshot and rebuilding prompts from frozen result-row snapshots (0/1,576 mismatches).",
        "Introduction to Geophysical Fluid Dynamics::c106::qb6::mc (Ch15 §15.4): evaluated snapshot had option D true with key A,C incomplete; current source rewrote D into a false long-event claim, but DS/Qwen4/Qwen3.5 rows and the report still carried old D — report stale, requires re-evaluation.",
      ],
      sources: [
        "docs/double-check-wrong-answers-2027-01-02.md",
        "docs/chapter14-15-question-defect-audit-2026-12-28.md",
      ],
    },
  ];
}

function buildSeedEntries(now = nowIso()) {
  return seedEntrySpecs().map((spec, index) => {
    const entry = normalizeEntry(
      {
        ...spec,
        manual: !spec.detector,
        status: "active",
        occurrences: spec.occurrences,
        examples: spec.examples,
        sources: spec.sources,
        createdAt: now,
        updatedAt: now,
        lastSeenAt: null,
        lastCheckAt: null,
        consecutiveClean: 0,
        totalChecks: 0,
        cleanChecks: 0,
        whitelistedAt: null,
        previousWhitelistedAt: null,
        reopenedAt: null,
        recurred: false,
        recurrenceCount: 0,
        lastRecurrenceSource: null,
        lastRecurrenceAt: null,
        events: [
          {
            at: now,
            type: "seeded",
            summary: spec.summary,
            sources: spec.sources,
            occurrences: spec.occurrences,
            manual: !spec.detector,
          },
        ],
      },
      index
    );
    return entry;
  });
}

function createSeedLedger(options = {}) {
  const now = options.now || nowIso();
  const ledger = createLedger({ now, settings: options.settings || {} });
  ledger.description =
    "Persistent error ledger seeded with real historical project errors from docs/. 3 deterministic detector families + 4 manual audit families.";
  ledger.seededAt = now;
  ledger.entries = buildSeedEntries(now);
  return ledger;
}

// ---------------------------------------------------------------------------
// Listing / reporting helpers
// ---------------------------------------------------------------------------

function listEntries(ledger, filters = {}) {
  const status = filters.status ? String(filters.status).toLowerCase() : "";
  const detector = filters.detector ? String(filters.detector) : "";
  let entries = ledger.entries.slice();
  if (status === "manual") entries = entries.filter((e) => e.manual);
  else if (status === "active") entries = entries.filter((e) => e.status === "active");
  else if (status === "whitelisted") entries = entries.filter((e) => e.status === "whitelisted");
  else if (status === "recurred") entries = entries.filter((e) => e.recurred);
  else if (status && status !== "all") throw new Error(`Unknown --status "${filters.status}" (use active, whitelisted, manual, recurred or all)`);
  if (filters.manual) entries = entries.filter((e) => e.manual);
  if (detector) entries = entries.filter((e) => e.detector === detector);
  return entries;
}

function ledgerCounts(ledger) {
  const entries = ledger.entries || [];
  return {
    total: entries.length,
    active: entries.filter((e) => e.status === "active").length,
    whitelisted: entries.filter((e) => e.status === "whitelisted").length,
    manual: entries.filter((e) => e.manual).length,
    detectorBacked: entries.filter((e) => !e.manual).length,
    recurred: entries.filter((e) => e.recurred).length,
  };
}

function statusTag(entry) {
  if (entry.status === "whitelisted") return "whitelisted";
  if (entry.manual) return "manual";
  return "active";
}

function formatEntryLine(entry, neededDefault = 5) {
  const tag = statusTag(entry).padEnd(11);
  const det = entry.detector ? `det=${entry.detector}` : "manual (no detector)";
  const rec = entry.recurred ? ` rec=${entry.recurrenceCount}` : "";
  const streak = entry.manual
    ? "streak=n/a"
    : entry.status === "whitelisted"
    ? `streak=whitelisted@${entry.whitelistedAt || "?"}`
    : `streak=${entry.consecutiveClean}/${entry.needed || neededDefault}`;
  return `[${tag}] ${entry.id}  |  ${det}  |  occ=${entry.occurrences}  ${streak}${rec}\n          ${entry.summary}`;
}

function formatList(ledger, entries) {
  const counts = ledgerCounts(ledger);
  const needed = Number((ledger.settings || DEFAULT_SETTINGS).cleanChecksToWhitelist) || 5;
  const lines = [
    `Error ledger — ${counts.total} families (${counts.active} active, ${counts.whitelisted} whitelisted, ${counts.manual} manual, ${counts.recurred} recurred)`,
  ];
  if (!entries.length) lines.push("  (no entries match the filter)");
  for (const entry of entries) lines.push("  " + formatEntryLine(entry, needed).replace(/\n/g, "\n  "));
  return lines.join("\n");
}

function formatMatchLines(matches, limit = 4) {
  const lines = [];
  for (const m of (matches || []).slice(0, limit)) {
    const where = m.sectionKey ? `§${m.sectionKey} ` : "";
    lines.push(`        - ${where}${m.itemId} [${m.field}] ${m.code}: ${truncate(m.excerpt || m.reason, 150)}`);
  }
  if ((matches || []).length > limit) lines.push(`        … ${matches.length - limit} more match(es) in the ledger's lastMatches`);
  return lines;
}

function formatCheckReport(report, ledgerPath) {
  const lines = [];
  lines.push(
    `Error ledger check — run=${report.runId} chapter=${report.chapter} — ${report.scannedItemCount}/${report.chapterItemCount} chapter items scanned` +
      (report.excludedItemCount ? ` (${report.excludedItemCount} excludedFromActiveEval skipped)` : "") +
      (ledgerPath ? `\n  ledger: ${ledgerPath}` : "")
  );
  lines.push(`  questions: ${report.questionsPath}`);
  for (const r of report.checked) {
    if (r.result === "hit") {
      lines.push(
        `  HIT   [${r.id}] ${r.matchCount} match(es) in ${r.matchedItemCount} item(s) via ${r.detector}; clean streak reset 0/${r.neededCleanChecks}; occurrences=${r.occurrences}`
      );
      lines.push(...formatMatchLines(r.matches));
    } else if (r.whitelistedNow) {
      lines.push(
        `  WHITELISTED [${r.id}] ${r.consecutiveClean}/${r.neededCleanChecks} clean checks — now whitelisted at ${r.whitelistedAt}; future checks skip it (reopen when external analysis finds it again)`
      );
    } else {
      lines.push(`  CLEAN [${r.id}] ${r.consecutiveClean}/${r.neededCleanChecks} consecutive clean checks via ${r.detector}`);
    }
  }
  for (const m of report.manualSkipped) {
    lines.push(`  MANUAL [${m.id}] skipped — manual entry (no detector); not auto-checked, will not be auto-whitelisted`);
  }
  for (const u of report.unsupportedSkipped) {
    lines.push(`  SKIP  [${u.id}] unsupported detector "${u.detector}" — not auto-checked`);
  }
  for (const w of report.whitelistedSkipped) {
    lines.push(`  SKIP  [${w.id}] whitelisted since ${w.whitelistedAt} — not re-checked`);
  }
  lines.push(
    `  Summary: ${report.totals.hits} hit, ${report.totals.clean} clean (${report.totals.whitelistedNow} newly whitelisted), ${report.totals.manualSkipped} manual skipped, ${report.totals.whitelistedSkipped} whitelisted skipped, ${report.totals.matchCount} match(es).`
  );
  return lines.join("\n");
}

function entrySummaryForJson(entry) {
  return {
    id: entry.id,
    key: entry.key,
    summary: entry.summary,
    detector: entry.detector,
    manual: entry.manual,
    status: entry.status,
    occurrences: entry.occurrences,
    consecutiveClean: entry.consecutiveClean,
    whitelistedAt: entry.whitelistedAt,
    recurred: entry.recurred,
    recurrenceCount: entry.recurrenceCount,
    reopenedAt: entry.reopenedAt,
    lastRecurrenceSource: entry.lastRecurrenceSource,
    lastSeenAt: entry.lastSeenAt,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `Usage: node scripts/error-ledger.js <command> [options]

Commands:
  list      List error families. Options: --status=active|whitelisted|manual|recurred|all,
            --detector=<name>, --json
  show      Show one family and its event history. Options: --id=<id|key>, --json
  record    Record an error; similarity-merges into an existing family.
            Options: --summary=<text> [--description=<text>] [--key=<family key>]
                     [--detector=<name>|manual] [--severity=low|medium|high]
                     [--example=<text>]... [--source=<ref>]... [--occurrences=N]
                     [--external] [--no-merge] [--threshold=0.5] [--json]
  merge     Explicitly merge families. Options: --from=<id>[,<id>...] --into=<id>
                     (aliases: --id=<from> with --into=<to>; --ids=<into>,<from>...)
                     [--force] [--json]
  reopen    Re-activate a family after an external recurrence (resets clean streak).
            Options: --id=<id|key> [--source=external] [--note=<text>]
                     [--example=<text>]... [--json]
  check     Re-check active, detector-backed families against one chapter's generated
            block-QA items in section-questions.jsonl. Five consecutive clean checks
            whitelist a family; whitelisted families are skipped.
            Options: --run-id=<run> --chapter=<n|A|B|C>
                     [--output-root=<step4 parent or book root>] [--book=<book id>]
                     [--questions=<section-questions.jsonl>] [--data=<ledger path>]
                     [--include-excluded] [--fail-on-hit] [--json]
  seed      Write the built-in historical seed ledger (requires --force to overwrite).
            Options: [--data=<ledger path>] [--force] [--json]

Global options:
  --data=<path>   Ledger JSON path (default: <repo>/data/error-ledger.json)
  --json          Machine-readable JSON on stdout (check/record/list/show/reopen/merge/seed)
  --help          Show this help

Examples:
  node scripts/error-ledger.js list
  node scripts/error-ledger.js check --run-id=section-chunks-review-v2 --chapter=7 --json
  node scripts/error-ledger.js check --run-id=section-chunks-review-v2 --chapter=2 --fail-on-hit
  node scripts/error-ledger.js record --summary="Option truth disagrees with key" --key=option-truth-key-mismatch --detector=option_truth_key_mismatch --example="item X: optionTruth says A,B true but key is A" --source="external review 2027-01-02"
  node scripts/error-ledger.js reopen --id=source-scaffolding --source=external --note="external review found 'supported by the discussion' again"
  node scripts/error-ledger.js merge --from=err-old --into=source-scaffolding
`;

const VALUE_OPTIONS = new Set([
  "id", "key", "summary", "title", "error", "description", "detector", "severity",
  "example", "source", "examples", "sources", "occurrences", "count", "threshold",
  "from", "into", "target", "source-id", "into-id", "ids", "note", "status", "data",
  "run-id", "chapter", "output-root", "book", "questions",
]);
const BOOLEAN_OPTIONS = new Set([
  "json", "external", "no-merge", "force", "include-excluded", "fail-on-hit",
  "help", "manual",
]);
const REPEATABLE_OPTIONS = new Set(["example", "source", "from"]);
const OPTION_ALIASES = {
  "output-root": "outputRoot",
  "run-id": "runId",
  "include-excluded": "includeExcluded",
  "fail-on-hit": "failOnHit",
  "no-merge": "noMerge",
  "source-id": "from",
  "into-id": "into",
  target: "into",
};

function parseArgs(argv = []) {
  const args = { _: [] };
  const setValue = (rawKey, value) => {
    const key = OPTION_ALIASES[rawKey] || rawKey.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (REPEATABLE_OPTIONS.has(rawKey)) {
      if (!Array.isArray(args[key])) args[key] = [];
      args[key].push(value);
    } else {
      args[key] = value;
    }
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--") {
      args._.push(...argv.slice(i + 1));
      break;
    }
    if (!arg.startsWith("--")) {
      args._.push(arg);
      continue;
    }
    const eq = arg.indexOf("=");
    const rawKey = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
    let value = eq === -1 ? undefined : arg.slice(eq + 1);
    if (BOOLEAN_OPTIONS.has(rawKey)) {
      if (value === undefined) value = "true";
      if (!/^(true|false|1|0|yes|no)$/i.test(value)) {
        throw new Error(`Option --${rawKey} expects true/false, got "${value}"`);
      }
      setValue(rawKey, /^(true|1|yes)$/i.test(value));
      continue;
    }
    if (!VALUE_OPTIONS.has(rawKey)) {
      throw new Error(`Unknown option --${rawKey}. Run --help for usage.`);
    }
    if (value === undefined) {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) {
        throw new Error(`Option --${rawKey} requires a value`);
      }
      value = argv[++i];
    }
    setValue(rawKey, value);
  }
  return args;
}

function parseListOption(value) {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value.flatMap((v) => parseListOption(v));
  const text = String(value);
  if (!text.trim()) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map((x) => String(x));
  } catch (err) {
    // not JSON — fall through to "|" or newline separated
  }
  return text
    .split(/\s*\|\s*|\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function numericOption(value, name, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`--${name} must be numeric, got "${value}"`);
  return n;
}

function cliError(message, json) {
  if (json) process.stdout.write(JSON.stringify({ ok: false, error: message }) + "\n");
  process.stderr.write(`error: ${message}\n`);
}

function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    cliError(err.message, false);
    process.stderr.write(USAGE + "\n");
    return 1;
  }
  if (opts.help || !opts._.length) {
    process.stdout.write(USAGE + "\n");
    return opts.help ? 0 : 1;
  }
  const command = String(opts._[0]).toLowerCase();
  const json = Boolean(opts.json);
  const dataPath = opts.data ? path.resolve(opts.data) : DEFAULT_DATA_PATH;

  try {
    if (command === "list" || command === "ls") {
      const ledger = loadLedger(dataPath);
      const entries = listEntries(ledger, { status: opts.status, detector: opts.detector, manual: opts.manual });
      if (json) {
        process.stdout.write(
          JSON.stringify({ ok: true, command: "list", ledgerPath: dataPath, counts: ledgerCounts(ledger), entries }, null, 2) + "\n"
        );
      } else {
        process.stdout.write(formatList(ledger, entries) + "\n");
      }
      return 0;
    }

    if (command === "show") {
      const ledger = loadLedger(dataPath);
      if (!opts.id) throw new Error("show requires --id=<id|key>");
      const entry = findEntry(ledger, opts.id);
      if (!entry) throw new Error(`Entry not found: ${opts.id}`);
      if (json) {
        process.stdout.write(JSON.stringify({ ok: true, command: "show", ledgerPath: dataPath, entry }, null, 2) + "\n");
      } else {
        process.stdout.write(formatEntryLine(entry, Number((ledger.settings || DEFAULT_SETTINGS).cleanChecksToWhitelist) || 5) + "\n");
        process.stdout.write(`  sources: ${(entry.sources || []).join(", ") || "(none)"}\n`);
        process.stdout.write(`  examples (${(entry.examples || []).length}):\n`);
        for (const ex of entry.examples || []) process.stdout.write(`    - ${ex}\n`);
        process.stdout.write(`  events (${(entry.events || []).length}):\n`);
        for (const ev of (entry.events || []).slice(-15)) process.stdout.write(`    - ${ev.at} ${ev.type}${ev.source ? ` (${ev.source})` : ""}${ev.chapter ? ` ch=${ev.chapter}` : ""}${ev.matchCount ? ` matches=${ev.matchCount}` : ""}\n`);
      }
      return 0;
    }

    if (command === "record") {
      const ledger = loadLedger(dataPath, { allowMissing: true });
      const examples = [...parseListOption(opts.examples), ...asArray(opts.example)];
      const sources = [...parseListOption(opts.sources), ...asArray(opts.source)];
      const input = {
        id: opts.id,
        key: opts.key,
        summary: opts.summary !== undefined ? opts.summary : opts.title !== undefined ? opts.title : opts.error !== undefined ? opts.error : opts.description,
        description: opts.summary !== undefined || opts.title !== undefined || opts.error !== undefined ? opts.description : "",
        detector: opts.detector !== undefined ? opts.detector : opts.manual ? "manual" : undefined,
        severity: opts.severity,
        examples,
        sources,
        external: Boolean(opts.external),
        count: opts.occurrences !== undefined ? opts.occurrences : opts.count,
        noMerge: Boolean(opts.noMerge),
        threshold: opts.threshold !== undefined ? numericOption(opts.threshold, "threshold", undefined) : undefined,
      };
      // Default severity when creating via CLI: unspecified -> medium inside recordError.
      const result = recordError(ledger, input, {
        external: Boolean(opts.external),
        noMerge: Boolean(opts.noMerge),
        threshold: opts.threshold !== undefined ? numericOption(opts.threshold, "threshold", undefined) : undefined,
      });
      saveLedger(dataPath, ledger);
      if (json) {
        process.stdout.write(JSON.stringify({ ok: true, command: "record", ledgerPath: dataPath, ...result }, null, 2) + "\n");
      } else {
        const e = result.entry;
        if (result.action === "created") {
          process.stdout.write(`created ${e.id}${e.manual ? " (manual — no detector; not auto-checked)" : ` (detector: ${e.detector})`} — occurrences=${e.occurrences}\n`);
        } else if (result.action === "reopened") {
          process.stdout.write(`reopened ${e.id} — merged external recurrence #${e.recurrenceCount} into a whitelisted family; clean streak reset 0/${e.needed || 5}; previousWhitelistedAt=${e.previousWhitelistedAt}; occurrences=${e.occurrences}\n`);
        } else if (result.action === "recurred") {
          process.stdout.write(`recurred ${e.id} — recurrence #${e.recurrenceCount} (source=${e.lastRecurrenceSource}); clean streak reset; occurrences=${e.occurrences}\n`);
        } else {
          process.stdout.write(`merged into ${e.id} (matchedBy=${result.matchedBy || "?"}${result.similarity !== null ? `, similarity=${result.similarity}` : ""}) — occurrences=${e.occurrences}, examples=${e.examples.length}, sources=${e.sources.length}\n`);
        }
      }
      return 0;
    }

    if (command === "merge") {
      const ledger = loadLedger(dataPath);
      let fromRaw = Array.isArray(opts.from) ? opts.from.join(",") : opts.from;
      let intoId = opts.into;
      if (opts.ids) {
        const ids = String(opts.ids)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (!intoId && ids.length) intoId = ids[0];
        if (fromRaw === undefined) fromRaw = ids.slice(ids[0] === intoId ? 1 : 0).join(",");
      }
      // Accept `--id=<from> --into=<to>` as well as `--id=<into> --from=<from>`.
      if (fromRaw === undefined && intoId && opts.id !== undefined) fromRaw = opts.id;
      if (!intoId && opts.id !== undefined) intoId = opts.id;
      const result = mergeEntries(ledger, {
        fromIds: fromRaw,
        intoId,
        force: Boolean(opts.force),
      });
      saveLedger(dataPath, ledger);
      if (json) {
        process.stdout.write(JSON.stringify({ ok: true, command: "merge", ledgerPath: dataPath, ...result }, null, 2) + "\n");
      } else {
        process.stdout.write(`merged ${result.mergedIds.join(", ")} into ${result.target.id} — occurrences=${result.target.occurrences}, examples=${result.target.examples.length}, sources=${result.target.sources.length}${result.reopened ? " (target reopened from whitelisted)" : ""}\n`);
      }
      return 0;
    }

    if (command === "reopen") {
      const ledger = loadLedger(dataPath);
      if (!opts.id) throw new Error("reopen requires --id=<id|key>");
      const examples = [...parseListOption(opts.examples), ...asArray(opts.example)];
      const result = reopenEntry(ledger, opts.id, {
        source: opts.source || "external",
        note: opts.note,
        examples,
        count: opts.count !== undefined ? numericOption(opts.count, "count", 1) : 1,
      });
      saveLedger(dataPath, ledger);
      if (json) {
        process.stdout.write(JSON.stringify({ ok: true, command: "reopen", ledgerPath: dataPath, ...result }, null, 2) + "\n");
      } else {
        const e = result.entry;
        process.stdout.write(
          `${result.action} ${e.id} — recurrence #${e.recurrenceCount} (source=${e.lastRecurrenceSource}); status=${e.status}; consecutiveClean=0; examples=${e.examples.length}${result.reopened ? `; previousWhitelistedAt=${e.previousWhitelistedAt}` : ""}\n`
        );
      }
      return 0;
    }

    if (command === "check") {
      const ledger = loadLedger(dataPath);
      const report = runCheck(ledger, {
        runId: opts.runId,
        chapter: opts.chapter,
        outputRoot: opts.outputRoot,
        book: opts.book,
        questions: opts.questions,
        includeExcluded: Boolean(opts.includeExcluded),
        now: opts.now,
      });
      saveLedger(dataPath, ledger);
      report.ledgerPath = dataPath;
      if (json) {
        process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      } else {
        process.stdout.write(formatCheckReport(report, dataPath) + "\n");
      }
      if (opts.failOnHit && report.hits.length > 0) return 2;
      return 0;
    }

    if (command === "seed") {
      if (fs.existsSync(dataPath) && !opts.force) {
        throw new Error(`Ledger already exists at ${dataPath}; pass --force to overwrite it with the seed ledger.`);
      }
      const ledger = createSeedLedger({});
      saveLedger(dataPath, ledger);
      if (json) {
        process.stdout.write(JSON.stringify({ ok: true, command: "seed", ledgerPath: dataPath, counts: ledgerCounts(ledger), entries: ledger.entries.map(entrySummaryForJson) }, null, 2) + "\n");
      } else {
        process.stdout.write(`seeded ${ledger.entries.length} error families into ${dataPath}\n`);
      }
      return 0;
    }

    throw new Error(`Unknown command "${command}". Run --help for usage.`);
  } catch (err) {
    cliError(err.message, json);
    return 1;
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  // constants
  SCRIPT_PATH,
  REPO_ROOT,
  DEFAULT_BOOK_ID,
  DEFAULT_BOOK_ROOT,
  DEFAULT_STEP4_ROOT,
  DEFAULT_DATA_PATH,
  DEFAULT_SETTINGS,
  LEDGER_VERSION,
  DETECTORS,
  DETECTOR_NAMES,
  // utilities
  nowIso,
  cleanText,
  cleanLine,
  truncate,
  normalizeText,
  normalizeKey,
  tokenize,
  tokenSet,
  jaccard,
  textSimilarity,
  findSimilarEntry,
  normalizeChapter,
  chapterOf,
  // ledger
  createLedger,
  normalizeEntry,
  normalizeLedger,
  loadLedger,
  saveLedger,
  findEntry,
  listEntries,
  ledgerCounts,
  // mutations
  recordError,
  mergeEntries,
  reopenEntry,
  // detectors
  detectSourceScaffoldingIssue: hasNonBenignScaffolding,
  isBenignScaffoldingOccurrence,
  scanSourceScaffoldingRow,
  detectNotationIssues,
  expandNotationSymbols,
  scanNotationRow,
  detectOptionTruthIssues,
  scanOptionTruthRow,
  // checks / seeds
  resolveQuestionsPath,
  readQuestionsFile,
  runCheck,
  formatMatchExample,
  formatCheckReport,
  formatList,
  buildSeedEntries,
  createSeedLedger,
  seedEntrySpecs,
  // CLI
  parseArgs,
  main,
  USAGE,
};

if (require.main === module) {
  process.exitCode = main();
}

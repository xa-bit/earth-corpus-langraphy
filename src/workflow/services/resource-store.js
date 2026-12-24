"use strict";

/**
 * Clean-stage non-prose resource store.
 *
 * Figure captions, table captions and table bodies are removed from the prose
 * Markdown before chunking so they can never split a sentence/argument in the
 * middle of a chunk paragraph. They are preserved verbatim in a sidecar JSONL
 * file and resolved on demand when downstream text mentions a Figure/Table.
 */

const fs = require("fs");
const path = require("path");

const CAPTION_VERB_RE = /^(?:and|or|to|of|shows?|illustrat\w*|gives?|is|are|was|were|presents?|displays?|indicates?|compares?|depicts?|summari[sz]es?|lists?|reports?|provides?|can|could|will|would|has|have)\b/i;
const FIG_CAPTION_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*(?:Supplementary\s+|Supp\.?\s+)?(?:Figure|Fig\.?)\s*(?:•\s*)?([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)\s*(?:\([a-z]\))?(?:\s*[.:：|—-]\s*|\s+)(.*)$/i;
const TAB_CAPTION_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*(?:Supplementary\s+|Supp\.?\s+)?Table\s*(?:•\s*)?([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)\s*(?:\([a-z]\))?(?:\s*[.:：|—-]\s*|\s+)(.*)$/i;
const FIG_CAPTION_ZH_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*图\s*([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)\s*(?:\([a-z]\))?\s*[.：:、\s]\s*(.*)$/;
const TAB_CAPTION_ZH_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*表\s*([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)\s*(?:\([a-z]\))?\s*[.：:、\s]\s*(.*)$/;

function normalizeLabel(label) {
  return String(label || "")
    .trim()
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, "")
    .replace(/-/g, ".")
    .toUpperCase();
}

function slugLabel(label) {
  return String(label || "auto").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "auto";
}

function cleanCaption(raw) {
  return String(raw || "")
    .replace(/^\s*#{1,6}\s*/, "")
    .replace(/^\s*(?:\*\*|__)/, "")
    .replace(/(?:\*\*|__)\s*$/, "")
    .trim();
}

function isFence(line) {
  return /^\s*(```|~~~)/.test(line);
}

function isStructuralLine(line) {
  const t = String(line || "").trim();
  return !t || /^#{1,6}\s+/.test(t) || /^\s*\|/.test(t) || /^\s*\$\$/.test(t) || /^\s*</.test(t) || /^\s*!\[/.test(t) || /^\s*(?:[-*+]|\d+[.)])\s+/.test(t);
}

function matchCaption(line) {
  // Prose such as "Figure 5-5 shows that ..." is a sentence, not a caption.
  let m = line.match(FIG_CAPTION_RE);
  if (m && !CAPTION_VERB_RE.test(String(m[2] || "").trim())) return { kind: "figure", label: m[1], title: String(m[2] || "").trim() };
  m = line.match(TAB_CAPTION_RE);
  if (m && !CAPTION_VERB_RE.test(String(m[2] || "").trim())) return { kind: "table", label: m[1], title: String(m[2] || "").trim() };
  m = line.match(FIG_CAPTION_ZH_RE);
  if (m && !CAPTION_VERB_RE.test(String(m[2] || "").trim())) return { kind: "figure", label: m[1], title: String(m[2] || "").trim() };
  m = line.match(TAB_CAPTION_ZH_RE);
  if (m && !CAPTION_VERB_RE.test(String(m[2] || "").trim())) return { kind: "table", label: m[1], title: String(m[2] || "").trim() };
  return null;
}

function captionSpan(lines, start) {
  let end = start;
  for (let k = start + 1; k < lines.length && k <= start + 6; k++) {
    const line = lines[k];
    if (isStructuralLine(line) || matchCaption(line)) break;
    end = k;
  }
  return end;
}

function findTableSpans(lines) {
  const spans = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isFence(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (/^\s*<table[\s>]/i.test(line)) {
      let end = i;
      while (end < lines.length && !/<\/table\s*>/i.test(lines[end])) end++;
      if (end < lines.length) {
        spans.push({ start: i, end });
        i = end;
        continue;
      }
    }
    if (/^\s*\|/.test(line)) {
      let end = i;
      while (end + 1 < lines.length && /^\s*\|/.test(lines[end + 1])) end++;
      if (end > i) {
        spans.push({ start: i, end });
        i = end;
      }
    }
  }
  return spans;
}

function headingBefore(lines, lineIndex) {
  for (let i = lineIndex - 1; i >= 0; i--) {
    const m = lines[i].match(/^\s*#{1,6}\s+(.+?)\s*#*\s*$/);
    if (m) return cleanCaption(m[1]).slice(0, 180);
  }
  return "";
}

function uniqueResourceId(base, seen) {
  if (!seen.has(base)) {
    seen.add(base);
    return base;
  }
  let n = 2;
  while (seen.has(`${base}-${n}`)) n++;
  const id = `${base}-${n}`;
  seen.add(id);
  return id;
}

/**
 * Extract figure captions, table captions and full table bodies from cleaned Markdown.
 * Body text outside those blocks is kept in original order as prose.
 */
function extractNonProseResources(markdown) {
  const source = String(markdown || "").replace(/\r\n?/g, "\n");
  const lines = source.split("\n");
  const tableSpans = findTableSpans(lines);
  const inTable = new Uint8Array(lines.length);
  for (const span of tableSpans) for (let i = span.start; i <= span.end; i++) inTable[i] = 1;

  const captions = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (isFence(lines[i])) {
      inFence = !inFence;
      continue;
    }
    if (inFence || inTable[i]) continue;
    const cap = matchCaption(lines[i]);
    if (!cap) continue;
    const end = captionSpan(lines, i);
    captions.push({ ...cap, start: i, end, raw: lines.slice(i, end + 1).join("\n").trim() });
    i = end;
  }

  const consumedCaptions = new Set();
  const entries = [];
  // Pair each table body with its nearest unattached Table caption before/after it.
  for (const span of tableSpans) {
    let capIdx = -1;
    for (let c = captions.length - 1; c >= 0; c--) {
      const cap = captions[c];
      if (cap.kind !== "table" || consumedCaptions.has(cap) || cap.end >= span.start) continue;
      const between = lines.slice(cap.end + 1, span.start);
      if (between.every((line) => !line.trim())) {
        capIdx = c;
        break;
      }
    }
    if (capIdx < 0) {
      for (let c = 0; c < captions.length; c++) {
        const cap = captions[c];
        if (cap.kind !== "table" || consumedCaptions.has(cap) || cap.start <= span.end) continue;
        const between = lines.slice(span.end + 1, cap.start);
        if (between.every((line) => !line.trim())) {
          capIdx = c;
          break;
        }
      }
    }
    const cap = capIdx >= 0 ? captions[capIdx] : null;
    if (cap) consumedCaptions.add(cap);
    const content = lines.slice(span.start, span.end + 1).join("\n").trim();
    entries.push({
      kind: "table",
      label: cap ? cap.label : null,
      captionText: cap ? cleanCaption(cap.raw) : "",
      captionRaw: cap ? cap.raw : "",
      content,
      start: cap ? Math.min(cap.start, span.start) : span.start,
      end: Math.max(span.end, cap ? cap.end : span.end),
      removeStart: span.start,
      removeEnd: span.end,
      captionStart: cap ? cap.start : null,
      captionEnd: cap ? cap.end : null,
    });
  }
  for (let c = 0; c < captions.length; c++) {
    const cap = captions[c];
    if (consumedCaptions.has(cap)) continue;
    entries.push({
      kind: cap.kind,
      label: cap.label,
      captionText: cleanCaption(cap.raw),
      captionRaw: cap.raw,
      content: cap.kind === "table" ? "" : cap.raw,
      start: cap.start,
      end: cap.end,
      removeStart: cap.start,
      removeEnd: cap.end,
      captionStart: cap.start,
      captionEnd: cap.end,
    });
  }

  entries.sort((a, b) => a.start - b.start || a.end - b.end);
  const removed = new Uint8Array(lines.length);
  for (const entry of entries) {
    for (let i = entry.removeStart; i <= entry.removeEnd; i++) removed[i] = 1;
    if (entry.captionStart != null) for (let i = entry.captionStart; i <= entry.captionEnd; i++) removed[i] = 1;
  }
  const kept = [];
  for (let i = 0; i < lines.length; i++) if (!removed[i]) kept.push(lines[i]);
  const prose = kept.join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+/, "").replace(/\s+$/, "") + "\n";

  const seenIds = new Set();
  let figureNo = 0;
  let tableNo = 0;
  const resources = entries.map((entry, entryIndex) => {
    const prefix = entry.kind === "figure" ? "fig" : "tab";
    if (entry.kind === "figure") figureNo++;
    else tableNo++;
    const base = entry.label ? `${prefix}-${slugLabel(entry.label)}` : `${prefix}-auto-${String(entry.kind === "figure" ? figureNo : tableNo).padStart(4, "0")}`;
    const resourceId = uniqueResourceId(base, seenIds);
    const text = entry.kind === "figure"
      ? entry.captionText
      : [entry.captionText, entry.content].filter(Boolean).join("\n\n");
    return {
      resourceId,
      kind: entry.kind,
      label: entry.label,
      normalizedLabel: entry.label ? normalizeLabel(entry.label) : null,
      caption: entry.captionText,
      captionRaw: entry.captionRaw,
      content: entry.content,
      text,
      heading: headingBefore(lines, entry.start),
      sourceLineStart: entry.start + 1,
      sourceLineEnd: entry.end + 1,
      order: entryIndex + 1,
    };
  });
  const stats = {
    figures: resources.filter((r) => r.kind === "figure").length,
    tables: resources.filter((r) => r.kind === "table").length,
    figureCaptions: resources.filter((r) => r.kind === "figure" && r.caption).length,
    tableCaptions: resources.filter((r) => r.kind === "table" && r.caption).length,
    tableContents: resources.filter((r) => r.kind === "table" && r.content).length,
    removedLines: entries.reduce((n, e) => n + (e.removeEnd - e.removeStart + 1), 0),
  };
  return { prose, resources, stats };
}

function writeResourcesJsonl(file, resources) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, (resources || []).map((row) => JSON.stringify(row)).join("\n") + ((resources || []).length ? "\n" : ""), "utf8");
  return file;
}

function readResourcesJsonl(file) {
  try {
    return fs
      .readFileSync(file, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

/** Referenced Figure/Table labels found in a text block. */
function referencedLabels(text) {
  const out = [];
  const add = (kind, label) => {
    const normalizedLabel = normalizeLabel(label);
    if (normalizedLabel) out.push({ kind, normalizedLabel });
  };
  const figRe = /\b(?:Figure|Fig\.?)\s*(?:•\s*)?([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)/gi;
  const tabRe = /\bTable\s*(?:•\s*)?([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)/gi;
  for (const m of String(text || "").matchAll(figRe)) add("figure", m[1]);
  for (const m of String(text || "").matchAll(tabRe)) add("table", m[1]);
  for (const m of String(text || "").matchAll(/图\s*([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)/g)) add("figure", m[1]);
  for (const m of String(text || "").matchAll(/表\s*([A-Z]{0,3}\.?\d+(?:[.\-–]\d+)*[A-Za-z]?)/g)) add("table", m[1]);
  return out;
}

/** On-demand retrieval: only resources actually cited by the supplied text. */
function resourcesReferencedByText(resources, text) {
  const refs = referencedLabels(text);
  if (!refs.length) return [];
  const out = [];
  const seen = new Set();
  for (const ref of refs) {
    for (const resource of resources || []) {
      if (resource.kind !== ref.kind || !resource.normalizedLabel) continue;
      if (resource.normalizedLabel !== ref.normalizedLabel) continue;
      const key = resource.resourceId || `${resource.kind}:${resource.normalizedLabel}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(resource);
    }
  }
  return out;
}

/** Format referenced resources as an optional retrieved context block. */
function formatResourceContext(resources, text, { maxChars = 12000 } = {}) {
  const hits = resourcesReferencedByText(resources, text);
  if (!hits.length) return "";
  const parts = ["## Referenced non-prose resources (retrieved on demand; not present in prose body)"];
  let used = parts[0].length;
  for (const resource of hits) {
    const label = resource.kind === "figure" ? "Figure" : "Table";
    const block = `### ${label} ${resource.label || "(unlabelled)"}\n${resource.text || ""}`;
    if (used + block.length > maxChars) break;
    parts.push(block);
    used += block.length;
  }
  return parts.length > 1 ? parts.join("\n\n") : "";
}

function loadBookResources(cleanJson) {
  if (!cleanJson || !cleanJson.resourcesPath) return [];
  return readResourcesJsonl(cleanJson.resourcesPath);
}

module.exports = {
  extractNonProseResources,
  writeResourcesJsonl,
  readResourcesJsonl,
  loadBookResources,
  referencedLabels,
  resourcesReferencedByText,
  formatResourceContext,
  normalizeLabel,
};

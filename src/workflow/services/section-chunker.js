"use strict";

/**
 * Structural section chunker (preview-first book layout).
 *
 * Instead of packing neighboring sections by min/max length, this cutter uses
 * the document outline:
 *   - every unique numbered section (N.M, or A.1/B.1/C.1 in appendices) is one
 *     candidate chunk, in source order;
 *   - a chapter's heading/intro is attached to its first section;
 *   - sections shorter than `skipBelowChars` (default 1000 characters) are
 *     treated as non-instructional material and moved to the preview-only bucket;
 *   - all exercise blocks (Analytical Problems / Numerical Exercises / …) are
 *     moved to the same preview-only bucket;
 *   - front matter (cover/TOC/preface) and back matter (references/symbols/index)
 *     also go into that bucket;
 *   - exactly ONE preview-only chunk is appended at the end, regardless of how
 *     many short sections/exercise blocks it contains. It is for human review
 *     only and must never be dispatched to knowledge/question/logic tasks.
 *
 * Character counts use JS string length on the cleaned Markdown (headings,
 * formulas and prose included), matching the old chunker's `charLen` metric.
 */

const fs = require("fs");
const { chunkId } = require("../engine/ids");
const { hashText } = require("./store");

const EXERCISE_TITLE_RE = /^(Analytical Problems|Numerical Exercises|Computer Exercises|Problems|Exercises)\b/i;
const BACK_MATTER_TITLE_RE = /^(REFERENCES|References|Bibliography|Index|Symbols|Glossary|Notes)\b/;
const FORMULA_PATTERNS = [
  /\$\$[\s\S]*?\$\$/,
  /(?<!\\)\$[^$\n]+?\$/,
  /\\\[[\s\S]*?\\\]/,
  /\\\([\s\S]*?\\\)/,
  /\\begin\{(?:equation|align|gather|multline|array|matrix|pmatrix|bmatrix|vmatrix|cases|split)\*?\}/,
  /\\(?:frac|dfrac|tfrac|sum|prod|int|oint|partial|nabla|cdot|times|pi|rho|theta|omega|Delta|sigma|epsilon|lambda|mu|nu|tau|phi|psi|zeta|eta|alpha|beta|gamma|delta|kappa|chi|ell|hbar|mathrm|mathbf|mathcal|mathbb|text|left|right|tag)\b/,
  /\\(?:simeq|approx|equiv|propto|rightarrow|Rightarrow|leftarrow|leq|geq|neq|infty|forall|exists)\b/,
];

/** Formula scan used by the short-section policy: TeX delimiters, environments or common math commands. */
function containsFormula(text) {
  const value = String(text || "");
  if (!value.trim()) return false;
  return FORMULA_PATTERNS.some((re) => re.test(value));
}

function splitParagraphs(content, chunkStartOffset, chunkIdValue) {
  const text = String(content || "");
  const rawParts = text.split(/\n{2,}/);
  let cursor = 0;
  const withOffsets = [];
  for (const part of rawParts) {
    const idx = text.indexOf(part, cursor);
    const start = idx >= 0 ? idx : cursor;
    const end = start + part.length;
    withOffsets.push({ text: part, start, end });
    cursor = end;
  }
  const onlyHeadings = (block) =>
    block.text
      .split(/\n/)
      .filter((line) => line.trim())
      .every((line) => /^\s{0,3}#{1,6}\s+/.test(line));
  const merged = [];
  let i = 0;
  while (i < withOffsets.length) {
    let end = i;
    if (onlyHeadings(withOffsets[i])) {
      while (end < withOffsets.length - 1 && onlyHeadings(withOffsets[end])) end++;
    }
    const first = withOffsets[i];
    const last = withOffsets[end];
    merged.push({ text: text.slice(first.start, last.end), start: first.start, end: last.end });
    i = end + 1;
  }
  return merged.map((block, index) => ({
    paragraphId: `${chunkIdValue}::p${index + 1}`,
    order: index + 1,
    text: block.text,
    startOffset: chunkStartOffset + block.start,
    endOffset: chunkStartOffset + block.end,
    relativeStartOffset: block.start,
    relativeEndOffset: block.end,
  }));
}

function parseHeadings(sourceText) {
  const heads = [];
  const re = /^(#{1,6})[ \t]+(.+?)[ \t]*$/gm;
  let m;
  while ((m = re.exec(sourceText))) {
    heads.push({
      offset: m.index,
      endOffset: m.index + m[0].length,
      level: m[1].length,
      title: m[2].replace(/\s+#+\s*$/, "").trim(),
    });
  }
  return heads;
}

function spanText(sourceText, start, end) {
  const raw = sourceText.slice(start, end);
  const lead = raw.length - raw.trimStart().length;
  const trail = raw.length - raw.trimEnd().length;
  return {
    rawStart: start,
    rawEnd: end,
    start: start + lead,
    end: end - trail,
    text: raw.trim(),
    chars: raw.trim().length,
  };
}

function mergeIntervals(intervals) {
  const sorted = intervals
    .filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start)
    .map((x) => ({ start: Math.max(0, x.start), end: x.end }))
    .sort((a, b) => a.start - b.start);
  const out = [];
  for (const item of sorted) {
    const last = out[out.length - 1];
    if (last && item.start <= last.end) last.end = Math.max(last.end, item.end);
    else out.push({ ...item });
  }
  return out;
}

function coverageFromSpans(totalText, spans) {
  const merged = mergeIntervals(spans);
  const gaps = [];
  let cursor = 0;
  for (const item of merged) {
    if (item.start > cursor) gaps.push({ startOffset: cursor, endOffset: item.start, chars: item.start - cursor });
    cursor = Math.max(cursor, item.end);
  }
  if (cursor < totalText.length) gaps.push({ startOffset: cursor, endOffset: totalText.length, chars: totalText.length - cursor });
  const covered = merged.reduce((sum, item) => sum + (item.end - item.start), 0);
  return {
    totalChars: totalText.length,
    coveredChars: covered,
    coverageRatio: totalText.length ? Math.round((covered / totalText.length) * 1000) / 1000 : 0,
    intervals: merged,
    gaps,
    gapRule: "Section mode covers every non-whitespace body span; only whitespace between structural blocks can be a gap. Preview-only material is recorded as ranges rather than one contiguous interval.",
  };
}

function findChapterStarts(heads) {
  return heads
    .map((h, index) => {
      const m = h.level <= 2 ? /^Chapter\s+(\d+)\b/i.exec(h.title) : null;
      return m ? { index, number: Number(m[1]), offset: h.offset, title: h.title } : null;
    })
    .filter(Boolean);
}

function buildSectionChunks({ bookId, cleanedPath, sourceText: givenSource, skipBelowChars = 1000, shortSectionFormulaMerge = true } = {}) {
  if (!bookId) throw new Error("section-chunker requires bookId");
  const sourceText = givenSource != null ? String(givenSource) : fs.readFileSync(cleanedPath, "utf8");
  if (!sourceText.trim()) throw new Error("section-chunker received empty cleaned Markdown");
  const threshold = Math.max(1, Number(skipBelowChars) || 1000);
  const heads = parseHeadings(sourceText);
  if (!heads.length) throw new Error("section-chunker found no Markdown headings");

  const chapterStarts = findChapterStarts(heads);
  if (!chapterStarts.length) throw new Error("section-chunker found no Chapter N headings");
  const bodyStart = chapterStarts[0].offset;

  const appendixHeads = heads.filter((h) => h.offset > bodyStart && h.level <= 2 && /^Appendix\s+[A-Z]\b/i.test(h.title));
  const appendixStart = appendixHeads.length ? appendixHeads[0].offset : null;

  let backStart = sourceText.length;
  const backCandidates = heads.filter((h) => h.offset > bodyStart && h.level <= 2 && BACK_MATTER_TITLE_RE.test(h.title));
  if (backCandidates.length) {
    const lastAppendixStart = appendixHeads.length ? appendixHeads[appendixHeads.length - 1].offset : null;
    const afterAppendix = backCandidates.filter((h) => lastAppendixStart == null || h.offset > lastAppendixStart);
    if (afterAppendix.length) backStart = afterAppendix[0].offset;
    else if (!appendixHeads.length) backStart = backCandidates[0].offset;
  }
  // If appendices exist but no explicit back-matter heading matched, stop at
  // the next top-level heading after the last appendix.
  if (appendixHeads.length && backStart === sourceText.length) {
    const lastAppendix = appendixHeads[appendixHeads.length - 1];
    const nextTop = heads.find((h) => h.offset > lastAppendix.offset && h.level <= 2 && !/^Appendix\s+[A-Z]\b/i.test(h.title));
    if (nextTop) backStart = nextTop.offset;
  }

  const candidates = [];
  const skippedMembers = [];
  const skippedSpans = [];

  // Front matter: everything before "Chapter 1".
  if (bodyStart > 0) {
    const front = spanText(sourceText, 0, bodyStart);
    if (front.text) {
      skippedMembers.push({ reason: "front-matter", title: "Front matter (cover, contents, foreword, preface)", chapter: "", ...front });
    }
  }

  function processRegion({ regionStart, regionEnd, chapterNumber, chapterTitle, sectionHeadingRe, canonicalFromTitle, labelPrefix, kind }) {
    const regionHeads = heads.filter((h) => h.offset >= regionStart && h.offset < regionEnd);
    const exerciseHeads = regionHeads.filter((h) => h.level <= 3 && EXERCISE_TITLE_RE.test(h.title));
    const firstExercise = exerciseHeads.length ? exerciseHeads[0].offset : regionEnd;
    const sectionHeads = [];
    const seen = new Set();
    for (const h of regionHeads) {
      if (h.offset >= firstExercise) continue;
      const m = sectionHeadingRe.exec(h.title);
      if (!m) continue;
      const subLevel = m[3];
      if (subLevel) continue; // N.M.K sub-subsection stays inside its N.M parent
      const canonical = canonicalFromTitle(m);
      if (seen.has(canonical)) continue;
      seen.add(canonical);
      sectionHeads.push({ heading: h, canonical });
    }
    if (!sectionHeads.length) {
      // Entire region has no section heading: keep it in the preview-only bucket.
      const whole = spanText(sourceText, regionStart, regionEnd);
      if (whole.text) skippedMembers.push({ reason: kind === "appendix" ? "unstructured-appendix" : "unstructured-chapter", title: chapterTitle || labelPrefix || `Chapter ${chapterNumber}`, chapter: chapterNumber ? String(chapterNumber) : "", ...whole });
      return;
    }
    for (let i = 0; i < sectionHeads.length; i++) {
      const current = sectionHeads[i];
      const nextOffset = i + 1 < sectionHeads.length ? sectionHeads[i + 1].heading.offset : firstExercise;
      const start = i === 0 ? regionStart : current.heading.offset;
      const end = Math.max(start, nextOffset);
      const span = spanText(sourceText, start, end);
      if (!span.text) {
        skippedMembers.push({ reason: "empty-section", title: current.heading.title, chapter: chapterNumber ? String(chapterNumber) : "", ...span });
        continue;
      }
      const sectionTitle = current.heading.title;
      candidates.push({
        kind: "section",
        canonical: current.canonical,
        chapterNumber,
        chapterTitle,
        title: sectionTitle,
        titlePath: [chapterTitle, sectionTitle].filter(Boolean),
        ...span,
        startOffset: span.start,
        endOffset: span.end,
      });
    }
    // Every exercise block in this region goes to the preview-only bucket.
    for (let i = 0; i < exerciseHeads.length; i++) {
      const start = exerciseHeads[i].offset;
      const end = i + 1 < exerciseHeads.length ? exerciseHeads[i + 1].offset : regionEnd;
      const span = spanText(sourceText, start, end);
      if (!span.text) continue;
      skippedMembers.push({
        reason: "exercise",
        title: `${chapterTitle || labelPrefix || `Chapter ${chapterNumber}`} — ${exerciseHeads[i].title}`,
        chapter: chapterNumber ? String(chapterNumber) : "",
        ...span,
      });
    }
  }

  // Chapters 1..N: chapter heading/intro through the next chapter, or the
  // appendix/back-matter boundary.
  for (let i = 0; i < chapterStarts.length; i++) {
    const chapter = chapterStarts[i];
    const nextChapter = chapterStarts[i + 1]?.offset ?? appendixStart ?? backStart ?? sourceText.length;
    const regionEnd = Math.min(nextChapter, appendixStart ?? sourceText.length, backStart);
    if (regionEnd <= chapter.offset) continue;
    // First h2 title after "Chapter N" (e.g. "5. Diffusive Processes").
    const chapterTitleHead = heads.find((h) => h.offset > chapter.offset && h.offset < regionEnd && h.level <= 2 && !/^Chapter\s+\d+/i.test(h.title) && !/^Part\s+/i.test(h.title));
    const chapterTitle = chapterTitleHead?.title || chapter.title;
    const n = chapter.number;
    processRegion({
      regionStart: chapter.offset,
      regionEnd,
      chapterNumber: n,
      chapterTitle,
      sectionHeadingRe: new RegExp(`^${n}\\.(\\d+)(?:\\.(\\d+))?\\b`),
      canonicalFromTitle: (m) => `${n}.${m[1]}`,
      labelPrefix: `Chapter ${n}`,
      kind: "chapter",
    });
  }

  // Appendices: each Appendix A/B/C is a region; A.1/A.2 etc are sections.
  for (let i = 0; i < appendixHeads.length; i++) {
    const app = appendixHeads[i];
    const nextApp = appendixHeads[i + 1]?.offset ?? backStart;
    const regionEnd = Math.min(nextApp, backStart);
    const letterMatch = /^Appendix\s+([A-Z])\b/i.exec(app.title);
    const letter = letterMatch ? letterMatch[1].toUpperCase() : "";
    processRegion({
      regionStart: app.offset,
      regionEnd,
      chapterNumber: null,
      chapterTitle: app.title,
      sectionHeadingRe: new RegExp(`^${letter}\\.(\\d+)(?:\\.(\\d+))?\\b`, "i"),
      canonicalFromTitle: (m) => `${letter}.${m[1]}`,
      labelPrefix: app.title,
      kind: "appendix",
    });
  }

  // Back matter: references, symbols and index go to the preview-only bucket.
  if (backStart > 0 && backStart < sourceText.length) {
    const back = spanText(sourceText, backStart, sourceText.length);
    if (back.text) skippedMembers.push({ reason: "back-matter", title: "Back matter (references, symbols, index)", chapter: "", ...back });
  }

  // Short-section policy. Sections below the threshold normally go to the one
  // preview-only bucket. With the formula-scan setting enabled, a short section
  // containing a formula is instead appended to the nearest preceding
  // processable section of the same chapter/appendix, so its formulas remain
  // part of the readable/pedagogical flow. If there is no earlier processable
  // section in that chapter/appendix it is promoted to its own chunk.
  candidates.sort((a, b) => a.start - b.start);
  const processableCandidates = [];
  const shortSections = [];
  const formulaMerged = [];
  const lastProcessableByGroup = new Map();
  for (const item of candidates) {
    const group = item.chapterNumber != null
      ? `chapter:${item.chapterNumber}`
      : `appendix:${String(item.titlePath?.[0] || "").replace(/^Appendix\s+/i, "").trim() || "?"}`;
    const isShort = item.chars < threshold;
    const hasFormula = containsFormula(item.text);
    if (!isShort) {
      processableCandidates.push(item);
      lastProcessableByGroup.set(group, item);
      continue;
    }
    if (shortSectionFormulaMerge && hasFormula) {
      const prev = lastProcessableByGroup.get(group);
      if (prev) {
        const originalChars = item.chars;
        const merged = {
          sectionKey: item.canonical,
          title: item.title,
          chars: originalChars,
          reason: "short-section-formula",
          mergedInto: prev.canonical,
        };
        const mergedText = `${prev.text}\n\n${item.text}`;
        prev.text = mergedText;
        prev.chars = mergedText.length;
        prev.end = item.end;
        prev.endOffset = item.end;
        prev.mergedSections = [...(prev.mergedSections || []), merged];
        formulaMerged.push({ ...merged, mergedIntoTitle: prev.title });
        continue;
      }
      // No preceding processable section in this chapter/appendix: keep the
      // formula-bearing section as its own chunk rather than lose it to skip.
      item.promotedShortSection = true;
      item.processableReason = "formula-short-section-no-previous";
      processableCandidates.push(item);
      lastProcessableByGroup.set(group, item);
      continue;
    }
    shortSections.push({ ...item, formulaScan: hasFormula });
  }
  for (const item of shortSections) {
    skippedMembers.push({
      reason: "short-section",
      title: `${item.title} (${item.chars} chars < ${threshold})`,
      chapter: item.chapterNumber ? String(item.chapterNumber) : "",
      ...item,
    });
  }

  skippedMembers.sort((a, b) => a.start - b.start);
  processableCandidates.sort((a, b) => a.start - b.start);

  const skippedCounts = {};
  for (const m of skippedMembers) skippedCounts[m.reason] = (skippedCounts[m.reason] || 0) + 1;

  const chunks = [];
  let order = 0;
  for (const item of processableCandidates) {
    order++;
    const id = chunkId(bookId, order);
    const chapterPath = item.chapterTitle ? [item.chapterTitle] : [];
    chunks.push({
      chunkId: id,
      bookId,
      order,
      documentTitle: bookId,
      chapterPath,
      sectionPath: [item.title],
      headings: [item.title],
      headingPath: [...new Set([...chapterPath, item.title])],
      title: item.title,
      titlePath: item.titlePath,
      titleBasis: "section-heading",
      sectionKey: item.canonical,
      sourceText: item.text,
      sourceStartOffset: item.startOffset,
      sourceEndOffset: item.endOffset,
      sourceRange: { startOffset: item.startOffset, endOffset: item.endOffset, kind: "section" },
      sourceMapping: "section-heading-offset",
      content: item.text,
      contentHash: hashText(item.text),
      charLen: item.chars,
      paragraphs: splitParagraphs(item.text, item.startOffset, id),
      processable: true,
      previewOnly: false,
      skipReason: null,
      skipReasons: [],
      mergedSections: item.mergedSections || [],
      promotedShortSection: item.promotedShortSection === true,
      formulaScan: { shortSectionFormulaMerge: Boolean(shortSectionFormulaMerge), hasFormula: containsFormula(item.text) },
      role: null,
      premise: null,
      premiseRefs: null,
      symbolRefs: null,
      unresolvedRefs: null,
    });
  }

  let previewOnlyChunk = null;
  if (skippedMembers.length) {
    order++;
    const id = chunkId(bookId, order);
    const inner = skippedMembers.map((m) => {
      const label = {
        "front-matter": "FRONT MATTER / TOC / PREFACE — preview only",
        "back-matter": "BACK MATTER / REFERENCES / SYMBOLS / INDEX — preview only",
        exercise: "EXERCISE SECTION — preview only, not processed",
        "short-section": `SHORT SECTION (<${threshold} chars) — preview only, not processed`,
        "unstructured-chapter": "UNSTRUCTURED CHAPTER — preview only, not processed",
        "unstructured-appendix": "UNSTRUCTURED APPENDIX — preview only, not processed",
        "empty-section": "EMPTY SECTION — preview only, not processed",
      }[m.reason] || "PREVIEW ONLY — not processed";
      return `> **${label}**\n>\n> **${m.title}**\n\n${m.text}`;
    }).join("\n\n---\n\n");
    const totalChars = skippedMembers.reduce((sum, m) => sum + m.chars, 0);
    previewOnlyChunk = {
      chunkId: id,
      bookId,
      order,
      documentTitle: bookId,
      chapterPath: ["Preview only — excluded from processing"],
      sectionPath: [],
      headings: [],
      headingPath: ["Preview only — excluded from processing"],
      title: "Preview only — short sections, exercises & front/back matter",
      titlePath: ["Preview only — excluded from processing", "Short sections, exercises, front/back matter"],
      titleBasis: "preview-only-bucket",
      sectionKey: "preview-only",
      sourceText: inner,
      sourceStartOffset: null,
      sourceEndOffset: null,
      sourceRange: null,
      sourceMapping: "discontiguous-preview-only",
      content: inner,
      contentHash: hashText(inner + "\n" + skippedMembers.map((m) => m.title).join("\n")),
      charLen: totalChars,
      paragraphs: [],
      processable: false,
      previewOnly: true,
      skipReason: "preview_only",
      skipReasons: Object.keys(skippedCounts),
      skipCounts: skippedCounts,
      formulaMerge: {
        enabled: Boolean(shortSectionFormulaMerge),
        mergedCount: formulaMerged.length,
        merged: formulaMerged,
      },
      skipMembers: skippedMembers.map((m) => ({
        reason: m.reason,
        title: m.title,
        chapter: m.chapter || "",
        chars: m.chars,
        startOffset: m.startOffset,
        endOffset: m.endOffset,
        text: m.text,
      })),
      role: null,
      premise: null,
      premiseRefs: null,
      symbolRefs: null,
      unresolvedRefs: null,
    };
    chunks.push(previewOnlyChunk);
  }

  const allSpans = [
    ...chunks.filter((c) => c.processable).map((c) => ({ start: c.sourceStartOffset, end: c.sourceEndOffset })),
    ...skippedMembers.map((m) => ({ start: m.start, end: m.end })),
  ];
  const coverage = coverageFromSpans(sourceText, allSpans);
  const processableLens = chunks.filter((c) => c.processable).map((c) => c.charLen).sort((a, b) => a - b);
  const stats = {
    "splitMode": "section",
    "skipBelowChars": threshold,
    "totalChunks": chunks.length,
    "processableChunks": processableLens.length,
    "previewOnlyChunks": previewOnlyChunk ? 1 : 0,
    "skippedMembers": skippedMembers.length,
    "skippedByReason": skippedCounts,
    "processableChars": processableLens.reduce((a, b) => a + b, 0),
    "previewOnlyOriginalChars": skippedMembers.reduce((sum, m) => sum + m.chars, 0),
    "candidateSections": candidates.length,
    "shortSectionCount": shortSections.length + formulaMerged.length,
    "shortSectionsSkipped": shortSections.length,
    "formulaMergedSections": formulaMerged.length,
    "formulaMerged": formulaMerged,
    "shortSectionFormulaMerge": Boolean(shortSectionFormulaMerge),
    "processableMin": processableLens[0] || 0,
    "processableMax": processableLens[processableLens.length - 1] || 0,
    "processableMedian": processableLens.length ? processableLens[Math.floor((processableLens.length - 1) / 2)] : 0,
    "longSectionsOver16000": processableLens.filter((n) => n > 16000).length,
    "coverageRatio": coverage.coverageRatio,
  };
  return {
    chunks,
    previewOnlyChunk,
    skippedMembers,
    processableChunks: chunks.filter((c) => c.processable),
    coverage,
    stats,
    threshold,
    formulaMerged,
    formulaMerge: {
      enabled: Boolean(shortSectionFormulaMerge),
      mergedCount: formulaMerged.length,
      merged: formulaMerged,
    },
    sourceChars: sourceText.length,
    sourceHash: hashText(sourceText),
  };
}

module.exports = { buildSectionChunks, containsFormula, parseHeadings, splitParagraphs, coverageFromSpans, EXERCISE_TITLE_RE, FORMULA_PATTERNS };

"use strict";

/**
 * Smart inner segmentation for a section chunk.
 *
 * Reuses the lessons of the earlier chunk splitter:
 *  - sub-subsection headings (15.4.1, 15.4.2, …) are atomic units; keep each
 *    unit whole and pack whole units up to maxChars (never cut inside a unit
 *    unless the unit itself exceeds maxChars);
 *  - only sections without internal headings fall back to buildWindows
 *    (~2000-char semantic windows);
 *  - window boundaries are repaired with sentence-level, formula-aware rules:
 *      * an anaphoric lead-in sentence ("This set of equations …", "During the
 *        oceanic adjustment … Equation (15.39)") moves to the previous block;
 *      * a trailing continuation paragraph ("Adding to this variability …")
 *        moves whole when it is the last block and fits;
 *      * lead-in formula/where glue is kept together (the window splitter
 *        already protects atoms; this adds the sentence-level bridge).
 * Uses the protected sentence splitter from the prior splitter (math decimals,
 * inline formulas and abbreviations are not broken).
 */

const { buildWindows } = require("../stages/knowledge");
const { splitSentencesProtected } = require("../../core/chunking/server/derivation");

const DEFAULT_MAX_CHARS = 16000;
const DEFAULT_INTERVAL = 2000;

// A leading sentence that explicitly looks back at the previous block.
const LOOKBACK_START_RE = /^(This (?:set of equations|equations?|equation|result|relation|solution|expression|formula|balance|argument|analysis|approach|treatment|model|system|condition|value|estimate|quantity|effect|term|process|example|point|section|chapter)\b|These\b|That\b|Those\b|Such\b|It\b|They\b|Here\b|Hence\b|Thus\b|Therefore\b|From (?:the|this|these|that|above|preceding)\b|Using\b|Substituting\b|Combining\b|Inserting\b|Applying\b|According to\b|Equation\s*\(|Relation\s*\(|Formula\s*\(|During\b|At (?:superinertial|subinertial|long|short|small|large|low|high|leading|first|zero|steady|finite)\b|For (?:superinertial|subinertial|long|short|small|large|low|high|finite|weak|strong)\b|If we were now\b|Adding to\b|Because\b|Since\b|When\b|As\b|On the other hand\b|In (?:this|that|the same|contrast|addition|either|both)\b|where\b|with\b|which\b|and\b|on which\b|the solution\b)/i;
const EXPLICIT_EQ_REF_RE = /(?:Equation|Eq\.?|relation|formula|expression)\s*\(?\s*\d+\.\d+[a-z]?\s*\)?|\(\s*\d+\.\d+[a-z]?\s*\)/i;

function leadingHeadings(text) {
  const out = [];
  const lines = String(text || "").split("\n");
  for (const raw of lines) {
    const m = /^(#{1,6})\s+(.+?)\s*$/.exec(raw.trim());
    if (!m) break;
    out.push({ level: m[1].length, title: m[2].replace(/\s+#+\s*$/, "").trim() });
  }
  return out;
}

function isInternalHeading(h, { sectionTitle, sectionLevel }) {
  const title = h.title || "";
  if (!title || title === sectionTitle) return false;
  if (/^(Chapter|Part)\s+/i.test(title)) return false;
  if (title.toLowerCase() === "introduction") return false;
  if (/^\d+\.\d+\.\d+\b/.test(title) || /^[A-Z]\.\d+\.\d+\b/.test(title)) return true;
  return sectionLevel > 0 && h.level > sectionLevel;
}

function unitDescriptor(paragraphs, heading = "", reason = "subsubsection-atomic") {
  const text = paragraphs.map((p) => p.text || "").join("\n\n");
  return {
    heading,
    paragraphs,
    text,
    chars: text.length,
    paragraphStart: Number(paragraphs[0]?.order || 1),
    paragraphEnd: Number(paragraphs[paragraphs.length - 1]?.order || 1),
    paragraphCount: paragraphs.length,
    reason,
  };
}

/** Split one oversized atomic unit with buildWindows, then repair boundaries. */
function splitOversizedUnit(unit, { interval, maxChars }) {
  const synthetic = {
    chunkId: "inner-unit",
    paragraphs: unit.paragraphs,
  };
  let windows;
  try {
    windows = buildWindows(synthetic, interval, 0, maxChars);
  } catch {
    windows = [{ sourceParagraphs: unit.paragraphs, text: unit.text, charLen: unit.chars }];
  }
  const blocks = windows.map((w) => unitDescriptor(w.sourceParagraphs || unit.paragraphs, unit.heading, "oversized-unit-window"));
  return repairWindowBoundaries(blocks, { maxChars });
}

function looksLikeLookback(paragraphText) {
  const text = String(paragraphText || "").trim();
  if (!text || text.startsWith("#")) return false;
  const firstSentence = splitSentencesProtected(text)[0] || text;
  if (LOOKBACK_START_RE.test(firstSentence.trim())) return true;
  // Any explicit equation/relation reference in the opening sentence, even
  // with a neutral opener ("During the adjustment … Equation (15.39) …").
  return EXPLICIT_EQ_REF_RE.test(firstSentence);
}

function recalc(block) {
  block.text = block.paragraphs.map((p) => p.text || "").join("\n\n");
  block.chars = block.text.length;
  if (block.paragraphs.length) {
    block.paragraphStart = Number(block.paragraphs[0].order || 1);
    block.paragraphEnd = Number(block.paragraphs[block.paragraphs.length - 1].order || 1);
    block.paragraphCount = block.paragraphs.length;
  }
  return block;
}

function cloneBlock(block) {
  return {
    ...block,
    paragraphs: block.paragraphs.map((p) => ({ ...p })),
  };
}

/**
 * Repairs buildWindows boundaries at sentence/paragraph level. Returns new
 * blocks (input blocks are not mutated).
 */
function repairWindowBoundaries(inputBlocks, { maxChars = DEFAULT_MAX_CHARS } = {}) {
  const blocks = inputBlocks.map(cloneBlock).map(recalc).filter((b) => b.paragraphs.length);
  let i = 1;
  let guard = 0;
  while (i < blocks.length && guard++ < 5000) {
    const prev = blocks[i - 1];
    const cur = blocks[i];
    if (!prev.paragraphs.length || !cur.paragraphs.length) { i++; continue; }
    const firstPara = cur.paragraphs[0];
    const firstText = String(firstPara.text || "");
    if (!looksLikeLookback(firstText)) { i++; continue; }

    const sep = 2; // joining two paragraphs with \n\n
    const prevChars = prev.chars || prev.text.length;
    const curChars = cur.chars || cur.text.length;
    const sentences = splitSentencesProtected(firstText);
    const firstSentence = (sentences[0] || firstText).trim();
    const rest = firstText.slice(firstSentence.length).trimStart();

    // Trailing continuation paragraph: move the whole paragraph to the
    // previous block when this is the last block and it fits.
    if (i === blocks.length - 1 && cur.paragraphs.length === 1 && prevChars + sep + curChars <= maxChars) {
      prev.paragraphs.push(...cur.paragraphs);
      recalc(prev);
      blocks.splice(i, 1);
      continue;
    }

    // Otherwise move only the look-back sentence to the previous block.
    if (firstSentence && prevChars + 1 + firstSentence.length <= maxChars) {
      const lastPrev = prev.paragraphs[prev.paragraphs.length - 1];
      lastPrev.text = `${String(lastPrev.text || "").trimEnd()} ${firstSentence}`.trim();
      if (rest) {
        firstPara.text = rest;
        // relative/absolute paragraph offsets no longer matter for preview;
        // keep the paragraph object in place with the shortened text.
      } else {
        cur.paragraphs.shift();
      }
      recalc(prev);
      recalc(cur);
      if (!cur.paragraphs.length) {
        blocks.splice(i, 1);
        continue;
      }
    }
    i++;
  }
  return blocks.filter((b) => b.paragraphs.length).map(recalc);
}

function buildInnerSegments(chunk, options = {}) {
  if (!chunk || !Array.isArray(chunk.paragraphs) || !chunk.paragraphs.length) {
    throw new Error(`inner-segmenter requires a chunk with paragraphs: ${chunk?.chunkId || "?"}`);
  }
  const maxChars = Math.max(200, Number(options.maxChars ?? options.max_chars) || DEFAULT_MAX_CHARS);
  const interval = Math.max(200, Number(options.interval) || DEFAULT_INTERVAL);
  const sectionTitle = String((chunk.sectionPath || [])[0] || chunk.title || "").trim();
  const allLeading = chunk.paragraphs.flatMap((p) => leadingHeadings(p.text)).filter((h) => h.title === sectionTitle);
  const sectionLevel = allLeading.length ? Math.min(...allLeading.map((h) => h.level)) : 3;

  // 1) Build heading-atomic units (sub-subsections stay whole).
  const units = [];
  let current = null;
  let sawInternal = false;
  for (const p of chunk.paragraphs) {
    const heads = leadingHeadings(p.text);
    const internal = heads.find((h) => isInternalHeading(h, { sectionTitle, sectionLevel }));
    if (internal) {
      sawInternal = true;
      if (current && current.paragraphs.length) units.push(current);
      current = { heading: internal.title, paragraphs: [p] };
    } else {
      if (!current) current = { heading: sectionTitle, paragraphs: [] };
      current.paragraphs.push(p);
    }
  }
  if (current && current.paragraphs.length) units.push(current);

  // 2) Heading-atomic packing: whole units, maxChars bound. Oversized units
  // are split with the smart window fallback.
  if (sawInternal && units.length > 1) {
    const blocks = [];
    let cursor = null;
    const flush = () => {
      if (cursor) { blocks.push(unitDescriptor(cursor.paragraphs, cursor.heading, "subsubsection-atomic-pack")); cursor = null; }
    };
    for (const unit of units) {
      const unitBlocks = unitDescriptor(unit.paragraphs, unit.heading, "subsubsection-atomic-pack");
      if (unitBlocks.chars > maxChars) {
        flush();
        const parts = splitOversizedUnit(unitBlocks, { interval, maxChars });
        for (const part of parts) blocks.push({ ...part, heading: unit.heading, reason: "oversized-subsubsection-smart" });
        continue;
      }
      const currentChars = cursor ? cursor.paragraphs.map((p) => p.text || "").join("\n\n").length : 0;
      if (cursor && currentChars + 2 + unitBlocks.chars > maxChars) flush();
      if (!cursor) cursor = { heading: unit.heading, paragraphs: [] };
      cursor.paragraphs.push(...unit.paragraphs);
    }
    flush();
    const segments = blocks.map((b, index) => ({ ...b, index: index + 1, id: `B${index + 1}` }));
    return {
      method: "subsubsection-atomic-pack",
      config: { strategy: "subsubsection-atomic-pack+smart-window", maxChars, interval, boundaryRepair: "lookback-sentence-and-trailing-continuation" },
      segments,
      stats: {
        segments: segments.length,
        minChars: Math.min(...segments.map((s) => s.chars)),
        maxChars: Math.max(...segments.map((s) => s.chars)),
        totalChars: segments.reduce((sum, s) => sum + s.chars, 0),
        headingUnits: units.length,
      },
    };
  }

  // 3) No internal headings: semantic windows + sentence-level boundary repair.
  const synthetic = { chunkId: chunk.chunkId, paragraphs: chunk.paragraphs };
  const windows = buildWindows(synthetic, interval, 0, maxChars);
  let blocks = windows.map((w) => unitDescriptor(w.sourceParagraphs || chunk.paragraphs, sectionTitle, "semantic-window"));
  blocks = repairWindowBoundaries(blocks, { maxChars });
  const segments = blocks.map((b, index) => ({ ...b, index: index + 1, id: `B${index + 1}` }));
  return {
    method: "buildWindows+smart-boundary",
    config: { strategy: "buildWindows+smart-boundary", interval, overlap: 0, maxChars, boundaryRepair: "lookback-sentence-and-trailing-continuation" },
    segments,
    stats: {
      segments: segments.length,
      minChars: Math.min(...segments.map((s) => s.chars)),
      maxChars: Math.max(...segments.map((s) => s.chars)),
      totalChars: segments.reduce((sum, s) => sum + s.chars, 0),
    },
  };
}

module.exports = { buildInnerSegments, repairWindowBoundaries, splitSentencesProtected, LOOKBACK_START_RE, EXPLICIT_EQ_REF_RE };

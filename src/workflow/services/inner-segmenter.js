"use strict";

/**
 * Smart inner segmentation for a section chunk — medium granularity.
 *
 * Defaults: target window ~1800 chars, hard max 3600 chars, min block 900.
 * This keeps each inner block readable (~1.5-2.5k chars) so a 16k section gets
 * roughly 7-10 blocks instead of 2 giant blocks, while retaining the smart
 * boundary rules from the earlier experiments:
 *
 *  - Semantic windows come from the existing buildWindows splitter: complete
 *    paragraphs / display formulas / inline math are kept whole.
 *  - A block must not start with a "look-back" sentence referring to formulas
 *    or text in the previous block (e.g. "This set of equations ...",
 *    "From the preceding solution ...", "During ... Equation (15.39) ...").
 *    The whole first paragraph moves back when removing only the look-back
 *    sentence would leave a lowercase sentence fragment; otherwise only the
 *    look-back sentence moves back, so a display formula keeps its lead-in.
 *  - A non-final internal sub-subsection heading is absorbed into the previous
 *    block together with its opening paragraph when the previous block ends
 *    with such a look-back transition or is still short — so 15.4.3 does not
 *    start a fresh block (its heading + intro close the previous block; the
 *    following ~2k blocks continue 15.4.3). The FINAL internal heading always
 *    starts a clean block (15.4.4 -> last block).
 *  - Trailing continuation paragraphs (e.g. "Adding to ...") merge whole into
 *    the previous block if they fit; short blocks (<minBlockChars) merge with
 *    a neighbour, preferring the previous block so heading-led blocks stay
 *    clean.
 */

const { buildWindows } = require("../stages/knowledge");
const { splitSentencesProtected } = require("../../core/chunking/server/derivation");

const DEFAULT_MAX_CHARS = 3600;
const DEFAULT_MIN_BLOCK_CHARS = 900;
const DEFAULT_INTERVAL = 1800;

const LOOKBACK_START_RE = /^(This (?:set of equations|equations?|equation|result|relation|solution|expression|formula|balance|argument|analysis|approach|treatment|model|system|condition|value|estimate|quantity|effect|term|process|example|point|section|chapter)\b|These\b|That\b|Those\b|Such\b|It\b|They\b|Here\b|Hence\b|Thus\b|Therefore\b|From (?:the|this|these|that|above|preceding)\b|Using\b|Substituting\b|Combining\b|Inserting\b|Applying\b|According to\b|Equation\s*\(|Relation\s*\(|Formula\s*\(|During\b|At (?:superinertial|subinertial|long|short|small|large|low|high|leading|first|zero|steady|finite)\b|For (?:superinertial|subinertial|long|short|small|large|low|high|finite|weak|strong)\b|If we were now\b|Adding to\b|Because\b|Since\b|When\b|As\b|On the other hand\b|In (?:this|that|the same|contrast|addition|either|both)\b|where\b|with\b|which\b|and\b|on which\b)/i;
const EXPLICIT_EQ_REF_RE = /(?:Equation|Eq\.?|relation|formula|expression)\s*\(?\s*\d+\.\d+[a-z]?\s*\)?|\(\s*\d+\.\d+[a-z]?\s*\)/i;
const INTERNAL_HEADING_LINE_RE = /^(#{1,6})\s+((?:\d+\.\d+\.\d+|[A-Z]\.\d+\.\d+)\b[^\n]*)$/gm;

function internalHeadingTitleOfParagraph(text) {
  const value = String(text || "");
  INTERNAL_HEADING_LINE_RE.lastIndex = 0;
  const m = INTERNAL_HEADING_LINE_RE.exec(value);
  return m ? m[2].trim() : "";
}

function unitDescriptor(paragraphs, heading = "", reason = "semantic-window") {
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

function looksLikeLookback(paragraphText) {
  const text = String(paragraphText || "").trim();
  if (!text || text.startsWith("#")) return false;
  const firstSentence = splitSentencesProtected(text)[0] || text;
  if (LOOKBACK_START_RE.test(firstSentence.trim())) return true;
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
  return { ...block, paragraphs: block.paragraphs.map((p) => ({ ...p })) };
}

/** Short standalone labels (e.g. figure legends "Initially" / "After adjustment, case I"). */
function isShortLeadLabel(text) {
  const t = String(text || "").trim();
  if (!t || t.length > 70) return false;
  if (/^#/.test(t) || /^\$/.test(t) || /\\/.test(t)) return false;
  if (/[.!?:;]$/.test(t)) return false;
  return /[A-Za-z]/.test(t);
}

function mergeShortBlocks(blocks, { maxChars, minBlockChars }) {
  if (!(minBlockChars > 0) || blocks.length < 2) return blocks;
  let changed = true;
  let guard = 0;
  while (changed && blocks.length > 1 && guard++ < 500) {
    changed = false;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].chars >= minBlockChars) continue;
      // Prefer merging a short block backwards so the next block keeps its
      // boundary (especially heading-led blocks such as 15.4.4).
      if (i > 0 && blocks[i - 1].chars + 2 + blocks[i].chars <= maxChars) {
        blocks[i - 1].paragraphs.push(...blocks[i].paragraphs);
        recalc(blocks[i - 1]);
        blocks.splice(i, 1);
        changed = true;
        break;
      }
      if (i + 1 < blocks.length && blocks[i].chars + 2 + blocks[i + 1].chars <= maxChars) {
        blocks[i].paragraphs.push(...blocks[i + 1].paragraphs);
        recalc(blocks[i]);
        blocks.splice(i + 1, 1);
        changed = true;
        break;
      }
    }
  }
  return blocks;
}

/**
 * Ensure the final internal sub-subsection heading starts a clean block.
 * If the heading paragraph currently sits inside a block after other
 * paragraphs, split the block right before that paragraph.
 */
function enforceFinalHeadingBoundary(blocks, { lastInternalHeadingTitle }) {
  const finalTitle = String(lastInternalHeadingTitle || "").trim().toLowerCase();
  if (!finalTitle) return blocks;
  const out = [];
  for (const block of blocks) {
    let cutAt = -1;
    for (let k = 0; k < block.paragraphs.length; k++) {
      const title = internalHeadingTitleOfParagraph(block.paragraphs[k].text);
      if (title && title.trim().toLowerCase() === finalTitle) { cutAt = k; break; }
    }
    if (cutAt > 0) {
      const before = cloneBlock({ ...block, paragraphs: block.paragraphs.slice(0, cutAt) });
      const after = cloneBlock({ ...block, paragraphs: block.paragraphs.slice(cutAt) });
      out.push(recalc(before), recalc(after));
    } else {
      out.push(block);
    }
  }
  return out;
}

function repairWindowBoundaries(inputBlocks, {
  maxChars = DEFAULT_MAX_CHARS,
  minBlockChars = DEFAULT_MIN_BLOCK_CHARS,
  lastInternalHeadingTitle = "",
} = {}) {
  let blocks = inputBlocks.map(cloneBlock).map(recalc).filter((b) => b.paragraphs.length);
  blocks = enforceFinalHeadingBoundary(blocks, { lastInternalHeadingTitle });
  const lastHeadingNorm = String(lastInternalHeadingTitle || "").trim().toLowerCase();
  let i = 1;
  let guard = 0;
  while (i < blocks.length && guard++ < 10000) {
    const prev = blocks[i - 1];
    const cur = blocks[i];
    if (!prev.paragraphs.length || !cur.paragraphs.length) { i++; continue; }
    const curHead = internalHeadingTitleOfParagraph(cur.paragraphs[0].text);
    const isFinalHeading = curHead && curHead.trim().toLowerCase() === lastHeadingNorm;

    // 1) Internal heading at block start: absorb it (with its opening
    // paragraph) into the previous block for non-final headings when the
    // previous block ends with a look-back transition or is still short.
    if (curHead) {
      if (!isFinalHeading && cur.paragraphs.length > 1) {
        const prevLast = prev.paragraphs[prev.paragraphs.length - 1]?.text || "";
        const wantAbsorb = looksLikeLookback(prevLast) || prev.chars < minBlockChars * 1.1;
        if (wantAbsorb && prev.chars + 2 + cur.chars > 0 && prev.chars + 2 + String(cur.paragraphs[0].text || "").length <= maxChars) {
          prev.paragraphs.push(cur.paragraphs[0]);
          cur.paragraphs.shift();
          recalc(prev);
          recalc(cur);
          i++;
          continue;
        }
      }
      i++;
      continue;
    }

    // 0) Leading short labels / figure-legend fragments stay with the
    // previous block when a longer paragraph follows in this block.
    if (cur.paragraphs.length > 1) {
      let k = 0;
      while (k < cur.paragraphs.length - 1 && isShortLeadLabel(cur.paragraphs[k].text)) k++;
      if (k > 0 && String(cur.paragraphs[k].text || "").length > 120) {
        const lead = cur.paragraphs.slice(0, k);
        const leadChars = lead.map((p) => p.text || "").join("\n\n").length;
        if (prev.chars + 2 + leadChars <= maxChars) {
          prev.paragraphs.push(...lead);
          cur.paragraphs.splice(0, k);
          recalc(prev);
          recalc(cur);
          i++;
          continue;
        }
      }
    }

    const firstPara = cur.paragraphs[0];
    const firstText = String(firstPara.text || "");
    if (!looksLikeLookback(firstText)) { i++; continue; }

    // 2) Trailing continuation paragraph: move the whole block back when it
    // is the last block, is a single paragraph and fits.
    if (i === blocks.length - 1 && cur.paragraphs.length === 1 && prev.chars + 2 + cur.chars <= maxChars) {
      prev.paragraphs.push(...cur.paragraphs);
      recalc(prev);
      blocks.splice(i, 1);
      continue;
    }

    const sentences = splitSentencesProtected(firstText);
    const firstSentence = (sentences[0] || firstText).trim();
    const rest = firstText.slice(firstSentence.length).trimStart();
    const restStartsLower = Boolean(rest) && /^[a-z]/.test(rest);

    // 3) Whole first paragraph moves back when the remainder would start with
    // a lowercase fragment (e.g. p22 "This set of equations ... naturally, u
    // vanishes ..."), or when the paragraph is a single sentence.
    if ((!rest || restStartsLower) && prev.chars + 2 + cur.chars >= 0 && prev.chars + 2 + firstText.length <= maxChars) {
      prev.paragraphs.push(firstPara);
      cur.paragraphs.shift();
      recalc(prev);
      recalc(cur);
      if (!cur.paragraphs.length) { blocks.splice(i, 1); continue; }
      continue;
    }

    // 4) Otherwise move only the look-back first sentence; this keeps the
    // rest of the paragraph (e.g. "Far offshore ... flow reduces to") with
    // the formula it introduces in the following block.
    if (firstSentence && prev.chars + 1 + firstSentence.length <= maxChars) {
      const lastPrev = prev.paragraphs[prev.paragraphs.length - 1];
      lastPrev.text = `${String(lastPrev.text || "").trimEnd()} ${firstSentence}`.trim();
      if (rest) firstPara.text = rest;
      else cur.paragraphs.shift();
      recalc(prev);
      recalc(cur);
      if (!cur.paragraphs.length) { blocks.splice(i, 1); continue; }
    }
    i++;
  }
  return mergeShortBlocks(blocks.filter((b) => b.paragraphs.length).map(recalc), { maxChars, minBlockChars });
}

/** Split paragraphs into groups at internal sub-subsection headings. */
function splitParagraphGroups(paragraphs) {
  const starts = [];
  for (let i = 0; i < paragraphs.length; i++) {
    if (i === 0 || internalHeadingTitleOfParagraph(paragraphs[i].text)) starts.push(i);
  }
  const groups = [];
  for (let gi = 0; gi < starts.length; gi++) {
    const from = starts[gi];
    const to = gi + 1 < starts.length ? starts[gi + 1] : paragraphs.length;
    const ps = paragraphs.slice(from, to);
    const text = ps.map((p) => p.text || "").join("\n\n");
    groups.push({ paragraphs: ps, chars: text.length, title: internalHeadingTitleOfParagraph(ps[0]?.text || "") });
  }
  return groups;
}

/** Segment one contiguous run of paragraphs (never crossing a sub-subsection boundary). */
function segmentParagraphRun(paragraphs, { chunkId, interval, maxChars, minBlockChars, label = "" }) {
  const windows = buildWindows({ chunkId, paragraphs }, interval, 0, maxChars);
  const blocks = windows.map((w) => unitDescriptor(w.sourceParagraphs || paragraphs, label, label ? "subsection-window" : "semantic-window"));
  return repairWindowBoundaries(blocks, { maxChars, minBlockChars, lastInternalHeadingTitle: "" });
}

function buildInnerSegments(chunk, options = {}) {
  if (!chunk || !Array.isArray(chunk.paragraphs) || !chunk.paragraphs.length) {
    throw new Error(`inner-segmenter requires a chunk with paragraphs: ${chunk?.chunkId || "?"}`);
  }
  const maxChars = Math.max(200, Number(options.maxChars ?? options.max_chars) || DEFAULT_MAX_CHARS);
  const minBlockChars = Math.max(0, Number(options.minBlockChars ?? options.min_block_chars) || DEFAULT_MIN_BLOCK_CHARS);
  const interval = Math.max(200, Number(options.interval) || DEFAULT_INTERVAL);
  const sectionTitle = String((chunk.sectionPath || [])[0] || chunk.title || "").trim();

  const headings = [];
  for (const p of chunk.paragraphs) {
    for (const line of String(p.text || "").split("\n")) {
      if (!/^#{1,6}\s+/.test(line)) continue;
      const title = internalHeadingTitleOfParagraph(line);
      if (title) headings.push(title);
    }
  }

  let blocks = [];
  let strategy = "smart-medium-window";
  let groupInfo = [];

  if (headings.length) {
    // Sub-subsection-aware mode: default boundaries align with internal
    // headings (a block never straddles two sub-subsections). Only a
    // sub-subsection whose total is shorter than minBlockChars may be merged
    // into the previous block as the "too short" exception.
    strategy = "subsubsection-aware-medium-window";
    const groups = splitParagraphGroups(chunk.paragraphs);
    const parts = [];
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      const gblocks = segmentParagraphRun(g.paragraphs, {
        chunkId: chunk.chunkId, interval, maxChars, minBlockChars,
        label: g.title || sectionTitle || `subsection-${gi + 1}`,
      });
      groupInfo.push({ index: gi + 1, title: g.title, chars: g.chars, blocks: gblocks.length });
      const tooShort = minBlockChars > 0 && g.chars < minBlockChars;
      if (tooShort && parts.length) {
        const prev = parts[parts.length - 1];
        const last = prev[prev.length - 1];
        if (last.chars + 2 + g.chars <= maxChars) {
          last.paragraphs.push(...g.paragraphs);
          recalc(last);
          groupInfo[groupInfo.length - 1].mergedInto = groupInfo[groupInfo.length - 2].index;
          groupInfo[groupInfo.length - 2].blocks = prev.length;
          continue;
        }
      }
      parts.push(gblocks);
    }
    blocks = parts.flat();
  } else {
    blocks = segmentParagraphRun(chunk.paragraphs, { chunkId: chunk.chunkId, interval, maxChars, minBlockChars });
  }

  const segments = blocks.map((b, index) => ({ ...b, index: index + 1, id: `B${index + 1}` }));
  const stats = {
    segments: segments.length,
    minChars: Math.min(...segments.map((s) => s.chars)),
    maxChars: Math.max(...segments.map((s) => s.chars)),
    totalChars: segments.reduce((sum, s) => sum + s.chars, 0),
    internalHeadings: headings.length,
  };
  if (groupInfo.length) stats.subsections = groupInfo;
  return {
    method: strategy,
    config: {
      strategy, interval, overlap: 0, maxChars, minBlockChars,
      subsectionPolicy: headings.length ? "never-straddle-internal-headings; merge-subsection-only-if-shorter-than-minBlockChars" : "n/a (no internal headings)",
      boundaryRepair: "lookback-first-sentence-or-paragraph + leading-label/trailing-continuation + short-block-merge (within subsection)",
    },
    segments,
    stats,
  };
}

module.exports = {
  buildInnerSegments, repairWindowBoundaries, splitSentencesProtected, mergeShortBlocks, splitParagraphGroups,
  LOOKBACK_START_RE, EXPLICIT_EQ_REF_RE, DEFAULT_MAX_CHARS, DEFAULT_MIN_BLOCK_CHARS, DEFAULT_INTERVAL,
};

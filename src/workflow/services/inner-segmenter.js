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
// Small boundary context overlap: a block that starts with display math may
// repeat the previous block's final narrative lead-in at its start. The same
// paragraph then belongs to both blocks (so the previous block is unchanged
// and the formula block no longer loses the sentence that introduces it).
const DEFAULT_CONTEXT_OVERLAP_CHARS = 240;
const DISPLAY_MATH_START_RE = /^\s*(?:\$\$|\\\[|\\begin\{(?:equation|align|alignat|gather|multline|eqnarray|array)\*?\})/;
const LEAD_IN_END_RE = /(?:yield|yields|gives?|becomes?|follows?|as follows|read(?:s)?|where|is|are|be|with|:)\s*$/i;

const LOOKBACK_START_RE = /^(This (?:set of equations|equations?|equation|result|relation|solution|expression|formula|balance|argument|analysis|approach|treatment|model|system|condition|value|estimate|quantity|effect|term|process|example|point|section|chapter)\b|These\b|That\b|Those\b|Such\b|It\b|They\b|Here\b|Hence\b|Thus\b|Therefore\b|From (?:the|this|these|that|above|preceding)\b|Using\b|Substituting\b|Combining\b|Inserting\b|Applying\b|According to\b|Equation\s*\(|Relation\s*\(|Formula\s*\(|During\b|At (?:superinertial|subinertial|long|short|small|large|low|high|leading|first|zero|steady|finite)\b|For (?:superinertial|subinertial|long|short|small|large|low|high|finite|weak|strong)\b|If we were now\b|Adding to\b|Because\b|Since\b|When\b|As\b|On the other hand\b|In (?:this|that|the same|contrast|addition|either|both)\b|where\b|with\b|which\b|and\b|on which\b)/i;
const EXPLICIT_EQ_REF_RE = /(?:Equation|Eq\.?|relation|formula|expression)\s*\(?\s*\d+\.\d+[a-z]?\s*\)?|\(\s*\d+\.\d+[a-z]?\s*\)/i;
const INTERNAL_HEADING_LINE_RE = /^(#{1,6})\s+((?:\d+\.\d+\.\d+|[A-Z]\.\d+\.\d+)\b[^\n]*)$/gm;

function internalHeadingTitleOfParagraph(text) {
  const value = String(text || "");
  INTERNAL_HEADING_LINE_RE.lastIndex = 0;
  const m = INTERNAL_HEADING_LINE_RE.exec(value);
  return m ? m[2].trim() : "";
}

function isHeadingParagraph(text) {
  return /^#{1,6}\s+/.test(String(text || "").trim());
}

/**
 * Pick a short narrative lead-in from the end of a paragraph. A whole short
 * prose paragraph is preferred; for a longer one only its final sentence is
 * used when it ends like a lead-in ("... yield", "... gives", "...:").
 */
function leadInContextFromParagraph(paragraph, maxChars = DEFAULT_CONTEXT_OVERLAP_CHARS) {
  const raw = String(paragraph?.text || "").trim();
  if (!raw || maxChars <= 0) return "";
  if (isHeadingParagraph(raw) || /^\s*\$\$/.test(raw) || raw.includes("$$") || DISPLAY_MATH_START_RE.test(raw)) return "";
  if (raw.length <= maxChars) return raw;
  const sentences = splitSentencesProtected(raw).map((s) => s.trim()).filter(Boolean);
  const last = sentences[sentences.length - 1] || "";
  if (last && last.length <= maxChars && LEAD_IN_END_RE.test(last)) return last;
  return "";
}

/**
 * Add small leading-context overlap to display-math-starting blocks.
 *
 * Only two adjacent blocks inside the same sub-subsection are eligible: the
 * current block's first paragraph must start with display math, and the
 * previous block's last paragraph must be a short narrative paragraph (or end
 * in a short lead-in sentence). The source paragraph is cloned into the
 * current block, so its text exists in both blocks. `coreText` preserves the
 * disjoint block text, and `overlap.leading` records provenance.
 */
function attachBoundaryContextOverlap(segments, {
  maxChars = DEFAULT_MAX_CHARS,
  overlapChars = DEFAULT_CONTEXT_OVERLAP_CHARS,
  groupRanges = null,
} = {}) {
  if (!overlapChars || overlapChars <= 0 || !Array.isArray(segments) || segments.length < 2) return segments;
  // Clone input blocks so callers can reuse fixtures and rerun with different caps.
  segments = segments.map((s) => ({ ...s, paragraphs: (s.paragraphs || []).map((p) => ({ ...p })) }));
  const groupOf = (order) => {
    if (!Array.isArray(groupRanges) || !groupRanges.length) return 0;
    const n = Number(order);
    const hit = groupRanges.find((g) => n >= g.from && n <= g.to);
    return hit ? hit.index : -1;
  };
  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const cur = segments[i];
    const first = cur.paragraphs?.[0];
    const last = prev.paragraphs?.[prev.paragraphs.length - 1];
    if (!first || !last) continue;
    if (!DISPLAY_MATH_START_RE.test(String(first.text || "").trim())) continue;
    if (isHeadingParagraph(first.text) || isHeadingParagraph(last.text)) continue;
    if (groupOf(last.order) !== groupOf(first.order)) continue;
    const ctxText = leadInContextFromParagraph(last, overlapChars);
    if (!ctxText) continue;
    if (Number(cur.chars || cur.text?.length || 0) + 2 + ctxText.length > maxChars) continue;

    cur.coreText = cur.text;
    cur.coreChars = cur.chars;
    cur.coreParagraphStart = cur.paragraphStart;
    cur.coreParagraphEnd = cur.paragraphEnd;
    cur.coreParagraphCount = cur.paragraphCount;
    const contextParagraph = {
      ...last,
      text: ctxText,
      contextOverlap: true,
      overlapRole: "leading",
      overlapFromBlock: prev.index || prev.id || null,
    };
    cur.paragraphs = [contextParagraph, ...cur.paragraphs];
    recalc(cur);
    cur.overlap = {
      leading: {
        fromBlock: prev.index || null,
        fromBlockId: prev.id || null,
        paragraphOrder: Number(last.order || 0) || null,
        chars: ctxText.length,
        maxChars: overlapChars,
        reason: "lead-in-context",
      },
    };
  }
  return segments;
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
  const rawOverlap = options.contextOverlapChars ?? options.context_overlap_chars;
  const contextOverlapChars = rawOverlap === 0 || rawOverlap === "0" || options.contextOverlap === false
    ? 0
    : Math.max(0, Number(rawOverlap ?? DEFAULT_CONTEXT_OVERLAP_CHARS) || 0);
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
  let groupRanges = null;

  if (headings.length) {
    // Sub-subsection-aware mode: default boundaries align with internal
    // headings (a block never straddles two sub-subsections). Only a
    // sub-subsection whose total is shorter than minBlockChars may be merged
    // into the previous block as the "too short" exception.
    strategy = "subsubsection-aware-medium-window";
    const groups = splitParagraphGroups(chunk.paragraphs);
    groupRanges = groups.map((g, gi) => ({
      index: gi,
      from: Number(g.paragraphs[0]?.order || 0),
      to: Number(g.paragraphs[g.paragraphs.length - 1]?.order || 0),
    }));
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

  let segments = blocks.map((b, index) => ({ ...b, index: index + 1, id: `B${index + 1}` }));
  if (contextOverlapChars > 0) {
    segments = attachBoundaryContextOverlap(segments, { maxChars, overlapChars: contextOverlapChars, groupRanges });
  }
  const overlapBlocks = segments.filter((s) => s.overlap?.leading?.chars > 0);
  const overlapChars = overlapBlocks.reduce((sum, s) => sum + Number(s.overlap.leading.chars || 0), 0);
  const stats = {
    segments: segments.length,
    minChars: Math.min(...segments.map((s) => s.chars)),
    maxChars: Math.max(...segments.map((s) => s.chars)),
    totalChars: segments.reduce((sum, s) => sum + s.chars, 0),
    overlapChars,
    overlapBlocks: overlapBlocks.length,
    internalHeadings: headings.length,
  };
  if (groupInfo.length) stats.subsections = groupInfo;
  return {
    method: strategy,
    config: {
      strategy, interval, overlap: 0, maxChars, minBlockChars,
      contextOverlap: contextOverlapChars > 0 ? "lead-in" : "off",
      contextOverlapChars,
      subsectionPolicy: headings.length ? "never-straddle-internal-headings; merge-subsection-only-if-shorter-than-minBlockChars" : "n/a (no internal headings)",
      boundaryRepair: "lookback-first-sentence-or-paragraph + leading-label/trailing-continuation + short-block-merge (within subsection) + leading-context-overlap (display-math-starting blocks repeat the previous short lead-in; coreText stays disjoint)",
    },
    segments,
    stats,
  };
}

module.exports = {
  buildInnerSegments, repairWindowBoundaries, splitSentencesProtected, mergeShortBlocks, splitParagraphGroups,
  attachBoundaryContextOverlap, leadInContextFromParagraph,
  LOOKBACK_START_RE, EXPLICIT_EQ_REF_RE, DEFAULT_MAX_CHARS, DEFAULT_MIN_BLOCK_CHARS, DEFAULT_INTERVAL,
  DEFAULT_CONTEXT_OVERLAP_CHARS,
};

"use strict";

/**
 * Paragraph-level answer segmentation.
 *
 * One substantive paragraph -> one QA.  Very short introduction/transition
 * paragraphs without a real proposition are skipped.  Short factual paragraphs
 * (e.g. "Included in the OSPAR list ...") are retained when they carry a
 * recognised topic and a predicate; this is deliberately not a pure length rule.
 *
 * List handling:
 *   - contiguous list lines stay in one paragraph (single newlines preserved);
 *   - a lead-in paragraph ending with ":" is merged with the following list or
 *     clause block so that "the following matters:" and its items become one QA;
 *   - original markers/numbers (1., 2., a), ...) are kept verbatim.
 */

const { isTransitionParagraph, hasPredicate } = require("./questions");

const LIST_LINE_RE = /^(?:[-*+•]\s+|\d+[.)]\s+|[a-zA-Z][.)]\s+|\([a-zA-Z0-9]+\)\s+)/;

function isListBlock(lines) {
  if (!lines.length) return false;
  if (lines.every((l) => LIST_LINE_RE.test(l) || /^\s{2,}\S/.test(l))) return true;
  const first = lines[0];
  return LIST_LINE_RE.test(first);
}

/** Split cleaned text into logical paragraphs (may contain newlines for list blocks). */
function splitParagraphs(text) {
  const raw = String(text || "").replace(/\r\n?/g, "\n");
  const blocks = [];
  let cur = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) {
      if (cur.length) {
        blocks.push(cur);
        cur = [];
      }
      continue;
    }
    cur.push(line.replace(/[ \t]+/g, " ").trim());
  }
  if (cur.length) blocks.push(cur);
  const paras = blocks.filter((b) => b.length);
  const out = [];
  for (let i = 0; i < paras.length; i++) {
    const lines = paras[i].slice();
    // Merge a lead-in ending with a colon into the next list/clause paragraph.
    while (i + 1 < paras.length) {
      const last = lines[lines.length - 1] || "";
      const next = paras[i + 1];
      const leadIn = /[:：]\s*$/.test(last);
      if (!leadIn) break;
      const nextIsList = isListBlock(next);
      const nextIsShortClause = next.length === 1 && /^[a-zA-Z0-9(]/.test(next[0]) && next[0].length <= 600;
      if (nextIsList || nextIsShortClause) {
        lines.push(...next);
        i++;
        continue;
      }
      break;
    }
    out.push(lines.join("\n"));
  }
  return out;
}

function shouldKeepParagraph(text, { kind = "section", category = "general", minChars = 0 } = {}) {
  const p = String(text || "").trim();
  if (!p) return false;
  if (isTransitionParagraph(p)) return false;
  if (p.length < 30) return false;
  if (p.length >= Number(minChars || 0)) return true;
  if (kind === "lead") return false;
  // Short section paragraph: keep only if it has a recognised topic and a predicate.
  return category !== "general" && hasPredicate(p);
}

module.exports = { splitParagraphs, shouldKeepParagraph, LIST_LINE_RE };

"use strict";

/**
 * Math preview support for the generated overview.
 *
 * The overview is a static Markdown file containing raw HTML table cells. Many
 * Markdown previewers do not process LaTeX inside raw HTML, so formulas are
 * rendered server-side to native MathML with the vendored KaTeX bundle.
 * MathML needs no KaTeX CSS/fonts or client-side JavaScript in the preview.
 */

const path = require("path");

let katex = null;
try {
  katex = require(path.join(__dirname, "..", "vendor", "katex", "katex.min.js"));
} catch {
  katex = null;
}

function renderMathToHtml(tex, displayMode = false) {
  if (!katex) return null;
  const source = String(tex == null ? "" : tex).trim();
  if (!source) return null;
  try {
    return katex.renderToString(source, {
      output: "mathml",
      displayMode: !!displayMode,
      throwOnError: true,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return null;
  }
}

/**
 * Heuristic used to distinguish LaTeX from currency amounts. The source
 * cleanup normally produces explicit $...$ math, while QA answers may contain
 * currency such as "$243 billion (2017 dollars)".
 */
function looksLikeMath(content) {
  const s = String(content == null ? "" : content).trim();
  if (!s || s.length > 800) return false;
  if (/[\r\n]/.test(s)) return false;
  if (/\b(?:million|billion|trillion|dollars?|USD|EUR|GBP|JPY|CNY|RMB|percent)\b/i.test(s)) return false;
  if (/[\u3400-\u9fff]/.test(s) && !/\\/.test(s)) return false;
  if (/\\[A-Za-z]+|\\[^A-Za-z\s]/.test(s)) return true;
  if (/[\^_{}=<>+\-*/|~≈≤≥±×÷√∞∑∫]/.test(s)) return true;
  if (!/\s/.test(s) && /[A-Za-z0-9]/.test(s)) return true;
  // Symbolic lists / function expressions such as "u(x,y,t), v(x,y,t)" or
  // "H, L" have words-like spaces but no prose words.  Treat them as math;
  // currency phrases are already excluded above and by the prose-word check.
  if (/[A-Za-z]/.test(s) && !/\b(?:the|and|or|of|in|on|at|to|for|with|from|by|is|are|was|were|be|been|as|per|than|that|this|these|those|its|it|each|unit|units|damage|cost|costs|loss|losses|approx(?:imately)?|about|around|over|under)\b/i.test(s)) return true;
  return false;
}

module.exports = { renderMathToHtml, looksLikeMath, katexAvailable: !!katex };

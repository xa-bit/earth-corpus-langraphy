"use strict";

const { marked } = require("marked");
const { renderMathToHtml, looksLikeMath } = require("../../core/overview/server/math");

const MATH_TOKEN_RE = /\u0002M(\d+)\u0002/g;

/**
 * Replace LaTeX math delimiters with MathML tokens before Marked runs. Supports
 * both dollar delimiters ($...$ / $$...$$) and the standard LaTeX forms
 * \(...\) / \[...\] that LLM-authored answers and thinking often use. The
 * vendored KaTeX bundle renders to native MathML, so Chrome needs no extension,
 * CDN or client-side script. Currency-looking $ amounts are left as text.
 */
function maskMathForRender(text) {
  const src = String(text == null ? "" : text);
  const store = [];
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    // Standard LaTeX inline/display delimiters: \( ... \) and \[ ... \].
    // Only an unescaped backslash starts a delimiter.
    if (ch === "\\" && (src[i + 1] === "(" || src[i + 1] === "[") && (i === 0 || src[i - 1] !== "\\")) {
      const display = src[i + 1] === "[";
      const close = display ? "\\]" : "\\)";
      const end = src.indexOf(close, i + 2);
      if (end >= 0) {
        const tex = src.slice(i + 2, end).trim();
        const html = tex ? renderMathToHtml(tex, display) : null;
        if (html) {
          store.push(html);
          out += `\u0002M${store.length - 1}\u0002`;
          i = end + 2;
          continue;
        }
      }
    }
    if (
      ch !== "$" ||
      (i > 0 && src[i - 1] === "\\") ||
      (i > 0 && /[A-Za-z0-9]/.test(src[i - 1]) && /[0-9]/.test(src[i + 1] || ""))
    ) {
      out += ch;
      i++;
      continue;
    }
    if (src[i + 1] === "$") {
      const end = src.indexOf("$$", i + 2);
      if (end >= 0) {
        const html = renderMathToHtml(src.slice(i + 2, end), true);
        if (html) {
          store.push(html);
          out += `\u0002M${store.length - 1}\u0002`;
          i = end + 2;
          continue;
        }
      }
      out += ch;
      i++;
      continue;
    }
    const end = src.indexOf("$", i + 1);
    if (end >= 0) {
      const tex = src.slice(i + 1, end);
      if (looksLikeMath(tex)) {
        const html = renderMathToHtml(tex, false);
        if (html) {
          store.push(html);
          out += `\u0002M${store.length - 1}\u0002`;
          i = end + 1;
          continue;
        }
      }
    }
    out += ch;
    i++;
  }
  return {
    text: out,
    store,
    restore: (escaped) => escaped.replace(MATH_TOKEN_RE, (m, idx) => (store[Number(idx)] != null ? store[Number(idx)] : m)),
  };
}

const PLAIN_MATH_SYMBOL_RE = /[\u2202\u2207\u2206\u0394\u2211\u222b\u220f\u221a\u221e\u2248\u2264\u2265\u00b1\u00d7\u00f7\u2192\u2190\u2194\u2208\u2209\u221d\u223c\u2261\u2260\u03b1\u03b2\u03b3\u03b4\u03b5\u03b6\u03b7\u03b8\u03b9\u03ba\u03bb\u03bc\u03bd\u03be\u03bf\u03c0\u03c1\u03c3\u03c4\u03c5\u03c6\u03c7\u03c8\u03c9\u0393\u0398\u039b\u039e\u03a0\u03a3\u03a6\u03a8\u03a9]/u;
const PLAIN_MATH_OPERATOR_RE = /^(?:[=+\-\u2212*/<>\u2264\u2265\u2248\u00b1\u00d7\u00f7\u2192\u2190\u2194]|<=|>=|!=|\+=|-=)$/;
const RAW_TEX_RE = /\\[A-Za-z]+|\\[^A-Za-z\s]/;

function splitMathTokenPunctuation(token) {
  let lead = "";
  let trail = "";
  let core = token;
  while (core && /["'\u201c\u2018]/.test(core[0])) {
    lead += core[0];
    core = core.slice(1);
  }
  while (core && /[,;:.!?"'\u201d\u2019]/.test(core[core.length - 1])) {
    trail = core[core.length - 1] + trail;
    core = core.slice(0, -1);
  }
  return { lead, trail, core };
}

function plainMathTokenKind(token) {
  const { core } = splitMathTokenPunctuation(token);
  if (!core) return null;
  if (PLAIN_MATH_OPERATOR_RE.test(core)) return "strong";
  if (PLAIN_MATH_SYMBOL_RE.test(core)) return "strong";
  if (RAW_TEX_RE.test(core)) return "strong";
  // Short raw TeX-style subscripts/superscripts such as q_x, c_{2}, u^2.
  if (/^[A-Za-z\u0370-\u03ff][A-Za-z0-9]?(?:[_^](?:\{[^{}\n]{1,30}\}|[A-Za-z0-9+\-\u2212]))+$/.test(core)) return "strong";
  // Weaker math-looking pieces may join a group only when a strong signal exists.
  if (/^[A-Za-z]$/.test(core)) return "weak";
  if (/^[0-9]+(?:\.[0-9]+)?$/.test(core)) return "weak";
  if (/^[\u2212+\-][A-Za-z0-9]/.test(core)) return "weak";
  if (/^[A-Za-z0-9]{1,4}(?:\/[A-Za-z0-9]{1,4})+$/.test(core)) return "weak";
  if (/^[A-Za-z][A-Za-z0-9]?\([^)]*\)$/.test(core)) return "weak";
  if (/^\([^)]*\)$/.test(core)) return "weak";
  return null;
}

/**
 * Compile undelimited plain math in prose (e.g. an LLM emitting
 * "∂c/∂t = −∂q_x/∂x" without dollar delimiters). Only contiguous token groups
 * containing a strong math signal are converted; ordinary prose, currency,
 * HTML tags, code spans and fenced blocks are left untouched.
 */
function maskPlainMathInLine(line, store) {
  const tokens = [];
  const re = /\S+/g;
  let match;
  while ((match = re.exec(line))) {
    const info = splitMathTokenPunctuation(match[0]);
    tokens.push({
      raw: match[0],
      start: match.index,
      end: match.index + match[0].length,
      ...info,
      kind: plainMathTokenKind(match[0]),
    });
  }
  let out = "";
  let cursor = 0;
  let i = 0;
  while (i < tokens.length) {
    if (!tokens[i].kind) {
      i++;
      continue;
    }
    let j = i;
    let hasStrong = false;
    while (j < tokens.length && tokens[j].kind) {
      hasStrong = hasStrong || tokens[j].kind === "strong";
      const trail = tokens[j].trail;
      j++;
      if (/[,;:!?]/.test(trail) || trail.includes(".")) break;
    }
    if (!hasStrong || j <= i) {
      i++;
      continue;
    }
    const first = tokens[i];
    const last = tokens[j - 1];
    if (PLAIN_MATH_OPERATOR_RE.test(first.core) || PLAIN_MATH_OPERATOR_RE.test(last.core)) {
      // A dangling binary operator is not a complete expression (e.g. a prose "word = ...").
      i++;
      continue;
    }
    const start = first.start + first.lead.length;
    const end = last.end - last.trail.length;
    const tex = line.slice(start, end).trim();
    const html = tex ? renderMathToHtml(tex, false) : null;
    if (!html) {
      i++;
      continue;
    }
    const token = `\u0002M${store.length}\u0002`;
    store.push(html);
    out += line.slice(cursor, start) + token;
    cursor = end;
    i = j;
  }
  return out + line.slice(cursor);
}

function maskPlainMathInText(text, store) {
  const lines = String(text == null ? "" : text).split("\n");
  let inFence = false;
  const rendered = lines.map((line) => {
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    // Never interpret math inside inline code or HTML/XML tags.
    const parts = line.split(/(`[^`\n]*`|<[^>]*>)/g);
    return parts
      .map((part, index) => {
        if (index % 2 === 1) return part;
        return maskPlainMathInLine(part, store);
      })
      .join("");
  });
  return rendered.join("\n");
}

function renderOverviewHtml(markdown) {
  try {
    return marked.parse(String(markdown || ""), {
      gfm: true,
      breaks: false,
      async: false,
    });
  } catch {
    return `<pre>${String(markdown || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</pre>`;
  }
}

function renderMarkdownWithMath(markdown) {
  try {
    const math = maskMathForRender(markdown);
    const withPlainMath = maskPlainMathInText(math.text, math.store);
    const html = marked.parse(withPlainMath, { gfm: true, breaks: false, async: false });
    return math.restore(html);
  } catch {
    return renderOverviewHtml(markdown);
  }
}

module.exports = { renderOverviewHtml, renderMarkdownWithMath };

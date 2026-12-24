"use strict";

const { marked } = require("marked");
const { renderMathToHtml, looksLikeMath } = require("../../core/overview/server/math");

const MATH_TOKEN_RE = /\u0002M(\d+)\u0002/g;

/**
 * Replace $...$ / $$...$$ with MathML tokens before Marked runs. The vendored
 * KaTeX bundle renders to native MathML, so Chrome needs no extension, CDN or
 * client-side script. Currency-looking $ amounts are left as text.
 */
function maskMathForRender(text) {
  const src = String(text == null ? "" : text);
  const store = [];
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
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
    restore: (escaped) => escaped.replace(MATH_TOKEN_RE, (m, idx) => (store[Number(idx)] != null ? store[Number(idx)] : m)),
  };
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
    const html = marked.parse(math.text, { gfm: true, breaks: false, async: false });
    return math.restore(html);
  } catch {
    return renderOverviewHtml(markdown);
  }
}

module.exports = { renderOverviewHtml, renderMarkdownWithMath };

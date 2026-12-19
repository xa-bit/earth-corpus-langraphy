"use strict";

const { marked } = require("marked");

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

module.exports = { renderOverviewHtml };

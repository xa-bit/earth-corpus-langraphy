"use strict";

/**
 * Standalone Markdown cleaning service.
 *
 * Mirrors the former md-clean-factual single-file CLI while exposing a direct
 * Node API so the workflow no longer needs a child process or an external
 * project directory.
 */

const fs = require("fs");
const path = require("path");
const clean = require("./server/clean");
const preview = require("./server/preview");
const { renderChangeReport, changesToJson } = require("./server/changes");

function cleanFile({ inputPath, outDir, mode = "conservative", options = {}, log = () => {} }) {
  const input = path.resolve(String(inputPath || ""));
  if (!input || !fs.existsSync(input)) throw new Error(`Input Markdown not found: ${inputPath}`);
  const stem = path
    .basename(input)
    .replace(/\.(?:md|markdown)$/i, "")
    .replace(/[\\/:*?"<>|]/g, "_");
  const outRoot = path.resolve(String(outDir || path.dirname(input)));
  const dir = path.join(outRoot, `${stem}-cleaned`);
  fs.mkdirSync(dir, { recursive: true });
  const md = fs.readFileSync(input, "utf8");
  const started = Date.now();
  const result = clean.cleanMarkdown(md, { ...(options || {}), mode });
  const processedPath = path.join(dir, `${stem}-processed.md`);
  fs.writeFileSync(processedPath, result.text, "utf8");
  let changesPath = null;
  let changesJsonPath = null;
  if (mode !== "legacy" && result.changes && result.validation) {
    changesPath = path.join(dir, `${stem}-changes.md`);
    changesJsonPath = path.join(dir, `${stem}-changes.json`);
    fs.writeFileSync(
      changesPath,
      renderChangeReport({
        sourcePath: input,
        title: result.title,
        stats: result.blockStats || {},
        validation: result.validation,
        changes: result.changes,
      }),
      "utf8"
    );
    fs.writeFileSync(
      changesJsonPath,
      JSON.stringify(
        changesToJson({
          sourcePath: input,
          title: result.title,
          stats: result.blockStats || {},
          validation: result.validation,
          changes: result.changes,
        }),
        null,
        2
      ) + "\n",
      "utf8"
    );
  }
  const previewPath = path.join(dir, `${stem}-preview.html`);
  const html = preview.renderPreviewHtml({
    annotated: result.text,
    title: result.title,
    stats: result.stats,
    sourcePath: input,
    previewPath,
    mode,
  });
  fs.writeFileSync(previewPath, html, "utf8");
  log(`mode: ${mode}`);
  log(`input:  ${md.length.toLocaleString()} chars / ${md.split("\n").length.toLocaleString()} lines`);
  log(`output: ${result.text.length.toLocaleString()} chars -> ${processedPath}`);
  if (result.validation) log(`validation: ${result.validation.ok ? "PASSED (no content lost)" : "FAILED"}`);
  log(`done in ${Date.now() - started} ms`);
  return {
    inputPath: input,
    dir,
    processedPath,
    changesPath,
    changesJsonPath,
    previewPath,
    result,
    validation: result.validation || null,
  };
}

module.exports = { cleanFile };

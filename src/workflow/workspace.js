"use strict";

const path = require("path");

// Canonical local workspace layout. Per-book artifacts live next to the
// original Markdown; shared run metadata, cross-book records and overall
// statistics live under the same top-level project folder.
const DATA_DIR_NAME = "earth corpus graphy";

function bookOutputDir(bookDir) {
  return path.join(path.resolve(bookDir), DATA_DIR_NAME);
}

function workspaceRoot(outputRoot) {
  return path.join(path.resolve(outputRoot), DATA_DIR_NAME);
}

function runsDir(outputRoot) {
  return path.join(workspaceRoot(outputRoot), "runs");
}

function runDir(outputRoot, runId) {
  return path.join(runsDir(outputRoot), String(runId));
}

function crossBookOutputDir(outputRoot) {
  return path.join(workspaceRoot(outputRoot), "cross-book");
}

function overallStatisticsPath(outputRoot, extension) {
  return path.join(workspaceRoot(outputRoot), `overall-statistics.${extension}`);
}

module.exports = {
  DATA_DIR_NAME,
  bookOutputDir,
  workspaceRoot,
  runsDir,
  runDir,
  crossBookOutputDir,
  overallStatisticsPath,
};

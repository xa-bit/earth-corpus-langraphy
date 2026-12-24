#!/usr/bin/env node
"use strict";

/**
 * Copy the local graphy project's published, self-contained graph into this
 * Web app. The copy is a static import; runtime never reads the graph project.
 * Run again after rebuilding graph/ to refresh the local snapshot.
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SOURCE = path.resolve(process.argv[2] || path.join(ROOT, "..", "graph"));
const TARGET = path.join(ROOT, "src", "web", "public", "graphy");

function requireFile(file) {
  if (!fs.existsSync(file)) throw new Error(`Graphy source file not found: ${file}`);
}

function gitCommit(cwd) {
  try {
    return execFileSync("git", ["-C", cwd, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

const html = path.join(SOURCE, "output", "workflow.html");
const png = path.join(SOURCE, "output", "workflow.png");
const readme = path.join(SOURCE, "README.md");
requireFile(html);
requireFile(png);
requireFile(readme);

fs.mkdirSync(path.join(TARGET, "output"), { recursive: true });
fs.copyFileSync(html, path.join(TARGET, "output", "workflow.html"));
fs.copyFileSync(png, path.join(TARGET, "output", "workflow.png"));
fs.copyFileSync(readme, path.join(TARGET, "README.md"));
for (const file of ["output/workflow.html", "output/workflow.png", "README.md"]) {
  fs.chmodSync(path.join(TARGET, file), 0o644);
}
fs.writeFileSync(
  path.join(TARGET, "imported.json"),
  JSON.stringify(
    {
      source: "local graphy project (static import)",
      sourceCommit: gitCommit(SOURCE),
      importedAt: new Date().toISOString(),
      files: ["output/workflow.html", "output/workflow.png", "README.md"],
      runtimeDependency: false,
    },
    null,
    2
  ) + "\n",
  "utf8"
);
console.log("Imported graphy static snapshot into src/web/public/graphy");
console.log("Runtime reads the copied asset only; no sibling project is called.");

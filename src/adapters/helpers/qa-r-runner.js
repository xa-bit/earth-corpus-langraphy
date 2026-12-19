"use strict";

/**
 * Child-process bridge for qa-r. qa-r has no CLI; this helper requires its
 * existing modules and calls the exported processFile() with the run-specific
 * settings and entry paths.
 *
 * Usage (always invoked by src/adapters/qa-thinking.adapter.js):
 *   node qa-r-runner.js <payload.json>
 */

const fs = require("fs");
const path = require("path");

async function main() {
  const payloadPath = process.argv[2];
  if (!payloadPath) throw new Error("Missing payload JSON path");
  const payload = JSON.parse(fs.readFileSync(path.resolve(payloadPath), "utf8"));
  const projectPath = path.resolve(payload.projectPath);
  const pipeline = require(path.join(projectPath, "server", "pipeline.js"));
  const stateModule = require(path.join(projectPath, "server", "state.js"));

  if (typeof pipeline.processFile !== "function") {
    throw new Error(`qa-r at ${projectPath} does not export processFile()`);
  }
  const settings = stateModule.sanitizeSettings(stateModule.loadState().settings);
  if (payload.force === true) settings.force = true;
  if (Number(payload.questionLimit) > 0) settings.questionLimit = Number(payload.questionLimit);

  const entry = {
    stem: payload.stem,
    qaPath: path.resolve(payload.qaPath),
    outDir: path.resolve(payload.outDir),
    questionLimit: Number(payload.questionLimit) > 0 ? Number(payload.questionLimit) : 0,
  };
  if (payload.qPath) entry.qFile = path.resolve(payload.qPath);

  const result = await pipeline.processFile({
    entry,
    settings,
    log: (line) => console.log(line),
    stop: { stopped: false },
  });
  console.log(
    JSON.stringify({
      ok: true,
      tool: "qa-r",
      stem: result.stem,
      outFile: result.outFile,
      stats: result.stats,
    })
  );
}

main().catch((error) => {
  console.error(`[qa-r-runner] ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});

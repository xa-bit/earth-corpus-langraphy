#!/usr/bin/env node
"use strict";

const args = process.argv.slice(2);
const webFlags = new Set(["--web", "--port", "--host", "--token"]);
const cliFlags = new Set([
  "--help",
  "-h",
  "--version",
  "--list-models",
  "--config",
  "--mode",
  "--input",
  "--output-root",
  "--run-id",
  "--from-step",
  "--to-step",
  "--stage",
  "--node",
  "--task-id",
  "--model",
  "--taxonomy",
  "--prompts-dir",
  "--chunk-size",
  "--max-chunk-size",
  "--min-chunk-size",
  "--knowledge-point-interval",
  "--concurrency",
  "--temperature",
  "--override",
  "--create-missing-book-dirs",
  "--force",
  "--json",
  "--cli",
]);

const hasCli = args.some((a) => cliFlags.has(a.split("=")[0]));
const hasWeb = args.some((a) => webFlags.has(a.split("=")[0]));
const useWeb = !hasCli && (hasWeb || args.length === 0);

if (useWeb) {
  const webArgs = args.filter((a) => a !== "--web");
  process.argv = [process.argv[0], process.argv[1], ...webArgs];
  require("./web/server/index.js")
    .startWebServer()
    .catch((error) => {
      process.stderr.write(`Web server failed to start: ${error.message}\n`);
      process.exitCode = 1;
    });
} else {
  const cliArgs = args.filter((a) => a !== "--cli");
  process.argv = [process.argv[0], process.argv[1], ...cliArgs];
  require("./cli.js")
    .main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write(`Fatal error: ${error.stack || error.message}\n`);
      process.exitCode = 1;
    });
}

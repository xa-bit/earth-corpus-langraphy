"use strict";

const VALUE_FLAGS = {
  "--mode": "mode",
  "--input": "input",
  "--stage": "stage",
  "--from": "from",
  "--to": "to",
  "--node": "node",
  "--run-id": "runId",
  "--runs-dir": "runsDir",
  "--output-dir": "outputDir",
  "--config": "config",
  "--workspace-root": "workspaceRoot",
};

const BOOLEAN_FLAGS = {
  "--force": "force",
  "--json": "json",
  "--help": "help",
  "-h": "help",
  "--version": "version",
  "--list": "list",
  "--graph": "graph",
};

function parseKeyValue(value, label) {
  const text = String(value || "");
  const at = text.indexOf("=");
  if (at <= 0) throw new Error(`${label} expects <key>=<path>, got: ${value}`);
  return [text.slice(0, at).trim(), text.slice(at + 1).trim()];
}

function parseArgv(argv) {
  const options = {
    inputArtifacts: {},
    projectPaths: {},
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("-")) {
      throw new Error(`Unexpected positional argument: ${token}. Use named flags; see --help.`);
    }
    const eq = token.indexOf("=");
    const flag = eq >= 0 ? token.slice(0, eq) : token;
    const inlineValue = eq >= 0 ? token.slice(eq + 1) : undefined;

    if (BOOLEAN_FLAGS[flag]) {
      if (inlineValue !== undefined) {
        throw new Error(`Flag ${flag} does not take a value.`);
      }
      options[BOOLEAN_FLAGS[flag]] = true;
      continue;
    }
    if (flag === "--input-artifact" || flag === "--project") {
      const value = inlineValue !== undefined ? inlineValue : argv[++i];
      if (value === undefined) throw new Error(`Flag ${flag} requires a value.`);
      const [key, target] = parseKeyValue(value, flag);
      if (flag === "--input-artifact") options.inputArtifacts[key] = target;
      else options.projectPaths[key] = target;
      continue;
    }
    if (VALUE_FLAGS[flag]) {
      const value = inlineValue !== undefined ? inlineValue : argv[++i];
      if (value === undefined) throw new Error(`Flag ${flag} requires a value.`);
      options[VALUE_FLAGS[flag]] = value;
      continue;
    }
    throw new Error(`Unknown option: ${token}. See --help.`);
  }
  return options;
}

module.exports = { parseArgv };

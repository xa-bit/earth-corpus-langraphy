"use strict";

const fs = require("fs");
const path = require("path");
const {
  AdapterError,
  requireInput,
  requireFile,
  projectFor,
  ensureScript,
  runProjectScript,
  commandsOf,
  makeResult,
  findSingleArtifact,
  sanitizeFileStem,
} = require("./base.adapter");
const { listFilesRecursive } = require("../utils/files");

/**
 * md-clean-factual confirmed CLI:
 *   node scripts/run-file.js <input.md> --out <dir> [--mode conservative|legacy]
 * Output: <dir>/<stem>-cleaned/<stem>-processed.md
 */
function createMdCleanAdapter(context) {
  return {
    id: "md-clean",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const input = requireInput(inputs, "inputMarkdown");
      const project = projectFor(context, "mdClean");
      const script = ensureScript(project, project.script);
      const stageOptions = context.stageOptions?.["md-clean"] || {};
      const args = [input, "--out", stageDir];
      if (stageOptions.mode) args.push("--mode", String(stageOptions.mode));

      const result = await runProjectScript(context, project, script, args);
      const stem = sanitizeFileStem(path.basename(input).replace(/\.(md|markdown)$/i, ""));
      const cleanedDir = path.join(stageDir, `${stem}-cleaned`);
      let cleaned = path.join(cleanedDir, `${stem}-processed.md`);
      if (!fs.existsSync(cleaned)) {
        const discovered = findSingleArtifact(stageDir, "cleanedMarkdown", "cleaned Markdown");
        if (!discovered) {
          throw new AdapterError(
            `md-clean did not produce a -processed.md file under ${stageDir}.`,
            { code: "MISSING_OUTPUT", details: { stageDir } }
          );
        }
        cleaned = discovered;
      }
      requireFile(cleaned, "cleaned Markdown");

      // run-file.js exits 0 even when the fidelity validation reports FAILED;
      // inspect the machine-readable change record instead of trusting the exit code.
      const changesJson = path.join(path.dirname(cleaned), `${stem}-changes.json`);
      let validation = null;
      if (fs.existsSync(changesJson)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(changesJson, "utf8"));
          validation = parsed.validation || null;
        } catch (error) {
          throw new AdapterError(`Cannot parse md-clean change record ${changesJson}: ${error.message}`, {
            code: "INVALID_OUTPUT",
            details: { file: changesJson },
          });
        }
      }
      if (validation && validation.ok === false) {
        throw new AdapterError(
          `md-clean fidelity validation failed. See ${changesJson}.`,
          {
            code: "OUTPUT_VALIDATION_FAILED",
            details: { changesJson, validation },
          }
        );
      }

      const outputs = listFilesRecursive(cleanedDir);
      const notes = [];
      if (stageOptions.mode) notes.push(`md-clean mode=${stageOptions.mode}`);
      if (validation && validation.ok === true) notes.push("md-clean fidelity validation PASSED");

      return makeResult({
        adapter: "md-clean",
        artifacts: { cleanedMarkdown: path.resolve(cleaned) },
        outputs,
        commands: commandsOf([result]),
        notes,
        stats: {
          validationOk: validation ? validation.ok : null,
          outputFiles: outputs.length,
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createMdCleanAdapter };

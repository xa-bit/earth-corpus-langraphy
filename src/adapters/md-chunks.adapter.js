"use strict";

const fs = require("fs");
const path = require("path");
const {
  AdapterError,
  requireInput,
  requireNonEmptyJsonl,
  projectFor,
  ensureScript,
  runProjectScript,
  commandsOf,
  makeResult,
  findSingleArtifact,
} = require("./base.adapter");
const { countNonEmptyLines } = require("../utils/files");

/**
 * md-chunks-factual confirmed CLIs:
 *   node scripts/run-files.js <input.md> --out <dir> [--force] [--limit N]
 *   node scripts/run-knowledge.js <stem>-chunks.jsonl --out <dir> [--force]
 *
 * Chunking and knowledge extraction are run as separate commands so a
 * knowledge failure cannot be hidden behind a zero exit code from run-files.js.
 */
function createMdChunksAdapter(context) {
  return {
    id: "md-chunks",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const cleanedMarkdown = requireInput(inputs, "cleanedMarkdown");
      const project = projectFor(context, "mdChunks");
      const chunkScript = ensureScript(project, project.script);
      const stageOptions = context.stageOptions?.["md-chunks"] || {};
      const extractKnowledge = stageOptions.extractKnowledge !== false;

      const chunkArgs = [cleanedMarkdown, "--out", stageDir];
      if (context.force) chunkArgs.push("--force");
      if (Number(stageOptions.chunkLimit) > 0) {
        chunkArgs.push("--limit", String(Number(stageOptions.chunkLimit)));
      }
      const chunkResult = await runProjectScript(context, project, chunkScript, chunkArgs);

      const stem = path
        .basename(cleanedMarkdown)
        .replace(/\.(md|markdown)$/i, "")
        .replace(/-processed$/i, "");
      const chunkOutDir = path.join(stageDir, "md-chunks-factual");
      let chunksPath = path.join(chunkOutDir, `${stem}-chunks.jsonl`);
      if (!fs.existsSync(chunksPath)) {
        const discovered = findSingleArtifact(stageDir, "chunks", "chunks JSONL");
        if (!discovered) {
          throw new AdapterError(`md-chunks did not produce a -chunks.jsonl under ${stageDir}.`, {
            code: "MISSING_OUTPUT",
            details: { stageDir },
          });
        }
        chunksPath = discovered;
      }
      const chunks = requireNonEmptyJsonl(chunksPath, "chunks JSONL");

      const artifacts = { chunks: chunks.file };
      const outputs = [chunks.file];
      const commands = [chunkResult];
      const notes = [];
      let knowledge = null;

      if (extractKnowledge) {
        const knowledgeScript = ensureScript(project, project.knowledgeScript);
        const knowledgeOutDir = path.dirname(chunks.file);
        const knowledgeArgs = [chunks.file, "--out", knowledgeOutDir];
        if (context.force) knowledgeArgs.push("--force");
        if (Number(stageOptions.knowledgePointLength) > 0) {
          knowledgeArgs.push(
            "--knowledge-point-length",
            String(Number(stageOptions.knowledgePointLength))
          );
        }
        const knowledgeResult = await runProjectScript(
          context,
          project,
          knowledgeScript,
          knowledgeArgs
        );
        commands.push(knowledgeResult);
        let knowledgePath = path.join(knowledgeOutDir, `${stem}-knowledge.jsonl`);
        if (!fs.existsSync(knowledgePath)) {
          const discovered = findSingleArtifact(
            knowledgeOutDir,
            "knowledge",
            "knowledge JSONL"
          );
          if (!discovered) {
            throw new AdapterError(
              `md-chunks knowledge extraction did not produce a -knowledge.jsonl under ${knowledgeOutDir}.`,
              { code: "MISSING_OUTPUT", details: { knowledgeOutDir } }
            );
          }
          knowledgePath = discovered;
        }
        knowledge = requireNonEmptyJsonl(knowledgePath, "knowledge JSONL");
        artifacts.knowledge = knowledge.file;
        outputs.push(knowledge.file);
      } else {
        notes.push(
          "knowledge extraction was disabled by stageOptions.md-chunks.extractKnowledge=false; " +
            "downstream stages that require knowledge will fail preflight until it is supplied"
        );
      }

      return makeResult({
        adapter: "md-chunks",
        artifacts,
        outputs,
        commands: commandsOf(commands),
        notes,
        stats: {
          chunkRows: chunks.rows,
          knowledgeRows: knowledge ? knowledge.rows : 0,
          knowledgeExtraction: extractKnowledge ? "enabled" : "skipped",
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createMdChunksAdapter };

"use strict";

const fs = require("fs");
const path = require("path");
const {
  requireInput,
  requireJsonlFile,
  projectFor,
  ensureScript,
  runProjectScript,
  commandsOf,
  makeResult,
} = require("./base.adapter");
const { countNonEmptyLines } = require("../utils/files");

/**
 * chunks-knowledge-groups confirmed CLI used by the current downstream contract:
 *   node scripts/run-knowledge-groups.js --mode within-document \
 *     --input <stem>-knowledge.jsonl --out <dir> [--run-name <name>] [--force]
 *
 * Outputs: groups.jsonl, relations.jsonl, manifest.json, review.md, audit.md, ...
 *
 * The project's newer main flow (run-chunk-pairing.js + run-cross-chunk.js ->
 * qualified-knowledge.jsonl) is intentionally not wired here: chunks-q-factual
 * has no confirmed consumer for that new artifact yet.
 */
function createKnowledgeGroupAdapter(context) {
  return {
    id: "knowledge-group",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const knowledge = requireInput(inputs, "knowledge");
      const project = projectFor(context, "knowledgeGroup");
      const script = ensureScript(project, project.script);
      const stageOptions = context.stageOptions?.["knowledge-group"] || {};
      const defaultRunName = path
        .basename(knowledge)
        .replace(/-knowledge\.jsonl$/i, "")
        .replace(/-processed$/i, "");
      const runName = String(stageOptions.runName || defaultRunName || "knowledge-group");

      const args = [
        "--mode",
        "within-document",
        "--input",
        knowledge,
        "--out",
        stageDir,
        "--run-name",
        runName,
      ];
      if (context.force) args.push("--force");
      const result = await runProjectScript(context, project, script, args);

      const groupsPath = requireJsonlFile(path.join(stageDir, "groups.jsonl"), "groups.jsonl");
      const relationsPath = path.join(stageDir, "relations.jsonl");
      const relativeArtifacts = {};
      if (fs.existsSync(relationsPath)) relativeArtifacts.relations = relationsPath;
      const artifacts = {
        knowledgeGroups: groupsPath,
        ...(relativeArtifacts.relations ? { relations: relativeArtifacts.relations } : {}),
      };

      const outputs = [
        groupsPath,
        ...(relativeArtifacts.relations ? [relativeArtifacts.relations] : []),
      ];
      for (const name of ["manifest.json", "statistics.json", "review.md", "audit.md"]) {
        const file = path.join(stageDir, name);
        if (fs.existsSync(file)) outputs.push(file);
      }

      return makeResult({
        adapter: "knowledge-group",
        artifacts,
        outputs,
        relatedArtifacts: {
          manifest: path.join(stageDir, "manifest.json"),
          statistics: path.join(stageDir, "statistics.json"),
          review: path.join(stageDir, "review.md"),
          audit: path.join(stageDir, "audit.md"),
        },
        commands: commandsOf([result]),
        notes: [
          "knowledge-group adapter uses the groups.jsonl compatibility flow consumed by chunks-q-factual; " +
            "the newer cross-chunk-synthesis main flow is not wired yet",
        ],
        stats: {
          groupRows: countNonEmptyLines(groupsPath),
          relationRows: relativeArtifacts.relations ? countNonEmptyLines(relativeArtifacts.relations) : 0,
          runName,
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createKnowledgeGroupAdapter };

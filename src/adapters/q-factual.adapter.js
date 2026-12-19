"use strict";

const fs = require("fs");
const path = require("path");
const {
  requireInput,
  optionalInput,
  requireNonEmptyJsonl,
  projectFor,
  ensureScript,
  runProjectScript,
  commandsOf,
  makeResult,
} = require("./base.adapter");

/**
 * chunks-q-factual confirmed CLI (single-document Mode A):
 *   node scripts/run-questions.js --mode single \
 *     --chunks <stem>-chunks.jsonl --knowledge <stem>-knowledge.jsonl \
 *     [--groups groups.jsonl] [--relations relations.jsonl] \
 *     --out <dir> --run <runName> [--force]
 *
 * Output contract used here: <out>/<run>-q.jsonl.
 */
function createQFactualAdapter(context) {
  return {
    id: "qa-generation",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const chunks = requireInput(inputs, "chunks");
      const knowledge = requireInput(inputs, "knowledge");
      const groups = optionalInput(inputs, "knowledgeGroups");
      const relations = optionalInput(inputs, "relations");
      const project = projectFor(context, "qFactual");
      const script = ensureScript(project, project.script);

      const stem = path
        .basename(chunks)
        .replace(/-chunks\.jsonl$/i, "")
        .replace(/-processed$/i, "")
        .replace(/\s+/g, "-");
      const runName = String(stem || "qa-run");
      const args = [
        "--mode",
        "single",
        "--chunks",
        chunks,
        "--knowledge",
        knowledge,
        "--out",
        stageDir,
        "--run",
        runName,
      ];
      if (groups) args.push("--groups", groups);
      if (relations) args.push("--relations", relations);
      if (context.force) args.push("--force");

      const result = await runProjectScript(context, project, script, args);
      const questionsPath = requireNonEmptyJsonl(
        path.join(stageDir, `${runName}-q.jsonl`),
        "questions JSONL"
      );

      const relatedArtifacts = {};
      for (const [key, name] of Object.entries({
        questionsAll: `${runName}-q-all.jsonl`,
        questionsPlan: `${runName}-q-plan.jsonl`,
        questionsStats: `${runName}-q-stats.json`,
        questionsReview: `${runName}-q-review.md`,
        questionsMeta: `${runName}-q-meta.json`,
        questionsAudit: `${runName}-q-audit.md`,
      })) {
        const file = path.join(stageDir, name);
        if (fs.existsSync(file)) relatedArtifacts[key] = file;
      }

      return makeResult({
        adapter: "qa-generation",
        artifacts: { questions: questionsPath.file },
        outputs: [questionsPath.file, ...Object.values(relatedArtifacts)],
        relatedArtifacts,
        commands: commandsOf([result]),
        notes: [
          "questions artifact is the kept <run>-q.jsonl file; q-factual's manual-review state is preserved and not altered",
          groups
            ? `knowledge groups consumed: ${groups}`
            : "no knowledge groups supplied; only Individual questions were generated",
          "cross-document Mode B is not wired in this first version",
        ],
        stats: {
          questionRows: questionsPath.rows,
          runName,
          groupsUsed: !!groups,
          relationsUsed: !!relations,
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createQFactualAdapter };

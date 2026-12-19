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
} = require("./base.adapter");

/**
 * q-a-factual confirmed CLI:
 *   node scripts/run-files.js <stem>-q.jsonl --out <dir> [--force]
 *
 * Scanner output layout: <out>/<stem>-qa/<stem>-qa.jsonl.
 */
function createQaAdapter(context) {
  return {
    id: "answer-generation",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const questions = requireInput(inputs, "questions");
      const base = path.basename(questions);
      if (!/-q\.jsonl$/i.test(base)) {
        throw new AdapterError(
          `q-a-factual expects a <stem>-q.jsonl question file, got: ${questions}`,
          { code: "INVALID_INPUT", details: { questions } }
        );
      }
      const stem = base.replace(/-q\.jsonl$/i, "");
      const project = projectFor(context, "qa");
      const script = ensureScript(project, project.script);
      const args = [questions, "--out", stageDir];
      if (context.force) args.push("--force");

      const result = await runProjectScript(context, project, script, args);
      const qaDir = path.join(stageDir, `${stem}-qa`);
      const answersPath = requireNonEmptyJsonl(
        path.join(qaDir, `${stem}-qa.jsonl`),
        "answers JSONL"
      );

      const relatedArtifacts = {};
      for (const [key, name] of Object.entries({
        answersMeta: `${stem}-qa-meta.json`,
        answersReport: `${stem}-qa-report.md`,
        answersList: `${stem}-qa-list.md`,
        answersCompare: `${stem}-qa-compare.jsonl`,
        answersCorrection: `${stem}-qa-self-check-correction.md`,
      })) {
        const file = path.join(qaDir, name);
        if (fs.existsSync(file)) relatedArtifacts[key] = file;
      }

      return makeResult({
        adapter: "answer-generation",
        artifacts: { answers: answersPath.file },
        outputs: [answersPath.file, ...Object.values(relatedArtifacts)],
        relatedArtifacts,
        commands: commandsOf([result]),
        notes: [
          "answer stage output follows q-a-factual's <stem>-qa/<stem>-qa.jsonl layout",
        ],
        stats: {
          answerRows: answersPath.rows,
          stem,
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createQaAdapter };

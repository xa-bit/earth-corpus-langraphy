"use strict";

const fs = require("fs");
const path = require("path");
const {
  AdapterError,
  requireInput,
  optionalInput,
  requireNonEmptyJsonl,
  projectFor,
  helperScript,
  runProjectScript,
  commandsOf,
  makeResult,
} = require("./base.adapter");
const { readJsonl, writeJson, writeText } = require("../utils/files");

const QUESTION_PASSTHROUGH = [
  "generationType",
  "scope",
  "groupId",
  "groupTitle",
  "groupSize",
  "knowledgeTargets",
  "documentIds",
  "documentsIds",
  "sourceContexts",
  "chunkRefs",
  "evidence",
  "evidenceQuotes",
  "aspect",
  "mathTargetId",
  "planId",
];

const ANSWER_PASSTHROUGH = [
  "references",
  "qCheck",
  "eval",
  "answer_pipeline",
  "selfCheck",
  "finishReason",
  "tokens",
];

function fillMissing(target, source, keys) {
  let added = 0;
  if (!source) return added;
  for (const key of keys) {
    if (!(key in source)) continue;
    if (target[key] === undefined || target[key] === null) {
      target[key] = source[key];
      added++;
    }
  }
  return added;
}

function hasThinkTag(value) {
  const text = String(value || "");
  return /<think>[\s\S]*<\/think>/.test(text);
}

/**
 * The workspace has no qa-thinking project; qa-r is the existing thinking
 * generator. qa-r exposes processFile() but no CLI, so a child-process helper
 * (src/adapters/helpers/qa-r-runner.js) invokes that Node API.
 *
 * qa-r's own output <stem>-qa-r.jsonl is preserved. The adapter then optionally
 * writes <stem>-final-qa.jsonl which adds upstream provenance fields that qa-r
 * intentionally projects away (source contexts, knowledge targets, references,
 * answer pipeline, ...). qa-r's existing fields and its <think> rules are not
 * modified.
 */
function createQaThinkingAdapter(context) {
  return {
    id: "qa-thinking",
    async run({ inputs, stageDir }) {
      const startedAt = Date.now();
      const answers = requireInput(inputs, "answers");
      const questions = optionalInput(inputs, "questions");
      const base = path.basename(answers);
      if (!/-qa\.jsonl$/i.test(base)) {
        throw new AdapterError(
          `qa-thinking expects a <stem>-qa.jsonl answer file, got: ${answers}`,
          { code: "INVALID_INPUT", details: { answers } }
        );
      }
      const stem = base.replace(/-qa\.jsonl$/i, "");
      const project = projectFor(context, "qaThinking");
      const helper = helperScript(project.helper);
      if (!fs.existsSync(helper)) {
        throw new AdapterError(`QA thinking helper not found: ${helper}`, {
          code: "ENTRYPOINT_NOT_FOUND",
        });
      }

      const payloadPath = path.join(stageDir, "qa-r-runner-input.json");
      writeJson(payloadPath, {
        projectPath: project.path,
        stem,
        qaPath: answers,
        qPath: questions,
        outDir: stageDir,
        force: context.force === true,
        questionLimit: Number(context.stageOptions?.["qa-thinking"]?.questionLimit) > 0
          ? Number(context.stageOptions["qa-thinking"].questionLimit)
          : 0,
      });
      const result = await runProjectScript(context, project, helper, [payloadPath], {
        cwd: project.path,
      });

      const rawPath = path.join(stageDir, `${stem}-qa-r.jsonl`);
      const raw = requireNonEmptyJsonl(rawPath, "qa-r JSONL");
      const rawRows = readJsonl(raw.file);
      const rowsWithoutThink = rawRows.filter((row) => !hasThinkTag(row.thinking));
      const requireAllThinking =
        context.stageOptions?.["qa-thinking"]?.requireAllThinking !== false;
      if (requireAllThinking && rowsWithoutThink.length > 0) {
        throw new AdapterError(
          `qa-r output has ${rowsWithoutThink.length}/${rawRows.length} row(s) without a complete <think>...</think> block: ${raw.file}. ` +
            `Rerun the stage to fill failures, or set stageOptions.qa-thinking.requireAllThinking=false to allow partial output.`,
          {
            code: "THINKING_INCOMPLETE",
            details: {
              file: raw.file,
              totalRows: rawRows.length,
              rowsWithoutThink: rowsWithoutThink.length,
              ids: rowsWithoutThink.slice(0, 20).map((row) => row.id),
            },
          }
        );
      }

      const options = context.stageOptions?.["qa-thinking"] || {};
      const enrich = options.enrichFromUpstream !== false;
      let finalPath = raw.file;
      let enrichedRows = 0;
      let fieldsAdded = 0;
      const notes = [];

      if (enrich) {
        const answerRows = readJsonl(answers);
        const questionRows = questions ? readJsonl(questions) : [];
        const answerById = new Map(answerRows.filter((row) => row && row.id).map((row) => [String(row.id), row]));
        const questionById = new Map(questionRows.filter((row) => row && row.id).map((row) => [String(row.id), row]));
        const mergedRows = rawRows.map((row) => {
          const next = { ...row };
          let added = 0;
          const aRow = answerById.get(String(row.id));
          const qRow = questionById.get(String(row.id));
          if (aRow) added += fillMissing(next, aRow, ANSWER_PASSTHROUGH);
          if (qRow) added += fillMissing(next, qRow, QUESTION_PASSTHROUGH);
          if (added > 0) enrichedRows++;
          fieldsAdded += added;
          return next;
        });
        finalPath = path.join(stageDir, `${stem}-final-qa.jsonl`);
        writeText(finalPath, mergedRows.map((row) => JSON.stringify(row)).join("\n") + "\n");
        notes.push(
          "finalQA is <stem>-final-qa.jsonl: qa-r output plus upstream passthrough fields; " +
            "the untouched qa-r output remains at <stem>-qa-r.jsonl"
        );
        if (!questions) {
          notes.push(
            "no questions artifact was supplied; knowledgeTargets/sourceContexts could not be restored"
          );
        } else if (fieldsAdded === 0) {
          notes.push(
            "no upstream passthrough fields were added (qa-r already had them or IDs did not match)"
          );
        }
      } else {
        notes.push("upstream passthrough enrichment disabled; finalQA is qa-r's native output");
      }

      if (rowsWithoutThink.length > 0) {
        notes.push(
          `${rowsWithoutThink.length}/${rawRows.length} rows lack a complete <think> block (allowed by requireAllThinking=false)`
        );
      }

      const relatedArtifacts = {
        qaThinkingRaw: raw.file,
        qaThinkingMeta: path.join(stageDir, `${stem}-qa-r-meta.json`),
        qaThinkingReport: path.join(stageDir, `${stem}-qa-r-report.md`),
      };

      return makeResult({
        adapter: "qa-thinking",
        artifacts: { finalQA: finalPath },
        outputs: [finalPath, ...(finalPath !== raw.file ? [raw.file] : [])],
        relatedArtifacts,
        commands: commandsOf([result]),
        notes,
        stats: {
          rows: rawRows.length,
          thinkingRows: rawRows.length - rowsWithoutThink.length,
          rowsWithoutThink: rowsWithoutThink.length,
          enrichmentEnabled: enrich,
          enrichedRows,
          fieldsAdded,
          rawOutput: raw.file,
          finalOutput: finalPath,
          stem,
        },
        durationMs: Date.now() - startedAt,
      });
    },
  };
}

module.exports = { createQaThinkingAdapter, QUESTION_PASSTHROUGH, ANSWER_PASSTHROUGH };

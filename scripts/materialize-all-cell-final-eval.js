#!/usr/bin/env node
"use strict";
/**
 * Materialize a final adjudicated benchmark eval from an all-cell model check.
 * Base eval rows = pass 1 (original). For every cell:
 *   - original == retest -> use original row unchanged (add adjudication metadata)
 *   - disagreement -> use the third-round result (the third-round verdict is final)
 * Copies base question snapshots; updates verdict/answer fields only when needed.
 * Writes results.jsonl, summary.json, config.json into a NEW eval directory.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (n, d = "") => { const x = process.argv.find((s) => s.startsWith(`--${n}=`)); return x ? x.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const BASE = arg("base-eval", "section-ch2-19-benchmark-eval-v11");
const EVAL = arg("eval-id", "section-ch2-19-benchmark-eval-v12");
const TAG = arg("check-tag", "all-cell-check");
const scopeNote = arg("scope-note", "Final adjudicated verdicts: all-cell pass 2 (including originally correct questions) + pass 3 on disagreement (third-round verdict final); Ch4 v2 sign fix included.");
const now = new Date().toISOString();
const evalRoot = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy", "evaluations");
const baseDir = path.join(evalRoot, BASE), outDir = path.join(evalRoot, EVAL);
if (BASE === EVAL) throw new Error("base and output eval must differ");
const baseCfg = readJson(path.join(baseDir, "config.json"), null);
const baseSummary = readJson(path.join(baseDir, "summary.json"), null);
const rows = readJsonl(path.join(baseDir, "results.jsonl"));
const cells = readJsonl(path.join(baseDir, `${TAG}-cells.jsonl`));
const checkSummary = readJson(path.join(baseDir, `${TAG}-summary.json`), null);
if (!baseCfg || !baseSummary || !checkSummary) throw new Error("missing base artifacts");
const cellByKey = new Map(cells.map((c) => [`${c.questionId}\u0000${c.modelKey}`, c]));
const modelKeys = (baseCfg.models || []).map((m) => m.key);
const outRows = [];
let changedVerdicts = 0, thirdUsed = 0;
for (const orig of rows) {
  const key = `${orig.questionId}\u0000${orig.modelKey}`;
  const c = cellByKey.get(key);
  if (!c) throw new Error(`all-cell cell missing: ${key}`);
  if (c.originalVerdict !== orig.verdict) throw new Error(`base row verdict mismatch for ${key}: row=${orig.verdict} check=${c.originalVerdict}`);
  const row = { ...orig };
  const adj = {
    originalVerdict: c.originalVerdict, retestVerdict: c.retestVerdict, thirdVerdict: c.thirdVerdict,
    thirdRoundUsed: c.thirdRoundUsed, finalSource: c.finalSource, finalVerdict: c.finalVerdict,
    retestSource: c.retestSource || null,
  };
  if (c.finalSource === "third-round") {
    thirdUsed++;
    const v = c.thirdVerdict == null ? "error" : c.thirdVerdict;
    row.verdict = v;
    row.score = v === "correct" ? 1 : 0;
    row.answerParsed = c.thirdAnswer === undefined ? null : c.thirdAnswer;
    if (c.thirdRaw) {
      row.modelAnswer = c.thirdRaw;
    } else {
      row.modelAnswer = JSON.stringify({ answer: c.thirdAnswer === undefined ? null : c.thirdAnswer, option_truth: c.thirdOptionTruth || undefined });
    }
    row.optionTruth = c.thirdOptionTruth || undefined;
    if (c.thirdReasoningConclusion !== undefined && c.thirdReasoningConclusion !== null) row.reasoningConclusion = c.thirdReasoningConclusion; else delete row.reasoningConclusion;
    if (c.thirdOptionTruthConsistency !== undefined && c.thirdOptionTruthConsistency !== null) row.optionTruthConsistency = c.thirdOptionTruthConsistency; else delete row.optionTruthConsistency;
    if (c.thirdConsistencyError) row.consistencyError = c.thirdConsistencyError; else delete row.consistencyError;
    row.note = c.thirdNote || "";
    row.reason = `Adjudicated third round (${c.originalVerdict} → ${c.retestVerdict} → ${v}): ${c.thirdNote || ""}`;
    row.latencyMs = c.thirdLatencyMs == null ? null : c.thirdLatencyMs;
    row.createdAt = now;
    if (v === "error") {
      row.errorStage = "answer"; row.error = c.thirdError || c.thirdNote || "third-round error";
    } else { delete row.errorStage; delete row.error; }
    if (v === "wrong") {
      if (!row.wrongReason) row.wrongReason = "";
    } else {
      row.wrongReason = ""; delete row.wrongReasonSource; delete row.wrongReasonError;
    }
    if (orig.verdict !== v) changedVerdicts++;
  }
  row.adjudication = adj;
  outRows.push(row);
}
// Build summary from final rows
const byKind = baseSummary.kinds.map((kind) => ({
  kind, count: outRows.filter((r) => r.kind === kind).length / Math.max(1, modelKeys.length),
  byModel: Object.fromEntries(modelKeys.map((k) => {
    const rs = outRows.filter((r) => r.kind === kind && r.modelKey === k);
    return [k, { correct: rs.filter((r) => r.verdict === "correct").length, partial: rs.filter((r) => r.verdict === "partial").length, wrong: rs.filter((r) => r.verdict === "wrong").length, errors: rs.filter((r) => r.verdict === "error").length }];
  })),
}));
const summaryModels = (baseCfg.models || []).map((m) => {
  const rs = outRows.filter((r) => r.modelKey === m.key);
  const correct = rs.filter((r) => r.verdict === "correct").length;
  const wrong = rs.filter((r) => r.verdict === "wrong").length;
  const errors = rs.filter((r) => r.verdict === "error").length;
  const scored = correct + wrong;
  const accuracy = scored ? Math.round((correct / scored) * 1000) / 10 : null;
  return { key: m.key, name: m.name || m.key, modelId: m.cliModel || m.modelId || m.modelId, transport: m.transport || "http", scope: "full", total: rs.length, correct, partial: 0, wrong, errors, accuracy, strictAccuracy: accuracy };
});
const summary = {
  evalId: EVAL, schemaVersion: "block-qa-objective-eval-v1", status: "completed",
  questionCount: baseSummary.questionCount, kinds: baseSummary.kinds, modelCount: modelKeys.length,
  models: summaryModels, byKind,
  deepseek: summaryModels.find((m) => m.key === "deepseek-v4.1-flash") || null,
  skippedModels: [], failures: [], failureCount: 0,
  wrongReasonCount: outRows.filter((r) => r.wrongReason).length,
  wrongReasonMissing: outRows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length,
  reasonAnswerInconsistencyCount: outRows.filter((r) => r.reasonAnswerInconsistency).length,
  reasonAnswerInconsistencyIds: outRows.filter((r) => r.reasonAnswerInconsistency).map((r) => r.questionId),
  consistencyErrorCount: outRows.filter((r) => r.consistencyError).length,
  adjudication: {
    rule: "pass2 all cells; if pass1==pass2 final=pass1; else pass3, third verdict final",
    thirdRoundCells: thirdUsed, changedVerdicts,
    sourceCheck: path.join(BASE, `${TAG}-summary.json`),
    originalModels: baseSummary.models.map((m) => ({ key: m.key, correct: m.correct, wrong: m.wrong, accuracy: m.accuracy })),
  },
  completedAt: now, createdAt: now,
};
const cfg = { ...baseCfg, evalId: EVAL, status: "completed", createdAt: now, completedAt: now,
  derivedFromEvalId: BASE, scopeNote, updatedAt: now,
  reportDoc: arg("report-doc", "ch2-19-ds-error-analysis.md"),
  qwenReportDoc: arg("qwen-report-doc", "ch2-19-qwen-wrong-answer-review.md"),
};
fs.mkdirSync(outDir, { recursive: true });
writeJsonlAtomic(path.join(outDir, "results.jsonl"), outRows);
writeJson(path.join(outDir, "summary.json"), summary);
writeJson(path.join(outDir, "config.json"), cfg);
// copy check artifacts for traceability
for (const f of [`${TAG}-cells.jsonl`, `${TAG}-questions.jsonl`, `${TAG}-summary.json`, `${TAG}.md`]) if (fs.existsSync(path.join(baseDir, f))) fs.copyFileSync(path.join(baseDir, f), path.join(outDir, f));
console.log(JSON.stringify({ ok: true, evalId: EVAL, baseEval: BASE, rows: outRows.length, changedVerdicts, thirdUsed, models: summaryModels.map((m) => ({ key: m.key, correct: m.correct, wrong: m.wrong, errors: m.errors, accuracy: m.accuracy })) }, null, 2));

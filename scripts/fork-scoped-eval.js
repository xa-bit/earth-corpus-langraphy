#!/usr/bin/env node
"use strict";
// Derive a new scoped evaluation from an existing eval's rows without re-calling
// the answer models. Used when the active question scope changes (e.g. skip the
// Introduction chapter / remove contract-excluded items): the answer rows are
// the same, but the active scope, summary and audit reports must exclude them.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { isIntroductionSectionKey } = require("../src/workflow/services/question-contract");
const arg = (n, d = "") => { const eq = process.argv.find((x) => x.startsWith(`--${n}=`)); return eq ? eq.slice(n.length + 3) : d; };
const now = () => new Date().toISOString();
const uniq = (a) => [...new Set(a)];
const readJsonl = (f) => fs.readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const writeJson = (f, j) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 2) + "\n"); };
const writeJsonl = (f, rows) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, rows.map((r) => JSON.stringify(r)).join("\n") + "\n"); };

(async () => {
  const outputRoot = arg("output-root", "/Users/xsc/d/try/book");
  const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
  const sourceEvalId = arg("source-eval-id", "section-ch1-6-benchmark-eval-v1");
  const targetEvalId = arg("target-eval-id", "section-ch2-6-benchmark-eval-v2");
  const excludeChapters = new Set(arg("exclude-chapters", "1").split(",").map((s) => s.trim()).filter(Boolean));
  const bookRoot = path.join(outputRoot, bookId);
  const evalRoot = path.join(bookRoot, "earth corpus graphy", "evaluations");
  const srcDir = path.join(evalRoot, sourceEvalId);
  const dstDir = path.join(evalRoot, targetEvalId);
  if (!fs.existsSync(srcDir)) throw new Error(`source eval not found: ${srcDir}`);
  if (fs.existsSync(dstDir)) throw new Error(`target eval already exists: ${dstDir}`);
  const srcCfg = readJson(path.join(srcDir, "config.json"));
  const srcSummary = readJson(path.join(srcDir, "summary.json"));
  const srcRows = readJsonl(path.join(srcDir, "results.jsonl"));
  const step4 = path.join(bookRoot, "earth corpus graphy-section-review", "step 04-knowledge-questions", srcCfg.runId);
  const questions = readJsonl(path.join(step4, "section-questions.jsonl"));
  const excludedFlagIds = new Set(questions.filter((q) => q.excludedFromActiveEval === true).map((q) => q.questionId));
  const rows = srcRows.filter((r) => {
    const ch = String(r.sectionKey || "").split(".")[0];
    if (excludeChapters.has(ch) || (!ch && [...excludeChapters].some((x) => x === "1"))) return false;
    if (excludedFlagIds.has(r.questionId)) return false;
    return true;
  });
  if (!rows.length) throw new Error("no rows remain after scope filtering");
  const qids = uniq(rows.map((r) => r.questionId));
  const modelDefs = (srcCfg.models || []).map((m) => m.key);
  const kinds = uniq(rows.map((r) => r.kind));
  const byModel = modelDefs.map((key) => {
    const rs = rows.filter((r) => r.modelKey === key);
    const count = (v) => rs.filter((r) => r.verdict === v).length;
    const scored = rs.filter((r) => r.verdict !== "error");
    return {
      key, name: (srcCfg.models.find((m) => m.key === key) || {}).name || key,
      modelId: (srcCfg.models.find((m) => m.key === key) || {}).modelId || key,
      transport: (srcCfg.models.find((m) => m.key === key) || {}).transport || "http", scope: "full",
      total: rs.length, correct: count("correct"), partial: count("partial"), wrong: count("wrong"), errors: count("error"),
      accuracy: scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null,
      strictAccuracy: scored.length ? Math.round((count("correct") / scored.length) * 1000) / 10 : null,
    };
  });
  const byKind = kinds.map((kind) => {
    const qs = questions.filter((q) => qids.includes(q.questionId) && q.kind === kind);
    return { kind, count: qs.length, byModel: Object.fromEntries(byModel.map((bm) => [bm.key, {
      correct: rows.filter((r) => r.kind === kind && r.modelKey === bm.key && r.verdict === "correct").length,
      partial: rows.filter((r) => r.kind === kind && r.modelKey === bm.key && r.verdict === "partial").length,
      wrong: rows.filter((r) => r.kind === kind && r.modelKey === bm.key && r.verdict === "wrong").length,
      errors: rows.filter((r) => r.kind === kind && r.modelKey === bm.key && r.verdict === "error").length,
      total: rows.filter((r) => r.kind === kind && r.modelKey === bm.key).length,
    }])) };
  });
  const completedAt = now();
  const excludedQuestions = [...excludeChapters].length ? rows.length === srcRows.length ? [] : qids : qids; // placeholder to be replaced below
  const excludedQids = uniq(srcRows.filter((r) => !rows.includes(r)).map((r) => r.questionId));
  const config = {
    ...srcCfg, evalId: targetEvalId, status: "completed", createdAt: completedAt, completedAt,
    derivedFromEvalId: sourceEvalId,
    questionIds: qids, questionCount: qids.length, sectionKeys: uniq(rows.map((r) => r.sectionKey)),
    chapters: uniq(rows.map((r) => Number(String(r.sectionKey || "").split(".")[0]))).filter(Number.isFinite).sort((a, b) => a - b),
    excludedChapters: [...excludeChapters], excludedQuestionIds: excludedQids,
    scopeNote: `Derived from ${sourceEvalId}; Introduction chapter (${[...excludeChapters].join(",")}) skipped; contract-excluded items removed; rows unchanged from source evaluation.`,
    reportDoc: arg("report-doc", "ch2-6-ds-error-analysis.md"),
    qwenReportDoc: arg("qwen-report-doc", "ch2-6-qwen-wrong-answer-review.md"),
  };
  const summary = {
    evalId: targetEvalId, schemaVersion: srcSummary.schemaVersion || "block-qa-eval-v1", status: "completed",
    questionCount: qids.length, kinds, modelCount: byModel.length, models: byModel, byKind,
    deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null, skippedModels: [],
    failures: [], failureCount: 0,
    wrongReasonCount: rows.filter((r) => r.wrongReason).length,
    wrongReasonMissing: rows.filter((r) => r.verdict === "wrong" && !r.wrongReason).length,
    reasonAnswerInconsistencyCount: rows.filter((r) => r.reasonAnswerInconsistency).length,
    reasonAnswerInconsistencyIds: rows.filter((r) => r.reasonAnswerInconsistency).map((r) => r.questionId),
    consistencyErrorCount: rows.filter((r) => r.consistencyError).length,
    completedAt, createdAt: completedAt, sourceEvalId,
  };
  fs.mkdirSync(dstDir, { recursive: true });
  writeJson(path.join(dstDir, "config.json"), config);
  writeJsonl(path.join(dstDir, "results.jsonl"), rows);
  writeJson(path.join(dstDir, "summary.json"), summary);
  for (const d of ["preflight.json"]) if (fs.existsSync(path.join(srcDir, d))) fs.copyFileSync(path.join(srcDir, d), path.join(dstDir, d));
  for (const d of ["ds-post-analysis-cache", "qwen-wrong-answer-cache"]) {
    const s = path.join(srcDir, d);
    if (fs.existsSync(s)) fs.cpSync(s, path.join(dstDir, d), { recursive: true });
  }
  console.log(JSON.stringify({ ok: true, targetEvalId, sourceEvalId, rows: rows.length, questions: qids.length, excludedChapters: [...excludeChapters], excludedQuestionIds: excludedQids, models: byModel.map((m) => ({ key: m.key, accuracy: m.accuracy, correct: m.correct, total: m.total })) }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

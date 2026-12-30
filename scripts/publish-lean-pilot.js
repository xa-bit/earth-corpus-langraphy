#!/usr/bin/env node
"use strict";
/**
 * Publish read-only Lean pilot gate artifacts into the main output root so the
 * web control center (Analytics → Lean Verify) can display them without
 * changing the main dataset or evaluation.
 *
 * Usage:
 *   node scripts/publish-lean-pilot.js \
 *     --pilot-root=/Users/xsc/d/try/book-lean-pilot \
 *     --output-root=/Users/xsc/d/try/book \
 *     --gate-id=ch15-lean-gate-v1 --eval-id=section-ch15-lean-qa-v1 \
 *     --book="Introduction to Geophysical Fluid Dynamics"
 */
const fs = require("fs");
const path = require("path");
const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const readJson = (p, f = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return f; } };
const readJsonl = (p) => { try { return fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } };
const writeJson = (p, x) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(x, null, 1) + "\n"); };

const pilotRoot = path.resolve(arg("pilot-root", "/Users/xsc/d/try/book-lean-pilot"));
const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const book = arg("book", "Introduction to Geophysical Fluid Dynamics");
const gateId = arg("gate-id", "ch15-lean-gate-v1");
const evalId = arg("eval-id", "section-ch15-lean-qa-v1");

const pilotBook = path.join(pilotRoot, book);
const mainBook = path.join(outputRoot, book);
const srcGate = path.join(pilotBook, "earth corpus graphy", "lean-gate", gateId);
const dstGate = path.join(mainBook, "earth corpus graphy", "lean-gate", gateId);
const srcEval = path.join(pilotBook, "earth corpus graphy", "evaluations", evalId);
const step4 = path.join(pilotBook, "earth corpus graphy-section-review", "step 04-knowledge-questions", "section-chunks-review-v1");
if (!fs.existsSync(srcGate)) throw new Error(`pilot gate not found: ${srcGate}`);
if (!fs.existsSync(srcEval)) throw new Error(`pilot evaluation not found: ${srcEval}`);

fs.mkdirSync(dstGate, { recursive: true });
for (const f of ["lean-verification.jsonl", "lean-verification-summary.json"]) fs.copyFileSync(path.join(srcGate, f), path.join(dstGate, f));

const summary = readJson(path.join(srcGate, "lean-verification-summary.json"), {});
const gateItems = readJsonl(path.join(srcGate, "lean-verification.jsonl"));
const qs = readJsonl(path.join(step4, "section-questions.jsonl"));
const auditIds = new Set(gateItems.map((x) => x.questionId));
// Prefer questions annotated by the gate; fall back to the gate id list.
const items = qs.filter((q) => auditIds.has(q.questionId)).map((q) => ({
  questionId: q.questionId, chunkId: q.chunkId, sectionKey: q.sectionKey, sectionTitle: q.sectionTitle,
  blockIndex: q.blockIndex, blockHeading: q.blockHeading || "", kind: q.kind, variant: q.variant,
  question: q.question, statement: q.statement, options: q.options || [], referenceAnswer: q.referenceAnswer || q.answer || "",
  correctOptions: q.correctOptions, correctOption: q.correctOption, expectedAnswer: q.expectedAnswer,
  rationale: q.rationale || "", assumptions: q.assumptions || [], baseQuestionId: q.baseQuestionId || "",
  leanGate: q.leanGate || null,
}));
fs.writeFileSync(path.join(dstGate, "pilot-items.jsonl"), items.map((x) => JSON.stringify(x)).join("\n") + "\n");

const evalSummary = readJson(path.join(srcEval, "summary.json"), {});
const dsSummary = readJson(path.join(srcEval, "ds-post-analysis-summary.json"), {});
const qaSummary = readJson(path.join(srcEval, "question-quality-audit-summary.json"), {});
const context = {
  schemaVersion: "lean-pilot-publish-v1",
  publishedAt: new Date().toISOString(),
  pilotRoot, bookId: book, gateId, evalId,
  reports: {
    module: "docs/lean-verification.md",
    gate: "docs/lean-verification-ch15.md",
    dsAnalysis: "docs/lean-pilot-ch15-ds-error-analysis.md",
    qualityAudit: "docs/lean-pilot-ch15-quality-audit.md",
    summary: "docs/lean-pilot-ch15-summary.json",
  },
  evaluation: evalSummary,
  dsAnalysis: {
    schemaVersion: dsSummary.schemaVersion, totalWrong: dsSummary.totalNonCorrect, analyzed: dsSummary.analyzed,
    byFault: dsSummary.byFault, byKind: dsSummary.byKind, staleCount: dsSummary.staleCount,
    auditIncompleteCount: dsSummary.auditIncompleteCount, conflictCount: dsSummary.conflictCount,
    needsManualReview: dsSummary.needsManualReview || [], questionDefectIds: dsSummary.questionIds || [],
  },
  qualityAudit: { total: qaSummary.total, valid: qaSummary.valid, invalid: qaSummary.invalid },
};
writeJson(path.join(dstGate, "pilot-context.json"), context);
console.log(JSON.stringify({ published: dstGate, gateItems: gateItems.length, pilotItems: items.length, evalId, gateOk: summary.gateOk, byStatus: summary.byStatus }, null, 1));

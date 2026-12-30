"use strict";

/**
 * Read published Lean math-gate artifacts for the web control center.
 *
 * Published layout (scripts/publish-lean-pilot.js):
 *   <outputRoot>/<bookId>/earth corpus graphy/lean-gate/<gateId>/
 *     lean-verification.jsonl
 *     lean-verification-summary.json
 *     pilot-items.jsonl        (question text/options/key joined for display)
 *     pilot-context.json       (eval / DS / quality summaries for the pilot)
 *
 * The main dataset itself is not modified by publishing: this is a read-only
 * presentation mirror of the isolated pilot artifacts.
 */
const fs = require("fs");
const path = require("path");

function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function readJsonl(file) {
  try { return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; }
}

function listGateMetas(outputRoot) {
  const root = path.resolve(outputRoot);
  const gates = [];
  if (!fs.existsSync(root)) return gates;
  for (const bookDir of fs.readdirSync(root, { withFileTypes: true })) {
    if (!bookDir.isDirectory()) continue;
    const gateRoot = path.join(root, bookDir.name, "earth corpus graphy", "lean-gate");
    if (!fs.existsSync(gateRoot)) continue;
    for (const gateDir of fs.readdirSync(gateRoot, { withFileTypes: true })) {
      if (!gateDir.isDirectory()) continue;
      const dir = path.join(gateRoot, gateDir.name);
      const summary = readJson(path.join(dir, "lean-verification-summary.json"), null);
      if (!summary) continue;
      const context = readJson(path.join(dir, "pilot-context.json"), {});
      gates.push({
        gateId: summary.gateId || gateDir.name,
        bookId: bookDir.name,
        bookTitle: summary.scope?.bookTitle || bookDir.name,
        evalId: context.evalId || summary.evalId || null,
        generatedAt: summary.generatedAt || null,
        total: summary.total || 0,
        gateOk: Boolean(summary.gateOk),
        gateStatus: summary.gateStatus || null,
        coverageComplete: Boolean(summary.coverageComplete),
        byStatus: summary.byStatus || {},
        pilot: Boolean(context.pilotRoot),
        dir,
        summary,
        context,
      });
    }
  }
  gates.sort((a, b) => String(b.generatedAt || "").localeCompare(String(a.generatedAt || "")));
  return gates;
}

function getLeanDashboard({ outputRoot, bookId = "", gateId = "" }) {
  const root = path.resolve(String(outputRoot || ""));
  if (!outputRoot) throw new Error("outputRoot is required.");
  let gates = listGateMetas(root);
  if (bookId) gates = gates.filter((g) => g.bookId === bookId);
  const selected = (gateId && gates.find((g) => g.gateId === gateId)) || gates[0] || null;
  let items = [];
  if (selected) {
    const audit = readJsonl(path.join(selected.dir, "lean-verification.jsonl"));
    const byId = new Map(readJsonl(path.join(selected.dir, "pilot-items.jsonl")).map((q) => [q.questionId, q]));
    items = audit.map((a) => {
      const q = byId.get(a.questionId) || null;
      return {
        ...a,
        question: q ? {
          questionId: q.questionId, question: q.question, statement: q.statement, options: q.options || [],
          referenceAnswer: q.referenceAnswer || q.answer || "", correctOptions: q.correctOptions, correctOption: q.correctOption,
          expectedAnswer: q.expectedAnswer, rationale: q.rationale || "", assumptions: q.assumptions || [],
          blockIndex: q.blockIndex, chunkId: q.chunkId, baseQuestionId: q.baseQuestionId || "",
          leanGate: q.leanGate || null,
        } : null,
      };
    });
  }
  const gatesMeta = gates.map(({ dir, summary, context, ...rest }) => ({
    ...rest,
    reports: context.reports || null,
    coverage: {
      pass: summary.byStatus?.pass || 0, passWithGaps: summary.byStatus?.pass_with_gaps || 0,
      needsLeanFormalization: summary.byStatus?.needs_lean_formalization || 0,
      fail: summary.byStatus?.fail || 0, error: summary.byStatus?.error || 0,
    },
  }));
  const selectedMeta = selected ? { ...gatesMeta.find((g) => g.gateId === selected.gateId) } : null;
  return {
    outputRoot: root,
    gates: gatesMeta,
    selected: selectedMeta ? {
      ...selectedMeta,
      summary: selected.summary,
      scope: selected.summary.scope || {},
      items,
      context: selected.context || {},
    } : null,
  };
}

module.exports = { getLeanDashboard, listGateMetas };

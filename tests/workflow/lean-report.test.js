"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { getLeanDashboard } = require("../../src/workflow/services/lean-report");

test("lean dashboard aggregates published gate artifacts and joins item text", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lean-report-"));
  const dir = path.join(root, "Book", "earth corpus graphy", "lean-gate", "g1");
  fs.mkdirSync(dir, { recursive: true });
  const summary = { gateId: "g1", generatedAt: "2026-12-30T00:00:00Z", total: 2, gateOk: true, gateStatus: "pass_with_gaps", coverageComplete: false, byStatus: { pass: 1, pass_with_gaps: 1 }, bySection: { "15.2": { pass: 1, pass_with_gaps: 1 } }, scope: { snapshotHash: "abc", promptVersion: "p1" } };
  fs.writeFileSync(path.join(dir, "lean-verification-summary.json"), JSON.stringify(summary));
  fs.writeFileSync(path.join(dir, "lean-verification.jsonl"), [
    { questionId: "Book::c1::qb1::tf", sectionKey: "15.2", kind: "trueFalse", status: "pass", coverage: "full", usedVerified: ["15.6"], usedUnverified: [], defects: [], reason: "ok" },
    { questionId: "Book::c1::qb1::mc", sectionKey: "15.2", kind: "multiChoice", status: "pass_with_gaps", coverage: "partial", usedVerified: ["15.10"], usedUnverified: ["15.20"], defects: [{ severity: "material", type: "unverified_math", description: "gap" }], reason: "gap" },
  ].map((x) => JSON.stringify(x)).join("\n") + "\n");
  fs.writeFileSync(path.join(dir, "pilot-items.jsonl"), [
    { questionId: "Book::c1::qb1::tf", sectionKey: "15.2", kind: "trueFalse", statement: "Statement", expectedAnswer: true },
    { questionId: "Book::c1::qb1::mc", sectionKey: "15.2", kind: "multiChoice", question: "Which?", options: [{ label: "A", text: "a" }], correctOptions: ["A"] },
  ].map((x) => JSON.stringify(x)).join("\n") + "\n");
  fs.writeFileSync(path.join(dir, "pilot-context.json"), JSON.stringify({ evalId: "ev1", pilotRoot: "/tmp/pilot", reports: { gate: "docs/x.md" }, evaluation: { questionCount: 2, models: [{ key: "ds", correct: 1, wrong: 1, errors: 0, accuracy: 50 }] } }));
  const d = getLeanDashboard({ outputRoot: root });
  assert.equal(d.gates.length, 1);
  assert.equal(d.selected.gateId, "g1");
  assert.equal(d.selected.items.length, 2);
  assert.equal(d.selected.items[1].question.question, "Which?");
  assert.equal(d.selected.items[1].question.options[0].text, "a");
  assert.equal(d.selected.items[0].question.statement, "Statement");
  assert.equal(d.selected.context.evalId, "ev1");
  assert.equal(d.selected.context.pilotRoot, "/tmp/pilot");
  fs.rmSync(root, { recursive: true, force: true });
});

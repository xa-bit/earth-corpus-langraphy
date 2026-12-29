"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const L = require("../../src/workflow/services/lean-knowledge");
const FIX = path.resolve(__dirname, "..", "fixtures", "lean-ch15-snapshot.json");

test("lean snapshot: ch15 verified coverage, references and equation-number matching", () => {
  const snap = L.loadLeanSnapshot(FIX);
  assert.equal(snap.equations.length, 96);
  const v15 = L.verifiedForSection(snap, "15.2");
  assert.equal(v15.length, 11, "15.2 has 11 kernel-verified equations");
  assert.equal(L.unverifiedForSection(snap, "15.2").length, 0);
  const v153 = L.verifiedForSection(snap, "15.3");
  assert.equal(v153.length, 9);
  assert.equal(L.unverifiedForSection(snap, "15.3").length, 7);
  const eq153 = snap.equations.find((e) => e.equationNumber === "15.3");
  assert.ok(eq153.leanVerified && eq153.declaration.name === "thermal_wind_15_3");
  assert.ok(eq153.assumptions.some((a) => /f != 0/.test(a.statement)), "f≠0 is a Lean assumption for 15.3");
  assert.ok(eq153.limitations.length > 0, "limitations are exported");

  assert.deepEqual(L.extractEquationNumbers("From (15.3) and 15.14; see 15.30a, not 16.999.99"), ["15.3", "15.14", "15.30a"]);
  assert.deepEqual(L.extractEquationNumbers("Adjustment as in Section 15.2; use Eq. (15.16) and Section 15.4, not Sec. 15.7."), ["15.16"], "section references are not equation citations");

  const ref = L.generationReference(snap, "15.2");
  assert.equal(ref.verified_equations.length, 11);
  assert.equal(ref.unverified_equations_do_not_rely_on.length, 0);
  assert.ok(ref.note.includes("physical/model preconditions"));
  const ref153 = L.generationReference(snap, "15.3");
  assert.equal(ref153.verified_equations.length, 9);
  assert.ok(ref153.unverified_equations_do_not_rely_on.some((e) => e.equation === "15.20" || e.equation === "15.21"), "unverified 15.3 equations are listed separately");

  // Block scope: only equations present in THIS block's text may be used as premises;
  // other section equations are context-only (prevents importing later-block results).
  const scoped = L.generationReference(snap, "15.2", { blockText: "Using (15.14) and (15.16), the deformation radius is R = sqrt(g'H)/f and the front sits at d=R." });
  assert.deepEqual(scoped.verified_equations.map((e) => e.equation).sort(), ["15.14", "15.16"]);
  assert.ok(scoped.section_context_equations.length >= 7, "other 15.2 equations stay context-only");
  assert.ok(scoped.block_scope_rule.includes("ONLY"));
});

test("lean gate context: citations split into verified / unverified / unknown", () => {
  const snap = L.loadLeanSnapshot(FIX);
  const q = {
    questionId: "Book::c103::qb1::mc", sectionKey: "15.3", kind: "multiChoice", sectionTitle: "Energetics of geostrophic adjustment",
    question: "Using the energy expressions (15.17)–(15.19), which statements are correct?",
    options: [{ label: "A", text: "The initial energy (15.20) equals ..." }, { label: "B", text: "From (15.99) ..." }],
    referenceAnswer: "A. From (15.20) and (15.21).", rationale: "", assumptions: ["Using (15.17)"],
  };
  const ctx = L.gateContext(snap, q);
  assert.deepEqual(ctx.cited_verified.sort(), ["15.17", "15.18", "15.19"]);
  assert.deepEqual(ctx.cited_unverified.sort(), ["15.20", "15.21"]);
  assert.deepEqual(ctx.cited_unknown, ["15.99"]);
  assert.equal(ctx.lean_verified_equations.length, 9);
  const item = L.itemForLeanAudit(q);
  assert.equal(item.kind, "multiChoice");
  assert.equal(item.options.length, 2);
  assert.equal("question" in item, true);
});

test("lean gate context: true/false statement and qualitative item", () => {
  const snap = L.loadLeanSnapshot(FIX);
  const q = { questionId: "Book::tf", sectionKey: "15.2", kind: "trueFalse", sectionTitle: "Geostrophic adjustment", statement: "If f=0, the light water spreads evenly and comes to rest.", question: "Determine whether ...", options: [], referenceAnswer: "True", rationale: "", assumptions: [] };
  const ctx = L.gateContext(snap, q);
  assert.equal(ctx.section_key, "15.2");
  assert.equal(ctx.cited_verified.length, 0);
  const item = L.itemForLeanAudit(q);
  assert.equal(item.question, undefined);
  assert.equal(item.statement, "If f=0, the light water spreads evenly and comes to rest.");
  assert.equal(item.key, undefined);
});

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

test("lean required/source-unclear hypotheses are exposed for generation and gate", () => {
  const snap = { equations: [{
    chapterNumber: "4", sectionKey: "4.8", equationNumber: "4.54", label: "(4.54)", rawLatex: "m = log(...) / log 2", normalized: "",
    leanVerified: true, formalizationStatus: "semantic_reviewed", semanticStatus: "changes_requested",
    declaration: { kind: "theorem", name: "convergence_order_4_54", sourceEquationNumbers: ["4.48", "4.49"] },
    assumptions: [
      { statement: "The truncation order is a positive integer: m > 0.", explanation: "range", kind: "mathematical", explicitInSource: false, necessaryForTheorem: true, introducedDuringFormalization: true, leanRepresentation: "hm" },
      { statement: "The time step is nonzero: Delta t != 0.", explanation: "division", kind: "mathematical", explicitInSource: false, necessaryForTheorem: true, introducedDuringFormalization: true, leanRepresentation: "hdt" },
      { statement: "The leading-error coefficient is nonzero: a != 0.", explanation: "division", kind: "mathematical", explicitInSource: true, necessaryForTheorem: true, introducedDuringFormalization: false, leanRepresentation: "ha" },
    ],
    limitations: ["asymptotic estimate, not an exact identity"],
    semanticReview: { status: "changes_requested", recommendation: "revise", additionalAssumptions: ["The truncation order m is a positive integer (m : Nat with 0 < m), rather than an unrestricted real estimate.", "A high-resolution asymptotic regime is assumed so higher-order terms are negligible."] },
    derivation: { title: "Order estimate", summary: "ratio gives 2^m", status: "formalized", unresolvedQuestions: [] },
  }] };
  const ref = L.generationReference(snap, "4.8", { blockText: "Using (4.54), estimate m from the three-step ratio." });
  assert.deepEqual(ref.verified_equations.map((e) => e.equation), ["4.54"]);
  assert.deepEqual(ref.required_hypotheses.filter((h) => h.source === "assumption").map((h) => h.lean_representation).sort(), ["ha", "hdt", "hm"]);
  assert.ok(ref.required_hypotheses.some((h) => h.source === "semantic-review"), "semantic-review additions are included as required hypotheses");
  const unclear = ref.source_unclear_hypotheses;
  assert.ok(unclear.some((h) => h.lean_representation === "hm" && h.source_clarity === "not-explicit-in-source"));
  assert.ok(unclear.some((h) => h.source === "semantic-review" && h.source_clarity === "semantic-review-additional"));
  assert.ok(!unclear.some((h) => h.lean_representation === "ha" && h.source === "assumption"), "explicit source hypothesis is not in source_unclear"); // ha appears only as an explicit assumption
  const gateCtx = L.gateContext(snap, { sectionKey: "4.8", sectionTitle: "Accuracy", question: "Estimate m", assumptions: [] });
  assert.ok(gateCtx.required_hypotheses.length >= 3);
  assert.ok(gateCtx.source_unclear_hypotheses.length >= 2);
  const eqRef = L.equationReference ? L.equationReference(snap.equations[0]) : null;
  if (eqRef) assert.ok(eqRef.required_hypotheses.length >= 3);
});

test("citation resolution: scientific notation, composite groups and source-only Ch4 labels", () => {
  assert.deepEqual(L.extractEquationNumbers("Ek with $\\Omega=7.3\\times10^{-5}$ and 7.3e-5; use (4.54)."), ["4.54"]);
  const mk = (num, sec) => ({ chapterNumber: "4", sectionKey: sec, equationNumber: num, label: `(${num})`, rawLatex: num, leanVerified: true, assumptions: [], declaration: { kind: "theorem", name: `t_${num}` }, derivation: {}, semanticReview: { status: "changes_requested", additionalAssumptions: [] } });
  const snap = { equations: [mk("4.21c", "4.4"), mk("4.21d", "4.4"), mk("4.21e", "4.4"), mk("4.7c", "4.2")] };
  const r = L.resolveCitedNumbers(snap, ["4.21", "4.21a", "4.21e"]);
  assert.deepEqual(r.cited_verified.sort(), ["4.21c", "4.21d", "4.21e"]);
  assert.deepEqual(r.cited_unverified.sort(), ["4.21a", "4.21b"]);
  assert.deepEqual(r.cited_unknown, []);
  assert.deepEqual(r.cited_groups, ["4.21"]);
  const ctx = L.gateContext(snap, { sectionKey: "4.6", sectionTitle: "Boundary conditions", question: "Using (4.21a) and (4.21e), state the balance.", assumptions: [] });
  assert.deepEqual(ctx.cited_unverified, ["4.21a"]);
  assert.ok(ctx.cited_verified.includes("4.21e"));
  assert.ok(ctx.lean_unverified_equations.some((e) => e.equation === "4.21a" && e.formalization_status === "source_only"));
});

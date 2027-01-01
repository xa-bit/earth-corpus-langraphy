"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../../src/workflow/services/lean-knowledge");
const G = require("../../src/workflow/services/lean-gate");

test("expected required hypotheses are the full set for used equations, with stable keys", () => {
  const h = (equation, id, statement) => ({ equation, id, statement, source_clarity: "not-explicit-in-source", hypothesis_key: L.hypothesisKey({ equation, id, statement }) });
  const ctx = { required_hypotheses: [h("4.2", "L", "linearity of averaging"), h("4.2", "L", "mean fields pull out: <u v'> = <u><v'>"), h("4.3", "h44", "incompressibility")] };
  const expected = G.expectedHypotheses(ctx, ["4.2"]);
  assert.equal(expected.length, 2);
  assert.ok(expected.every((x) => x.equation === "4.2" && x.hypothesis_key.startsWith("hk_")));
  assert.equal(new Set(expected.map((x) => x.hypothesis_key)).size, 2, "duplicate Lean assumption ids still get distinct keys by statement");
  assert.deepEqual(G.expectedHypotheses(ctx, ["4.2", "4.3"]).map((x) => x.equation).sort(), ["4.2", "4.2", "4.3"]);
});

test("reconciliation cannot be bypassed by omitting checks; public_evidence must be a verbatim stem substring", () => {
  const h = (equation, id, statement) => ({ equation, id, statement, source_clarity: "not-explicit-in-source", hypothesis_key: L.hypothesisKey({ equation, id, statement }) });
  const ctx = { required_hypotheses: [h("4.2", "L", "linearity of averaging"), h("4.2", "L", "mean fields pull out: <u v'> = <u><v'>")] };
  const [lin, pull] = ctx.required_hypotheses;
  const publicText = "with linear averaging and idempotent mean fields <u u> = <u>";
  // Only the linearity check is returned; the extraction check is omitted.
  let r = G.reconcileRequiredHypothesisChecks({ checks: [{ equation: "4.2", hypothesis_key: lin.hypothesis_key, hypothesis: "linearity of averaging", stated_in_public: true, public_evidence: "linear averaging", material: true }], ctx, usedEquations: ["4.2"], publicText });
  assert.equal(r.missing.length, 1);
  assert.equal(r.missing[0].hypothesis_key, pull.hypothesis_key);
  assert.equal(r.checks.length, 1);
  assert.equal(r.checks[0].stated_in_public, true);
  assert.equal(r.checks[0].evidence_valid, true);

  // Check returned but its quote only shows idempotence, not the extraction property.
  r = G.reconcileRequiredHypothesisChecks({
    checks: [
      { equation: "4.2", hypothesis_key: lin.hypothesis_key, hypothesis: "linearity", stated_in_public: true, public_evidence: "linear averaging", material: true },
      { equation: "4.2", hypothesis_key: pull.hypothesis_key, hypothesis: "mean fields pull out", stated_in_public: true, public_evidence: "idempotent mean fields", material: true },
    ], ctx, usedEquations: ["4.2"], publicText,
  });
  assert.equal(r.missing.length, 0);
  assert.equal(r.checks[1].stated_in_public, true, "substring presence is verified by the harness; semantic coverage is the auditor's duty");
  assert.equal(G.evidenceInPublic("not in stem", publicText), false);
});

test("derivation evidence separates source support from Lean-semantic proof and coerces blocked claims", () => {
  const ctx = {
    lean_verified_equations: [
      { equation: "4.3", semantic_status: "changes_requested", semantic_review: { status: "blocked" } },
      { equation: "4.4", semantic_status: "changes_requested", semantic_review: { status: "changes_requested" } },
      { equation: "4.2", semantic_status: "changes_requested", semantic_review: { status: "passed" } },
    ],
  };
  const blocked = G.applySemanticEvidenceRules({
    ctx, usedEquations: ["4.1", "4.2", "4.3", "4.4"],
    derivationChecks: [{ claim: "Averaging (3.21) yields (4.3)", equations: ["4.3"], supported_by_source: true, kernel_verified_expression: true, kernel_verified_derivation: true, semantic_review_status: "blocked", note: "derivation summary" }],
  });
  assert.equal(blocked.checks[0].kernel_verified_derivation, false, "semantic blocked cannot be kernel_verified_derivation");
  assert.equal(blocked.checks[0].supported_by_source, true);
  assert.equal(blocked.checks[0].semantic_review_status, "blocked");
  assert.equal(blocked.gaps.length, 1);
  assert.equal(blocked.gaps[0].type, "semantic_unverified_derivation");

  const reviewed = G.applySemanticEvidenceRules({
    ctx: { lean_verified_equations: [{ equation: "9.9", semantic_status: "reviewed", semantic_review: { status: "passed" } }] },
    usedEquations: ["9.9"],
    derivationChecks: [{ claim: "proved derivation", equations: ["9.9"], supported_by_source: true, kernel_verified_expression: true, kernel_verified_derivation: true, semantic_review_status: "passed" }],
  });
  assert.equal(reviewed.checks[0].kernel_verified_derivation, true);
  assert.equal(reviewed.gaps.length, 0);
});

test("lean coverage warnings deterministically flag missing incompressibility and mean-field extraction", () => {
  const ref = {
    verified_equations: [{ equation: "4.2" }, { equation: "4.3" }],
    required_hypotheses: [
      { equation: "4.2", hypothesis_key: "hk_extract", statement: "Mean fields are invariant under averaging and pull out: <u v'> = <u><v'>." },
      { equation: "4.3", hypothesis_key: "hk_incomp", statement: "Incompressibility: ∂u/∂x + ∂v/∂y + ∂w/∂z = 0." },
    ],
  };
  const base = { conditions: ["线性平均"], steps: ["对 x 动量方程取平均得到 (4.3)"], result: "得到平均方程" };
  const warned = L.leanCoverageWarnings(base, ref);
  assert.ok(warned.some((w) => w.condition === "incompressibility" && w.missing.includes("conditions")));
  assert.ok(warned.some((w) => w.condition === "mean-field-extraction"));
  const fixed = {
    conditions: ["线性平均", "平均场可从平均中提出：<u v'> = <u><v'>", "流场不可压缩：∂u/∂x + ∂v/∂y + ∂w/∂z = 0"],
    steps: ["在不可压缩且平均场可从平均中提出 (<u v'> = <u><v'>) 的前提下，对 x 动量方程取平均得到 (4.3)"],
    result: "得到平均方程",
  };
  assert.deepEqual(L.leanCoverageWarnings(fixed, ref), []);
});

test("combineStatus: missing expected checks downgrade pass; invalid public evidence is material; blocked derivation is a semantic gap", () => {
  const { combineStatus, normalizeResult } = require("../../scripts/lean-verify-block-questions");
  const ctx = {
    cited_unknown: [], cited_verified: [], cited_unverified: [],
    lean_verified_equations: [{ equation: "4.2", semantic_status: "changes_requested", semantic_review: { status: "passed" } }, { equation: "4.3", semantic_status: "changes_requested", semantic_review: { status: "blocked" } }],
    required_hypotheses: [
      { equation: "4.2", hypothesis_key: "hk_lin", statement: "Averaging is linear.", source_clarity: "not-explicit-in-source" },
      { equation: "4.2", hypothesis_key: "hk_pull", statement: "Mean fields pull out: <u v'> = <u><v'>.", source_clarity: "not-explicit-in-source" },
    ],
  };
  const item = { question: "Assume linear averaging and idempotence only. Derive <uv>.", assumptions: [] };
  // Only one of two expected checks is returned; the other is silently omitted.
  const raw = {
    math_related: true, used_verified_equations: ["4.2"], used_unverified_equations: [], expression_checks: [], precondition_checks: [],
    required_hypothesis_checks: [{ equation: "4.2", hypothesis_key: "hk_lin", hypothesis: "Averaging is linear.", stated_in_public: true, public_evidence: "linear averaging", material: true }],
    derivation_checks: [], defects: [], verdict: "pass", confidence: "high", reason: "", suggested_fix: "",
  };
  let c = combineStatus(normalizeResult(raw), ctx, item);
  assert.equal(c.gateStatus, "pass_with_gaps", "missing expected hypothesis check cannot be a full pass");
  assert.ok(c.auditGaps.some((g) => g.type === "required_hypothesis_unchecked" && g.hypothesis_key === "hk_pull"));

  // The quote is not in the public stem -> stated_in_public is coerced false, and material -> missing_premise.
  raw.required_hypothesis_checks[0].public_evidence = "mean fields pull out";
  raw.required_hypothesis_checks.push({ equation: "4.2", hypothesis_key: "hk_pull", hypothesis: "Mean fields pull out", stated_in_public: true, public_evidence: "<u v'> = <u><v'>", material: true });
  c = combineStatus(normalizeResult(raw), ctx, item);
  assert.equal(c.gateStatus, "fail");
  assert.ok(c.defects.some((d) => d.type === "missing_premise" && d.severity === "material"));
  assert.ok(c.auditGaps.some((g) => g.type === "public_evidence_invalid"));

  // Semantic blocked derivation claimed as kernel_verified_derivation -> coerced and gap, not fail by itself.
  const raw2 = {
    ...raw, required_hypothesis_checks: [
      { equation: "4.2", hypothesis_key: "hk_lin", hypothesis: "Averaging is linear.", stated_in_public: true, public_evidence: "linear averaging", material: true },
      { equation: "4.2", hypothesis_key: "hk_pull", hypothesis: "Mean fields pull out", stated_in_public: true, public_evidence: "Assume linear averaging and idempotence only. Derive <uv>.", material: true },
    ],
    used_verified_equations: ["4.2", "4.3"],
    derivation_checks: [{ claim: "Averaging yields (4.3)", equations: ["4.3"], supported_by_source: true, kernel_verified_expression: true, kernel_verified_derivation: true, semantic_review_status: "passed", note: "" }],
  };
  c = combineStatus(normalizeResult(raw2), ctx, item);
  assert.equal(c.gateStatus, "pass_with_gaps");
  assert.equal(c.semanticGaps.length, 1);
  assert.equal(c.semanticGaps[0].type, "semantic_unverified_derivation");
});

test("public evidence matching treats LaTeX and Unicode math as equivalent", () => {
  const G = require("../../src/workflow/services/lean-gate");
  assert.equal(G.evidenceInPublic("⟨u'⟩=⟨v'⟩=0", String.raw`$\langle u'\rangle=\langle v'\rangle=0$`), true);
  assert.equal(G.evidenceInPublic("ρ0≠0", String.raw`$\rho_0\neq0$`), true);
  assert.equal(G.evidenceInPublic("⟨⟨u⟩v'⟩=⟨u⟩⟨v'⟩", String.raw`$\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$`), true);
  assert.equal(G.evidenceInPublic("not present", String.raw`$\rho_0\neq0$`), false);
});

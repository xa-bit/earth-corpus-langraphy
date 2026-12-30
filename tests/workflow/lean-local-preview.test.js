"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const N = require("../../src/workflow/services/lean-natural");
const { sectionLogicQuestionsPreviewHtml } = require("../../src/workflow/services/chunk-preview");

const Q = {
  questionId: "Book::c1::qb1::tf", chunkId: "Book::c1", sectionKey: "15.2", kind: "trueFalse", variant: "true_false",
  blockIndex: 1, statement: "If f=0, the light water spreads and comes to rest.", expectedAnswer: true,
  question: "Determine whether the following statement is true or false: If f=0, the light water spreads and comes to rest.",
  rationale: "With no rotation there is no geostrophic adjustment; gravity spreads the layer.", assumptions: [],
};
const SC = { chainTitle: "Geostrophic adjustment", problem: "Find the adjusted profile.", steps: ["Balance pressure and Coriolis.", "Get d=R."], result: "d=R", conditions: [] };

function fixtures() {
  const eqNl = {
    "15.14": { equation: "15.14", statement_nl: "变形半径 R = √(g′H)/f。", preconditions_nl: ["H > 0", "f ≠ 0"], scope_nl: "定义及非负/非零条件。" },
    "15.16": { equation: "15.16", statement_nl: "锋面位移 d = R = √(g′H)/f。", preconditions_nl: ["f ≠ 0"], scope_nl: "记录等式，不证明推导。" },
  };
  const gate = { questionId: Q.questionId, status: "pass", usedVerified: ["15.14", "15.16"], usedUnverified: [], defects: [], reason: "Expressions match verified records." };
  const nl = N.composeQuestionNaturalLanguage({ gate, item: Q, equationNl: eqNl });
  const chain = {
    chainHash: N.smallChainHash(SC), blockKey: "c1#1", status: "verified", natural_language: "小链用到的公式与 Lean 核验结果一致：d=R。",
    step_reviews: [{ step_index: 0, math_claim: "带符号时间变化", verified_equations: ["15.14"], unverified_equations: [], natural_language: "步骤 1 使用 R 的定义，符号与因子一致。", status: "verified" }],
    used_verified_equations: ["15.14"], used_unverified_equations: [], missing_preconditions: [], defects: [],
  };
  return { nl, chain };
}

test("Lean natural-language hash uses content, not question id: same id with different text does not join", () => {
  assert.equal(N.questionHash(Q), N.questionHash({ ...Q }));
  assert.notEqual(N.questionHash(Q), N.questionHash({ ...Q, statement: "Different statement.", question: "Different question?" }));
  assert.equal(N.smallChainHash(SC), N.smallChainHash({ ...SC, steps: SC.steps.slice() }));
  assert.notEqual(N.smallChainHash(SC), N.smallChainHash({ ...SC, result: "d=2R" }));
});

test("composeQuestionNaturalLanguage: verified / partial wording stays natural language without Lean code", () => {
  const eqNl = { "15.14": { equation: "15.14", statement_nl: "变形半径 R = √(g′H)/f。", preconditions_nl: ["H > 0"], scope_nl: "定义。" } };
  const pass = N.composeQuestionNaturalLanguage({ gate: { status: "pass", usedVerified: ["15.14"], usedUnverified: [], defects: [], reason: "ok" }, item: Q, equationNl: eqNl });
  assert.equal(pass.headline, "Lean 已验证本题数学组分");
  assert.match(pass.natural_language, /R = √\(g′H\)\/f/);
  assert.equal(pass.verified_points[0].equation, "15.14");
  const gap = N.composeQuestionNaturalLanguage({ gate: { status: "pass_with_gaps", usedVerified: ["15.14"], usedUnverified: ["15.20", "15.21"], defects: [{ type: "unverified_math", severity: "material", description: "unverified" }], reason: "gap" }, item: Q, equationNl: eqNl });
  assert.equal(gap.headline, "Lean 已验证部分数学组分（仍有覆盖缺口）");
  assert.deepEqual(gap.not_verified, ["15.20", "15.21"]);
  assert.match(gap.natural_language, /15\.20/);
  const needs = N.composeQuestionNaturalLanguage({ gate: { status: "needs_lean_formalization", usedVerified: [], usedUnverified: ["15.20"], defects: [], reason: "no verified" }, item: Q, equationNl: eqNl });
  assert.match(needs.natural_language, /不能视为 Lean 已验证/);
  for (const r of [pass, gap, needs]) {
    assert.ok(!/theorem\s+\w+|:=|^\s*tactic/m.test(r.natural_language), "no Lean source syntax in natural-language review");
  }
});

test("Local Preview: small-chain Lean review + per-question expandable natural-language toggle (no Lean source)", () => {
  const { nl, chain } = fixtures();
  const logic = { chain: { chainTitle: "Adjustment", reasoningSteps: ["step alpha"], conditions: [] }, task: { legacyTask: {} }, frameworkSource: "old" };
  const chunk = { chunkId: "Book::c1", sectionKey: "15.2", title: "15.2 Demo", sectionPath: ["15.2 Demo"], charLen: 100, paragraphs: [] };
  const innerData = { segments: [{ index: 1, text: "source text", heading: "h" }] };
  const html = sectionLogicQuestionsPreviewHtml({
    book: { bookId: "Book" }, runId: "r", chunk, logic, questions: [Q], innerData,
    blockLogic: [{ chunkId: "Book::c1", blockIndex: 1, smallChain: SC }],
    lean: { questionByHash: new Map([[N.questionHash(Q), { ...nl, status: "pass" }]]), smallByHash: new Map([[N.smallChainHash(SC), chain]]) },
  });
  assert.match(html, /data-lean-small="1"/);
  assert.match(html, /小链用到的公式与 Lean 核验结果一致/);
  assert.match(html, /data-lean-toggle/);
  assert.match(html, /展开 Lean 验证/);
  assert.match(html, /Lean 已验证本题数学组分/);
  assert.match(html, /data-lean-body hidden/);
  assert.ok(!/theorem\s+\w+|:=/.test(html), "no raw Lean code in preview HTML");
  assert.ok(html.includes('data-lean-toggle]").forEach(function(btn)'), "toggle JS is wired");
});

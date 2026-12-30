"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..", "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("base/trap generation prompt carries the T/F · SC · MC defect lessons and all-kind truth audits", () => {
  const p = read("config/prompts/block-qa-set.md");
  for (const phrase of [
    "Cross-type defect lessons from T/F · SC · MC rounds",
    "Literal-stem truth audit",
    "Derivation validity, not source mimicry",
    "Trap is genuinely false",
    "No source-scaffolding anywhere",
    "Base ↔ trap alignment",
    "Pre-output truth / derivation audits are mandatory for every kind",
    "Answer / thinking / metadata consistency",
  ]) assert.ok(p.includes(phrase), `block-qa-set missing: ${phrase}`);
  // No pseudo-trap instruction may be weakened back to "None"/statement-correct.
  assert.match(p, /never (?:emit|invent).*false_premise.*None/i);
});

test("open-question audit sees answer + thinking + base context and has a second adversarial critic", () => {
  const open = read("config/prompts/open-question-audit.md");
  for (const phrase of [
    "answer", "thinking", "related_base", "universal_claims",
    "Equation-by-equation recomputation", "Proof validity",
    "pseudo-trap", "source_scaffolding", "base_trap_misalignment",
  ]) assert.ok(open.includes(phrase), `open-question-audit missing: ${phrase}`);
  const critic = read("config/prompts/open-question-critic.md");
  for (const phrase of [
    "Adversarial critic for base QA / trap QA", "Proof-gap probe",
    "pseudo-trap", "False-positive guard", "first_pass_audit",
  ]) assert.ok(critic.includes(phrase), `open-question-critic missing: ${phrase}`);
  const audit = read("scripts/audit-question-quality.js");
  for (const phrase of [
    "deterministicOpenDefects", "open-question-critic", "openSnapshot",
    "SOURCE_SCAFFOLD_RE", "PSEUDO_TRAP_RE", "openAuditRev",
  ]) assert.ok(audit.includes(phrase), `audit script missing: ${phrase}`);
});

test("generator/repair/process guardrails block pseudo-traps, leakage, and stale-cache reuse", () => {
  const gen = read("scripts/generate-chapter14-15-block-questions.js");
  for (const phrase of ["PSEUDO_TRAP_RE", "TRAP_CORRECT_REF_RE", "assertOpenMath", "QA_PROMPT_REV", "promptRevision", "chain_step_ids step with its own base QA"]) {
    assert.ok(gen.includes(phrase), `generator missing: ${phrase}`);
  }
  const repair = read("scripts/repair-quality-defects.js");
  for (const phrase of ["PSEUDO_TRAP_RE", "SOURCE_SCAFFOLD_RE", "synced repaired", "both-wrong aggregate"]) {
    assert.ok(repair.includes(phrase), `repair script missing: ${phrase}`);
  }
  const repairPrompt = read("config/prompts/item-quality-repair.md");
  assert.ok(repairPrompt.includes("`qa` (base QA)"), "repair prompt must include qa item_kind");
  assert.ok(repairPrompt.includes("Cross-type defect lessons"));
  for (const rel of ["config/prompts/ch15-qa-answer-thinking.md", "config/prompts/ch15-qa-artifact-review.md"]) {
    const p = read(rel);
    assert.ok(/Cross-type defect lessons|Mandatory adversarial checks/.test(p), `${rel} lacks cross-type lessons`);
    assert.ok(/proof|Proof/.test(p) && /ρ0|rho|factor/i.test(p), `${rel} lacks derivation/factor probes`);
  }
});

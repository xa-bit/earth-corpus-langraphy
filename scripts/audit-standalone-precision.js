#!/usr/bin/env node
"use strict";
// Standalone-wording regression gate for generated objective questions.
// Mirrors the precision contract in config/prompts/block-qa-set.md and the
// deterministic checks embedded in generate-chapter14-15-block-questions.js.
// Covers standalone wording, source-scaffolding and Introduction exclusion.
// Exit code 1 when any active derived TF/SC/MC item violates a rule.
const fs = require("fs");
const path = require("path");
const { detectSourceScaffolding, isIntroductionSectionKey } = require("../src/workflow/services/question-contract");
const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const outputRoot = arg("output-root", "/Users/xsc/d/try/book");
const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
const runId = arg("run-id", "section-chunks-review-v2");
const prefixes = arg("target-prefixes", "2.,3.,4.,5.,6.").split(",").map((x) => x.trim()).filter(Boolean);
const includeIntroduction = arg("include-introduction", "0") === "1";
const step4 = path.join(outputRoot, bookId, "earth corpus graphy-section-review", "step 04-knowledge-questions", runId);
const file = path.join(step4, "section-questions.jsonl");
const rows = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));

function check(row) {
  const texts = [];
  if (row.kind === "trueFalse") texts.push(String(row.statement || row.question || ""));
  else texts.push(String(row.question || ""));
  for (const o of row.options || []) texts.push(String(o.text || ""));
  const t = texts.join("\n");
  const pub = `${t}\n${(row.assumptions || []).join("\n")}`;
  const issues = [];
  const add = (code, detail) => issues.push({ code, detail });
  const scaffold = detectSourceScaffolding(t);
  if (scaffold) add("source_scaffolding", `public item depends on unprovided discourse: "${scaffold}"`);
  if (/uniform level of approximation/i.test(t) && !/formal order|same order of accuracy|uniform error magnitude/i.test(pub)) add("uniform_level_without_formal_order", "use 'same formal order of accuracy' or state the baseline");
  if (/\b(?:greater|higher|better) accuracy\b|\bmore accurate\b/i.test(t) && !/\b(?:than|compared (?:with|to)|relative to|rather than|baseline)\b/i.test(t)) add("comparator_without_baseline", "name the comparison scheme/metric");
  const bf = /(?:boundary[- ]point(?:s)?|boundary points|fraction of (?:the )?(?:grid|domain) points (?:that (?:are|lie) on|near) the boundary)/i.test(t) && /(?:tends? to zero|goes? to zero|vanishes?|disappears?|negligible)/i.test(t);
  if (bf && /(?:tolerat|lower[- ]order|disappear|ignore|no effect|irrelevant|unimportant)/i.test(t)) {
    const hedged = /(?:may|might|can sometimes|not guaranteed|must still|heuristic|textbook (?:argues|claims|suggests)|source (?:argues|claims|suggests)|rather than a general theorem)/i.test(t);
    const flat = /\bdisappears?\b/i.test(t) && !/\b(?:not|never|cannot|does not|doesn't)\s+disappear/i.test(t);
    if (!hedged || flat) add("boundary_fraction_heuristic_as_theorem", "hedge as textbook heuristic; require global-effect check; do not say the effect disappears");
  }
  if (/truncation error of the solution/i.test(t) && !/global discretization error/i.test(t)) add("ambiguous_truncation_terminology", "define as global discretization error ε_u=ũ−u");
  const usesAnomalyRho = /g\s*(?:\\rho|ρ)\s*\/\s*(?:\\rho_?0|ρ_?0)|(?:\\rho|ρ)\s*(?:\\to|→)\s*0/.test(t);
  if (usesAnomalyRho && !/(?:density anomaly|perturbation density|density perturbation|ρ'|\\rho')/i.test(pub)) add("rho_anomaly_undefined", "say ρ is density anomaly/perturbation density in the public stem or assumptions");
  return issues;
}

const skippedExcluded = rows.filter((r) => r.excludedFromActiveEval === true && ["trueFalse", "singleChoice", "multiChoice"].includes(r.kind)).map((r) => ({ questionId: r.questionId, sectionKey: r.sectionKey, exclusionReason: r.exclusionReason || "" }));
const targets = rows.filter((r) => r.excludedFromActiveEval !== true && prefixes.some((p) => String(r.sectionKey || "").startsWith(p)) && /^[1-6]\./.test(String(r.sectionKey || "")) && !isIntroductionSectionKey(r.sectionKey) === !includeIntroduction && ["trueFalse", "singleChoice", "multiChoice"].includes(r.kind));
const flagged = [];
for (const r of targets) {
  const issues = check(r);
  if (issues.length) flagged.push({ questionId: r.questionId, sectionKey: r.sectionKey, kind: r.kind, issues });
}
const byCode = {};
for (const f of flagged) for (const i of f.issues) byCode[i.code] = (byCode[i.code] || 0) + 1;
console.log(JSON.stringify({ file, scanned: targets.length, flagged: flagged.length, byCode, skippedExcluded, flaggedItems: flagged }, null, 2));
if (flagged.length) process.exitCode = 1;

#!/usr/bin/env node
"use strict";
/** Render docs/ch15-16-both-wrong-base-trap-answer-thinking.md from the corrected aggregate jsonl + selection json. */
const fs = require("fs");
const path = require("path");
const sel = JSON.parse(fs.readFileSync("docs/ch15-16-both-wrong-selection.json", "utf8"));
const rows = fs.readFileSync("docs/ch15-16-both-wrong-base-trap-answer-thinking.jsonl", "utf8").split("\n").filter(Boolean).map(JSON.parse);
const byId = new Map(sel.bothWrongQuestions.map((b) => [b.questionId, b]));
const fixed = rows.filter((r) => r.mathAudit);
const L = [];
L.push("# Ch. 15–16 both-wrong questions → base QA / trap QA Answer + Thinking", "");
L.push(`Evaluation: \`${sel.evaluationId}\` · both-wrong models: \`${sel.models.join("`, `")}\` · aggregate rows: **${rows.length}** · model: \`deepseek-v4.1-flash\` · prompt: \`ch15-qa-answer-thinking\``, "");
L.push(`New-production-line check: chapter 15 = ${sel.provenance.chapter15.allNewLine ? "all new-line" : "NOT all new-line"} (${sel.provenance.chapter15.totalQuestions}); chapter 16 = ${sel.provenance.chapter16.allNewLine ? "all new-line" : "NOT all new-line"} (${sel.provenance.chapter16.totalQuestions}).`, "");
L.push(`Selection: **${sel.counts.bothWrongQuestions}** both-wrong objective questions → **${sel.counts.uniqueBaseTrapPairs}** unique base/trap pairs → **${rows.length}** generated items (${rows.filter((r) => r.artifactType === "base_qa").length} base + ${rows.filter((r) => r.artifactType === "trap_qa").length} trap).`, "");
L.push("Extra aggregate: `docs/ch15-16-both-wrong-base-trap-answer-thinking.jsonl` (one JSON object per item with question, thinking, answer, both-wrong objective triggers and math-audit metadata).", "");
L.push("## Math audit (2026-12-30)", "");
L.push(`An independent math audit reviewed 10 claimed error groups. **20 generated items were corrected** in both this aggregate and the canonical ` + "step07/step08/question rows/previews" + ` (metadata \`mathAudit\`); 4 claims were only partially true or misattributed and are recorded with the exact verdict in [ch15-16-math-audit-verdicts.md](ch15-16-math-audit-verdicts.md). Highlights: Jacobian constraint algebra corrected ($\\alpha+2\\beta=1$, not $\\alpha=\\beta$); $\\sum\\psi J$ and $\\sum qJ$ conservation families separated; QG balance corrected to $(UL/L)(Q/L)=UQ/L$; $\\rho_0$ restored in $\\Delta PE$, $\\Delta KE$; gradient-ratio and thermal-wind sign fixes; constrained second-variation proof replaces the invalid positive-definiteness inference. Upstream source/reference answers that carry these defects are listed in the audit verdicts.`, "");
L.push("## New-production-line confirmation (Chapters 15–16)", "");
L.push("| Chapter | Questions | Unique IDs | generationType | questionSetVersion | blockIndex | baseQuestionId | Evaluated objective | All new-line |", "|---|---:|---:|---|---|---:|---:|---:|---|");
for (const k of ["chapter15", "chapter16"]) { const x = sel.provenance[k]; L.push(`| ${k.replace("chapter", "")} | ${x.totalQuestions} | ${x.uniqueQuestionIds} | \`${Object.keys(x.generationTypes)[0]}\` | \`${Object.keys(x.questionSetVersions)[0]}\` | ${x.withBlockIndex} | ${x.withBaseQuestionId} | ${x.evaluatedObjectiveQuestions} | ${x.allNewLine ? "YES" : "NO"} |`); }
L.push("", `Both-wrong by chapter: ${JSON.stringify(sel.counts.bothWrongByChapter)}; by kind: ${JSON.stringify(sel.counts.bothWrongByKind)}; base/trap pairs by chapter: ${JSON.stringify(sel.counts.pairsByChapter)}.`, "");
L.push(`Defective trap metadata flagged: **${rows.filter((r) => r.trapDefect).length}** (${rows.filter((r) => r.trapDefect).map((r) => `\`${r.questionId}\``).join(", ") || "none"}). These upstream trap rows say there is no false premise and their reference answer affirms the statement as correct; their generated answer/thinking correctly affirm the statement.`, "");
L.push("Quality gates: deterministic checks (length, source/meta leakage, balanced LaTeX, numbered steps, thermal-wind sign, Jacobian family conditions) → independent LLM referee (`ch15-qa-artifact-review`) → human math audit with corrections listed above. Regenerate report: `node scripts/render-ch15-16-both-wrong-report.js`.", "");
L.push("Artifacts updated:", "", `- \`step 07-answer/section-chunks-review-v1/answers.jsonl\``, `- \`step 08-thinking/section-chunks-review-v1/thinking.jsonl\``, `- \`step 04-knowledge-questions/section-chunks-review-v1/section-questions.jsonl\` (question / referenceAnswer / answer / thinking / status)`, "");
L.push("## Summary", "", "| # | Type | Question ID | Answer | Thinking | Review | Math audit |", "|---|---|---|---:|---:|---|---|");
rows.forEach((r, i) => { L.push(`| ${i + 1} | ${r.artifactType} | \`${r.questionId.split("::").slice(-4).join("::")}\` | ${r.answer.length} | ${r.thinking.length} | ${r.reviewPassed ? "passed" : "check"} | ${r.mathAudit ? "corrected" : "—"} |`); });
L.push("");
rows.forEach((r, i) => {
  L.push(`## ${i + 1}. ${r.artifactType} — \`${r.questionId}\``, "");
  L.push(`**Question:** ${r.question}`, "");
  if (r.trapDefect) L.push(`**Trap metadata defect:** \`${r.trapDefect}\` — upstream trap says there is no false premise; the answer legitimately affirms the statement as correct.`, "");
  if (r.mathAudit) L.push(`**Math audit (${r.mathAudit.fixVersion}):** ${r.mathAudit.note}`, "");
  L.push(`**Triggered by both-wrong questions:** ${r.triggeredByBothWrong.map((t) => `\`${t.questionId}\``).join(", ")}`, "");
  L.push("**Answer:**", "", r.answer, "", "**Thinking:**", "", r.thinking, "", "---", "");
});
fs.writeFileSync("docs/ch15-16-both-wrong-base-trap-answer-thinking.md", L.join("\n") + "\n");
console.log("rendered", rows.length, "rows;", fixed.length, "with mathAudit");

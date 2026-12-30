#!/usr/bin/env node
"use strict";
// Repair the items rejected by the full quality audit (scripts/audit-question-quality.js) using the targeted item repair prompt.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const BOOK = "Introduction to Geophysical Fluid Dynamics", RUN = "section-chunks-review-v1";
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const EVAL_ID = arg("eval-id", "section-ch15-16-block-qa-ds-iter3");
const shop = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);
const innerDir = path.join(shop, "previews", "inner-segments", RUN);
const short = (c) => String(c).split("::").pop();
const str = (v) => String(v == null ? "" : v).trim();
const arr = (v) => Array.isArray(v) ? v : [];
const bl = new Map(readJsonl(path.join(step4, "block-logic.jsonl")).map((b) => [`${short(b.chunkId)}#${b.blockIndex}`, b]));
const textMap = new Map();
for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) { const j = readJson(path.join(innerDir, f), null); for (const s of j?.segments || []) textMap.set(`${short(j.chunkId)}#${s.index}`, s.text || ""); }
const cfg = getRawModel("deepseek-v4.1-flash");
const P = getPrompt("item-quality-repair");
const PSEUDO_TRAP_RE = /^(?:none\b|n\/?a\b|not applicable|no (?:false|real|actual)? ?premise|no correction|nothing)\b/i;
const TRAP_CORRECT_REF_RE = /^(?:the (?:statement|claim|assertion) is (?:correct|true|valid)|this (?:statement|claim) is (?:correct|true|valid))\b/i;
const SOURCE_SCAFFOLD_RE = /\b(according to (?:the )?(?:passage|text|source|section|chunk|block|textbook|excerpt)|the (?:passage|chunk|source|section|block|textbook|excerpt) (?:states|says|explains|mentions|provides|shows)|the source (?:states|says)|the block (?:states|says))\b/i;

async function repairOne(q, ctx, audit) {
  const payload = {
    block_text: textMap.get(ctx.key) || "", small_chain: bl.get(ctx.key)?.smallChain || null,
    item_kind: q.kind === "counterexample" ? "trap_qa" : q.kind,
    questionId: q.questionId, base_question: ctx.base ? { question: ctx.base.question, reference_answer: ctx.base.referenceAnswer || ctx.base.answer || "", assumptions: ctx.base.assumptions || [] } : null,
    current_item: q.kind === "trader" ? null : {
      question: q.question, statement: q.statement, options: q.options || q.assessmentMeta?.options || [],
      correctOptions: q.correctOptions, correctOption: q.correctOption, expectedAnswer: q.expectedAnswer,
      rationale: q.rationale, referenceAnswer: q.referenceAnswer || q.answer, counterexample: q.counterexample, thinking: q.thinking, assumptions: q.assumptions || [],
    },
    audit_defects: audit.defects || [], audit_suggestion: audit.suggested_fix || "",
  };
  const prompt = P.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
  let lastErr = "";
  for (let a = 1; a <= 2; a++) {
    try {
      const raw = await chatCompletion({ ...cfg, temperature: 0.35, maxTokens: 4096, reasoningId: "effort:none" }, prompt, { timeoutMs: 300000, retries: 1 });
      const r = extractJsonFromLLMOutput(raw);
      if (!r || typeof r !== "object") throw new Error("unparseable");
      return r;
    } catch (e) { lastErr = String(e.message || e); }
  }
  throw new Error(lastErr);
}

function applyRepair(q, r) {
  const now = new Date().toISOString();
  const prev = { question: q.question, options: q.options, correctOptions: q.correctOptions, correctOption: q.correctOption, expectedAnswer: q.expectedAnswer, rationale: q.rationale, statement: q.statement, referenceAnswer: q.referenceAnswer };
  if (q.kind === "trueFalse") {
    const stmt = str(r.statement); if (!stmt || /\?/.test(stmt)) throw new Error("bad TF statement");
    if (typeof r.expectedAnswer !== "boolean") throw new Error("TF expectedAnswer not boolean");
    if (str(r.rationale).length < 30) throw new Error("TF rationale too short");
    q.statement = stmt; q.expectedAnswer = r.expectedAnswer; q.question = `Determine whether the following statement is true or false: ${stmt}`;
    q.rationale = str(r.rationale); q.assumptions = arr(r.assumptions).map(str).filter(Boolean);
    q.assessmentMeta = { ...(q.assessmentMeta || {}), statement: stmt, expectedAnswer: r.expectedAnswer };
  } else if (q.kind === "singleChoice") {
    const opts = arr(r.options).map((o) => ({ label: str(o.label).toUpperCase(), text: str(o.text) }));
    if (opts.length !== 4 || opts.some((o) => !o.text) || opts.map((o) => o.label).sort().join("") !== "ABCD") throw new Error("SC options invalid");
    const c = str(r.correctOption).toUpperCase(); if (!opts.some((o) => o.label === c)) throw new Error("SC correct invalid");
    q.question = str(r.question); q.stem = q.question; q.options = opts; q.correctOption = c; q.rationale = str(r.rationale); q.assumptions = arr(r.assumptions).map(str).filter(Boolean);
    q.assessmentMeta = { ...(q.assessmentMeta || {}), stem: q.question, options: opts, correctOption: c };
  } else if (q.kind === "multiChoice") {
    const opts = arr(r.options).map((o) => ({ label: str(o.label).toUpperCase(), text: str(o.text) }));
    if (opts.length !== 4 || opts.some((o) => !o.text) || opts.map((o) => o.label).sort().join("") !== "ABCD") throw new Error("MC options invalid");
    const ks = [...new Set(arr(r.correctOptions).map((x) => str(x).toUpperCase()))].filter((x) => opts.some((o) => o.label === x)).sort();
    if (ks.length < 2 || ks.length > 3) throw new Error(`MC key invalid ${JSON.stringify(ks)}`);
    q.question = str(r.question); q.stem = q.question; q.options = opts; q.correctOptions = ks; q.rationale = str(r.rationale); q.assumptions = arr(r.assumptions).map(str).filter(Boolean);
    q.assessmentMeta = { ...(q.assessmentMeta || {}), stem: q.question, options: opts, correctOptions: ks };
  } else if (q.kind === "counterexample") {
    const stmt = str(r.question); const ce = r.counterexample || {};
    if (!stmt || /\?/.test(stmt) || /^(Explain|Derive|Determine|Which|What|Why|How|Show|Find|Compute|Calculate|Describe|Discuss|State|Prove|Compare|Identify|Write|Evaluate|Justify|Verify)\b/i.test(stmt)) throw new Error("trap question form invalid");
    if (!str(ce.falsePremise) || !str(ce.whyFalse) || !str(ce.expectedCorrection)) throw new Error("trap counterexample incomplete");
    if (PSEUDO_TRAP_RE.test(str(ce.falsePremise)) || /^no correction\b/i.test(str(ce.expectedCorrection))) throw new Error("trap repair produced pseudo-trap metadata (falsePremise None / no correction); redesign as a genuinely false statement");
    if (!str(r.referenceAnswer)) throw new Error("trap reference missing");
    if (TRAP_CORRECT_REF_RE.test(str(r.referenceAnswer)) || TRAP_CORRECT_REF_RE.test(str(r.thinking))) throw new Error("trap repair says the statement is correct; a trap must be false");
    if (SOURCE_SCAFFOLD_RE.test(str(r.referenceAnswer)) || SOURCE_SCAFFOLD_RE.test(str(r.thinking))) throw new Error("trap repair contains source-scaffolding language in referenceAnswer/thinking");
    q.question = stmt; q.referenceAnswer = str(r.referenceAnswer); q.answer = q.referenceAnswer;
    q.counterexample = { flawType: "false_premise", falsePremise: str(ce.falsePremise), whyFalse: str(ce.whyFalse), expectedCorrection: str(ce.expectedCorrection) };
    q.thinking = str(r.thinking); q.assumptions = arr(r.assumptions).map(str).filter(Boolean);
    q.assessmentMeta = { ...(q.assessmentMeta || {}), stem: q.question, options: [], form: "statement" };
  } else if (q.kind === "qa") {
    const question = str(r.question);
    if (!/\?\s*$/.test(question) && !/^(Explain|Derive|Determine|Show|Compute|Calculate|Describe|State|Find|Give|Identify|Compare|Discuss|Analyze|Justify|Prove|Use|Using|Consider|Suppose|Assume|In |For )\b/i.test(question)) throw new Error("qa question form invalid");
    const ref = str(r.reference_answer || r.referenceAnswer || r.answer);
    if (ref.length < 40) throw new Error("qa reference too short");
    if (SOURCE_SCAFFOLD_RE.test(ref)) throw new Error("qa repair contains source-scaffolding language in reference_answer");
    q.question = question; q.stem = question;
    q.referenceAnswer = ref; q.answer = ref;
    q.assumptions = arr(r.assumptions).map(str).filter(Boolean);
    q.assessmentMeta = { ...(q.assessmentMeta || {}), stem: question };
  } else throw new Error(`unsupported kind ${q.kind}`);
  q.repairedPostAnalysis = { ...(q.repairedPostAnalysis || {}), at: now, evalId: EVAL_ID, kind: q.kind, reason: "Full quality audit defect; targeted item repair (item-quality-repair prompt).", auditDefects: (q.repairedPostAnalysis?.auditDefects || []) };
  q.qualityRepair = { at: now, previous: prev, defects: q.kind === "counterexample" ? undefined : undefined };
}

(async () => {
  // Defect source: the full quality audit (default) or the DS post-analysis
  // verdicts (fault question/both). Both feed the same item-repair prompt so the
  // regeneration always follows the current repair-prompt rules (flow fix, not
  // hand edits).
  const SOURCE = arg("source", "quality-audit");
  let audit;
  if (SOURCE === "ds-analysis") {
    audit = readJsonl(path.join(evalDir, "ds-post-analysis.jsonl"))
      .filter((x) => (x.fault === "question" || x.fault === "both") && !x.stale)
      .map((x) => ({
        questionId: x.questionId, valid: false, kind: x.kind,
        defects: [
          ...arr(x.question_audit?.defects).filter((d) => d.severity === "material"),
          ...(x.arbitration?.question_defect ? [{ type: "missing_condition", severity: "material", description: str(x.arbitration.question_defect) }] : []),
          ...((x.arbitration?.corrected_key != null && (x.arbitration?.question_valid === false || JSON.stringify(x.arbitration.corrected_key) !== JSON.stringify(x.evaluatedKey))) ? [{ type: "key_correction", severity: "material", description: `Arbitration corrected key: ${JSON.stringify(x.arbitration.corrected_key)} (evaluated key was ${JSON.stringify(x.evaluatedKey)})` }] : []),
          ...((x.corrected_key !== undefined && x.corrected_key !== null && JSON.stringify(x.corrected_key) !== JSON.stringify(x.evaluatedKey) && (x.question_material_defect === true || x.answer_key_correct === false)) ? [{ type: "key_correction", severity: "material", description: `Correct key ${JSON.stringify(x.corrected_key)} differs from evaluated key ${JSON.stringify(x.evaluatedKey)}` }] : []),
        ],
        reason: [x.question_audit?.reason, x.arbitration?.reason].filter(Boolean).join(" | "),
        suggested_fix: x.arbitration?.suggested_fix || x.question_audit?.suggested_fix || "",
      }));
    console.log(`repair source: ds-post-analysis (${audit.length} defective items)`);
  } else if (SOURCE === "lean-gate") {
    const GATE = arg("gate-id", "ch15-lean-gate-v1");
    const gateFile = path.join(ROOT, BOOK, "earth corpus graphy", "lean-gate", GATE, "lean-verification.jsonl");
    audit = readJsonl(gateFile)
      .filter((x) => x.status === "fail")
      .map((x) => ({
        questionId: x.questionId, valid: false, kind: x.kind,
        defects: arr(x.defects).filter((d) => d.severity === "material").map((d) => ({ type: d.type, description: d.description, severity: "material" })),
        reason: x.reason || "", suggested_fix: x.suggested_fix || "",
      }));
    console.log(`repair source: lean-gate ${GATE} (${audit.length} fail items)`);
  } else {
    // audit_error rows are call failures, not defects — never rewrite a question
    // because its audit call failed; they must be re-audited instead.
    const allInvalid = readJsonl(path.join(evalDir, "question-quality-audit.jsonl")).filter((x) => !x.valid);
    audit = allInvalid.filter((x) => !arr(x.defects).some((d) => d.type === "audit_error"));
    const callFailures = allInvalid.length - audit.length;
    if (callFailures) console.log(`skipping ${callFailures} audit_error rows (call failures must be re-audited, not repaired)`);
  }
  const qs = readJsonl(path.join(step4, "section-questions.jsonl"));
  const results = [];
  for (const a of audit) {
    const q = qs.find((x) => x.questionId === a.questionId);
    if (!q) { results.push({ id: a.questionId, error: "missing q" }); continue; }
    const base = qs.find((x) => x.questionId === q.baseQuestionId);
    try {
      const r = await repairOne(q, { key: `${short(q.chunkId)}#${q.blockIndex}`, base }, a);
      applyRepair(q, r);
      results.push({ id: q.questionId, ok: true, kind: q.kind });
      console.log("REPAIRED", q.questionId.split("::").slice(-3).join("::"), q.kind, q.correctOptions || q.correctOption || q.expectedAnswer || "");
    } catch (e) { results.push({ id: q.questionId, error: String(e.message || e) }); console.error("FAILED", q.questionId, e.message || e); }
  }
  writeJsonlAtomic(path.join(step4, "section-questions.jsonl"), qs);
  for (const f of fs.readdirSync(path.join(step4, "section-questions")).filter((x) => x.endsWith(".json"))) {
    const p = path.join(step4, "section-questions", f); const j = readJson(p, null); if (!j?.items) continue;
    let changed = false; for (let k = 0; k < j.items.length; k++) { const nq = qs.find((y) => y.questionId === j.items[k].questionId); if (nq && nq.qualityRepair) { j.items[k] = nq; changed = true; } }
    if (changed) writeJson(p, j);
  }
  // A repaired trap/base references must not leave stale step07/step08 rows or a
  // stale both-wrong aggregate: previously only section-questions + previews were
  // rewritten, so answer/thinking artifacts kept the old defective text.
  const repairedIds = new Set(qs.filter((q) => q.qualityRepair).map((q) => q.questionId));
  if (repairedIds.size) {
    for (const rel of ["step 07-answer", "step 08-thinking"]) {
      const file = path.join(shop, rel, RUN, rel.includes("answer") ? "answers.jsonl" : "thinking.jsonl");
      if (!fs.existsSync(file)) continue;
      const rows = readJsonl(file);
      let changed = 0;
      for (const row of rows) {
        if (!repairedIds.has(row.questionId)) continue;
        const q = qs.find((x) => x.questionId === row.questionId);
        if (!q) continue;
        if (q.question) row.question = q.question;
        if (q.kind === "counterexample" || q.kind === "qa") {
          if (row.answer !== undefined && q.answer !== undefined) row.answer = q.answer;
          if (q.thinking !== undefined) row.thinking = q.thinking;
          row.qualityRepairAt = new Date().toISOString();
          changed++;
        }
      }
      if (changed) writeJsonlAtomic(file, rows);
      console.log(`synced repaired ${rel} rows: ${changed}`);
    }
    // Keep the targeted both-wrong aggregate (if present) in step with repairs.
    const aggFile = path.join(process.cwd(), "docs", "ch15-16-both-wrong-base-trap-answer-thinking.jsonl");
    if (fs.existsSync(aggFile)) {
      const agg = readJsonl(aggFile);
      let changed = 0;
      for (const row of agg) {
        if (!repairedIds.has(row.questionId)) continue;
        const q = qs.find((x) => x.questionId === row.questionId);
        if (!q) continue;
        row.question = q.question || row.question;
        row.answer = q.answer || ""; row.thinking = q.thinking || "";
        row.mathAudit = { ...(row.mathAudit || {}), note: "Updated by quality-repair", fixedAt: new Date().toISOString(), fixVersion: "quality-repair" };
        changed++;
      }
      if (changed) writeJsonlAtomic(aggFile, agg);
      console.log(`synced repaired aggregate rows: ${changed}`);
    }
  }
  writeChunkPreviews({ book: { bookId: BOOK, outputDir: shop }, runId: RUN });
  writeJson(path.join(evalDir, "quality-repair-summary.json"), { evalId: EVAL_ID, at: new Date().toISOString(), results });
  console.log(JSON.stringify({ repaired: results.filter((r) => r.ok).length, failed: results.filter((r) => r.error).length }));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

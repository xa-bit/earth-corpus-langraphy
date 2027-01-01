"use strict";

/**
 * Stage-2 Qwen wrong-answer confirmation.
 *
 * The DS wrong-answer pass must be clean first (question=0, both=0, stale=0,
 * unclassified=0). Then every Qwen wrong answer is confirmed as an LLM error:
 *   - if the DS clean audit already established item-valid + key-correct for the
 *     same question, reuse that finding (deterministic parsed answer ≠ key);
 *   - otherwise (typically DS answered the item correctly) run an independent
 *     confirmation audit with the source block + Qwen answer.
 * Suspicious question/key defects are returned for another DS optimization loop.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("./store");
const { getRawModel } = require("./config-store");
const { getPrompt } = require("./prompt-registry");
const { chatCompletion } = require("../../core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../../core/classification/server/llm-util");
const {
  evalPaths, snapshotOfRow, buildSourceContext, universalClaims,
} = require("./ds-error-analysis");

const SCHEMA_VERSION = "qwen-wrong-answer-review-v1";
const DEFAULT_MODEL_KEY = "qwen4";
const DEFAULT_RUN_ID = "section-chunks-review-v1";
const sha1 = (s) => crypto.createHash("sha1").update(String(s)).digest("hex");
const str = (v) => String(v == null ? "" : v).trim();
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);

function normAnswer(v, kind) {
  if (kind === "trueFalse") {
    if (v === true || v === "true") return true;
    if (v === false || v === "false") return false;
    return null;
  }
  if (kind === "singleChoice") {
    const m = str(v).toUpperCase().match(/[A-D]/);
    return m ? m[0] : null;
  }
  let a = v;
  if (typeof a === "string") a = a.match(/[A-D]/g) || [];
  if (!Array.isArray(a)) a = arr(a);
  const letters = [...new Set(a.map((x) => str(x).toUpperCase().match(/[A-D]/)?.[0]).filter(Boolean))].sort();
  return letters.length ? letters : null;
}
function answersEqual(a, b, kind) {
  const na = normAnswer(a, kind), nb = normAnswer(b, kind);
  if (na == null || nb == null) return false;
  if (kind === "multiChoice") return JSON.stringify(na) === JSON.stringify(nb);
  return na === nb;
}

function dsGate(dsSummary, dsItems, { dsErrorCount = 0 } = {}) {
  const blockers = [];
  if (!dsSummary) return { clean: false, blockers: ["DS post-analysis has not been run for this evaluation."], dsSummary: null };
  const f = dsSummary.byFault || {};
  for (const k of ["question", "both", "unclassified"]) if ((f[k] || 0) > 0) blockers.push(`${k} ${f[k]} DS wrong answer(s) need optimization before the Qwen pass`);
  if ((dsSummary.staleCount || 0) > 0) blockers.push(`${dsSummary.staleCount} stale/question-changed DS row(s); repair + re-evaluate first`);
  if ((dsSummary.auditIncompleteCount || 0) > 0) blockers.push(`${dsSummary.auditIncompleteCount} incomplete DS audit(s)`);
  if (dsErrorCount > 0) blockers.push(`${dsErrorCount} DS evaluation error row(s) must be re-run before the Qwen pass (they were never graded/audited)`);
  if (dsItems) {
    const nonModel = dsItems.filter((x) => x.needs_manual_review && x.fault !== "model");
    if (nonModel.length) blockers.push(`${nonModel.length} DS row(s) need manual review and are not model errors`);
  }
  return { clean: blockers.length === 0, blockers, dsSummary, dsErrorCount, flaggedArbitrated: dsItems ? dsItems.filter((x) => x.needs_manual_review && x.fault === "model").length : 0 };
}

async function callConfirm(prompt, payload, cfg, maxTokens = 2200) {
  const text = prompt.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
  let lastErr = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (attempt > 1) await new Promise((r) => setTimeout(r, 4000 * attempt));
    try {
      const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens, reasoningId: "effort:none" }, text, { timeoutMs: 300000, retries: 1 });
      const parsed = extractJsonFromLLMOutput(raw);
      if (parsed && typeof parsed === "object") return { parsed, raw };
      lastErr = "unparseable JSON";
    } catch (e) {
      lastErr = String(e.message || e);
      if (!/429|rate/i.test(lastErr)) throw e;
    }
  }
  throw new Error(`Qwen confirmation failed after retries: ${lastErr}`);
}

async function runQwenWrongAnswerReview(options = {}) {
  const outputRoot = options.outputRoot || "/Users/xsc/d/try/book";
  const bookId = options.bookId || "Introduction to Geophysical Fluid Dynamics";
  const evalId = options.evalId;
  if (!evalId) throw new Error("evalId is required");
  const modelKey = options.modelKey || options.model || DEFAULT_MODEL_KEY;
  const concurrency = Math.max(1, Math.min(8, Number(options.concurrency) || 4));
  const force = Boolean(options.force);
  const P = evalPaths(outputRoot, bookId, evalId);
  const cfg0 = readJson(path.join(P.evalDir, "config.json"));
  if (!cfg0) throw new Error(`eval config not found: ${P.evalDir}`);
  const dsSummary = readJson(path.join(P.evalDir, "ds-post-analysis-summary.json"), null);
  let dsItems = [];
  try { dsItems = readJsonl(path.join(P.evalDir, "ds-post-analysis.jsonl")); } catch { /* optional */ }
  const allRows = readJsonl(path.join(P.evalDir, "results.jsonl"));
  const dsErrorCount = allRows.filter((r) => r.modelKey === "deepseek-v4.1-flash" && r.verdict === "error").length;
  const gate = dsGate(dsSummary, dsItems, { dsErrorCount });
  if (!gate.clean) {
    const err = new Error(`DS clean gate failed — Qwen stage is locked until the DS pass has no question defects or missing answers: ${gate.blockers.join("; ")}`);
    err.code = "DS_GATE_BLOCKED"; err.blockers = gate.blockers; throw err;
  }
  let qwenRows = allRows.filter((r) => r.modelKey === modelKey && (r.verdict === "wrong" || r.verdict === "partial"));
  if (options.questionIds?.length) { const s = new Set(options.questionIds); qwenRows = qwenRows.filter((r) => s.has(r.questionId)); }
  const errorCount = allRows.filter((r) => r.modelKey === modelKey && r.verdict === "error").length;
  const questions = readJsonl(path.join(P.step4, "section-questions.jsonl"));
  const qMap = new Map(questions.map((q) => [q.questionId, q]));
  const dsBy = new Map(dsItems.map((x) => [x.questionId, x]));
  const src = buildSourceContext(P.step4, allRows);
  // Qwen wrong answers are audited by the independent DeepSeek referee, not by
  // Qwen itself. (The Qwen tunnel is only needed for the answer-evaluation stage.)
  const auditorKey = options.auditorModel || options.auditor || (modelKey === "deepseek-v4.1-flash" ? modelKey : "deepseek-v4.1-flash");
  const cfg = getRawModel(auditorKey);
  if (!cfg) throw new Error(`auditor model not found in registry: ${auditorKey}`);
  const prompt = getPrompt("qwen-wrong-answer-confirm");
  if (!prompt) throw new Error("prompt missing: qwen-wrong-answer-confirm");
  const promptVersion = sha1(JSON.stringify({
    schema: SCHEMA_VERSION, prompt: prompt.currentText, dsSchema: dsSummary.schemaVersion, dsGeneratedAt: dsSummary.generatedAt, auditorKey,
  })).slice(0, 16);
  const cacheDir = path.join(P.evalDir, "qwen-wrong-answer-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const items = new Array(qwenRows.length);
  let next = 0;

  async function reviewOne(row) {
    const q = qMap.get(row.questionId);
    const dsItem = dsBy.get(row.questionId) || null;
    const stale = !q;
    const base = {
      schemaVersion: SCHEMA_VERSION, evalId, modelKey: modelKey,
      questionId: row.questionId, chunkId: row.chunkId, sectionKey: row.sectionKey, blockIndex: row.blockIndex,
      blockHeading: row.blockHeading, kind: row.kind, variant: row.variant,
      question: row.question, options: row.options || [], expectedKey: row.expectedKey, referenceAnswer: row.referenceAnswer || "",
      modelAnswer: row.modelAnswer, parsedModelAnswer: row.answerParsed, modelReason: row.wrongReason || row.modelReason || "",
      grading: { verdict: row.verdict, score: row.score, reason: row.reason },
      reviewedAt: new Date().toISOString(),
    };
    const parsedDiffers = !answersEqual(row.answerParsed, row.expectedKey, row.kind);
    const reusable = dsItem && dsItem.fault === "model" && dsItem.question_valid === true && dsItem.answer_key_correct === true && !dsItem.stale && !(dsItem.errors || []).length;
    if (reusable) {
      const confirmed = parsedDiffers;
      return {
        ...base, basis: "ds_clean_audit",
        ds_clean_audit: { audited: true, question_valid: true, answer_key_correct: true, fault: "model", answer_audit: dsItem.answer_audit || null },
        llm_error_confirmed: confirmed, item_valid: true, key_correct: true, correct_answer: row.expectedKey,
        qwen_answer_status: confirmed ? "incorrect" : "correct", issue_type: confirmed ? "llm_wrong_answer" : "grading_error",
        reason: confirmed
          ? "DS clean audit already established this item is valid and its key is correct; the deterministic comparison shows Qwen's parsed answer differs from the key, so this Qwen wrong answer is an LLM error."
          : "The DS clean audit says item/key are correct, but deterministic comparison shows Qwen's parsed answer equals the key (grading inconsistency) — needs review.",
        suggested_fix: confirmed ? "" : "Re-check the deterministic verdict for this Qwen row.",
      };
    }
    if (stale) {
      return { ...base, basis: "independent_review", ds_clean_audit: null, llm_error_confirmed: false, item_valid: false, key_correct: false, correct_answer: null, qwen_answer_status: "uncertain", issue_type: "question_defect", reason: "Current question not found in section-questions.jsonl; cannot confirm as LLM error.", suggested_fix: "Restore/regenerate the current item and re-evaluate." };
    }
    const bl = src.blockLogic.get(`${String(row.chunkId || "").split("::").pop()}#${row.blockIndex}`) || null;
    const blockText = src.blockText.get(`${String(row.chunkId || "").split("::").pop()}#${row.blockIndex}`) || "";
    const sourcePayload = { section_key: row.sectionKey, section_title: row.sectionTitle, block_heading: row.blockHeading, block_text: blockText, small_chain: bl?.smallChain || null };
    const universal = universalClaims(row);
    const dsCleanAudit = dsItem ? { audited: true, question_valid: dsItem.question_valid, answer_key_correct: dsItem.answer_key_correct, fault: dsItem.fault, answer_audit: dsItem.answer_audit || null } : null;
    const payload = {
      ...sourcePayload,
      item: { ...snapshotOfRow(row), referenceAnswer: row.referenceAnswer || (q.referenceAnswer || "") },
      model_answer: row.modelAnswer, model_reason: row.wrongReason || row.modelReason || "", parsed_model_answer: row.answerParsed,
      universal_claims: universal, ds_clean_audit: dsCleanAudit,
    };
    const cacheKey = sha1(JSON.stringify({ schema: SCHEMA_VERSION, promptVersion, row, snapshot: snapshotOfRow(row), source: blockText, chain: bl?.smallChain || null, universal, dsCleanAudit }));
    const cacheFile = path.join(cacheDir, `${cacheKey}.json`);
    let out = null;
    if (!force && fs.existsSync(cacheFile)) {
      const hit = readJson(cacheFile, null);
      if (hit && hit.schemaVersion === SCHEMA_VERSION && hit.cacheKey === cacheKey) out = hit;
    }
    if (!out) {
      try {
        const { parsed } = await callConfirm(prompt, payload, cfg);
        let itemValid = parsed.item_valid !== false;
        let keyCorrect = parsed.key_correct !== false;
        let qwenStatus = ["incorrect", "correct", "uncertain"].includes(str(parsed.qwen_answer_status)) ? str(parsed.qwen_answer_status) : "uncertain";
        if (qwenStatus === "uncertain") qwenStatus = parsedDiffers ? "incorrect" : "correct";
        let confirmed = parsed.llm_error_confirmed === true && itemValid && keyCorrect && qwenStatus === "incorrect" && parsedDiffers;
        let issueType = str(parsed.issue_type || (confirmed ? "llm_wrong_answer" : "unclear"));
        let reason = str(parsed.reason || "");
        if (parsed.llm_error_confirmed === true && !confirmed) {
          reason += " [Rejected by deterministic check: an LLM error cannot be confirmed when the item/key is defective, the parsed answer matches the key, or the status is not 'incorrect'.]";
          issueType = !itemValid ? "question_defect" : !keyCorrect ? "key_defect" : !parsedDiffers ? "grading_error" : "unclear";
        }
        out = {
          ...base, basis: "independent_review", ds_clean_audit: dsCleanAudit,
          cacheKey, promptVersion,
          llm_error_confirmed: confirmed, item_valid: itemValid, key_correct: keyCorrect,
          correct_answer: parsed.correct_answer !== undefined ? parsed.correct_answer : (keyCorrect ? row.expectedKey : null),
          qwen_answer_status: qwenStatus, issue_type: issueType, reason, suggested_fix: str(parsed.suggested_fix || ""),
          raw: parsed,
        };
        writeJson(cacheFile, { ...out, raw: parsed });
      } catch (e) {
        out = { ...base, basis: "independent_review", ds_clean_audit: dsCleanAudit, cacheKey, promptVersion, llm_error_confirmed: false, item_valid: null, key_correct: null, correct_answer: null, qwen_answer_status: "uncertain", issue_type: "unclear", reason: `confirmation audit failed: ${String(e.message || e)}`, suggested_fix: "Retry this Qwen row; it cannot be confirmed as an LLM error yet." };
      }
    }
    return out;
  }

  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= qwenRows.length) return;
      const row = qwenRows[i];
      try {
        items[i] = await reviewOne(row);
      } catch (e) {
        items[i] = {
          schemaVersion: SCHEMA_VERSION, evalId, modelKey, questionId: row.questionId, chunkId: row.chunkId, sectionKey: row.sectionKey,
          kind: row.kind, question: row.question, modelAnswer: row.modelAnswer, parsedModelAnswer: row.answerParsed,
          llm_error_confirmed: false, item_valid: null, key_correct: null, qwen_answer_status: "uncertain", issue_type: "unclear",
          basis: "independent_review", reason: String(e.message || e), suggested_fix: "Retry.", reviewedAt: new Date().toISOString(),
        };
      }
      console.log(`[qwen-review] ${i + 1}/${qwenRows.length} ${String(row.questionId).split("::").slice(-2).join("::")} → ${items[i].llm_error_confirmed ? "llm_error confirmed" : "NOT confirmed"} (${items[i].basis})`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, qwenRows.length || 1) }, () => worker()));

  const confirmed = items.filter((x) => x.llm_error_confirmed === true);
  const reused = confirmed.filter((x) => x.basis === "ds_clean_audit").length;
  const independentlyReviewed = items.filter((x) => x.basis === "independent_review").length;
  const flagged = items.filter((x) => x.llm_error_confirmed !== true);
  const unresolvedIds = flagged.map((x) => x.questionId);
  const summary = {
    schemaVersion: SCHEMA_VERSION, evalId, modelKey, auditorKey, generatedAt: new Date().toISOString(),
    stage: "qwen-wrong-answer-confirmation",
    gate: { clean: gate.clean, blockers: gate.blockers, dsByFault: dsSummary.byFault || {}, dsStaleCount: dsSummary.staleCount || 0, dsErrorCount: gate.dsErrorCount || 0, dsFlaggedArbitrated: gate.flaggedArbitrated || 0, dsQuestionIds: dsSummary.questionIds || [] },
    method: "DS clean gate → reuse DS clean audit where it already established item-valid + key-correct → independent Qwen wrong-answer confirmation for the rest; multi-choice exact-set; question/key defects are returned to the DS loop.",
    totalQwenWrong: qwenRows.length, qwenErrorCount: errorCount, confirmedLlmErrors: confirmed.length,
    reusedFromDsCleanAudit: reused, independentlyReviewed, unconfirmed: flagged.length,
    allLlmErrors: qwenRows.length > 0 && flagged.length === 0 && errorCount === 0,
    unresolvedIds, unresolved: flagged.map((x) => ({ questionId: x.questionId, issue_type: x.issue_type, reason: str(x.reason).slice(0, 400), suggested_fix: str(x.suggested_fix).slice(0, 300) })),
    items: items.length,
  };
  writeJsonlAtomic(path.join(P.evalDir, "qwen-wrong-answer-review.jsonl"), items);
  writeJson(path.join(P.evalDir, "qwen-wrong-answer-review-summary.json"), summary);
  const md = markdownReport(summary, items);
  const qcfg = readJson(path.join(P.evalDir, "config.json"), {});
  const qReportDoc = str(qcfg.qwenReportDoc) || "qwen-wrong-answer-review.md";
  const qScopeLine = (qcfg.excludedChapters || []).length
    ? `> Scope: chapter(s) ${qcfg.excludedChapters.join(", ")} (Introduction) excluded from this review; ${qcfg.questionCount || "?"} questions in scope.`
    : "";
  const qmdOut = qScopeLine ? md.replace(/\n\n/, `\n\n${qScopeLine}\n\n`) : md;
  fs.writeFileSync(path.join(P.evalDir, "qwen-wrong-answer-review.md"), qmdOut, "utf8");
  fs.mkdirSync(P.docsDir, { recursive: true });
  fs.writeFileSync(path.join(P.docsDir, qReportDoc), qmdOut, "utf8");
  if (qReportDoc !== "qwen-wrong-answer-review.md") fs.writeFileSync(path.join(P.docsDir, "qwen-wrong-answer-review.md"), qmdOut, "utf8");
  // Manifest / run-state pointer (non-destructive).
  const cfgRunId = str(readJson(path.join(P.evalDir, "config.json"), {}).runId) || DEFAULT_RUN_ID;
  const runDir = path.join(outputRoot, "earth corpus graphy", "runs", cfgRunId);
  for (const fname of ["manifest.json", "run-state.json"]) {
    try {
      const fp = path.join(runDir, fname); const j = readJson(fp, null); if (!j) continue;
      const cur = j.chapter1415BlockEval || {};
      cur.qwenWrongAnswerReview = { schemaVersion: SCHEMA_VERSION, evalId, modelKey, generatedAt: summary.generatedAt, totalQwenWrong: summary.totalQwenWrong, confirmedLlmErrors: summary.confirmedLlmErrors, allLlmErrors: summary.allLlmErrors, unresolvedIds: summary.unresolvedIds };
      j.chapter1415BlockEval = cur; writeJson(fp, j);
    } catch { /* optional */ }
  }
  return { summary, items };
}

function markdownReport(summary, items) {
  const L = [];
  L.push(`# Stage 2 — Qwen4 wrong-answer confirmation (after DS clean gate)`, "");
  L.push(`Eval: \`${summary.evalId}\` · model under review: \`${summary.modelKey}\` · independent auditor: \`${summary.auditorKey}\` · generated: ${summary.generatedAt}`, "");
  L.push(`**Gate:** DS clean = **${summary.gate.clean ? "yes" : "NO"}** (question=${summary.gate.dsByFault.question || 0}, both=${summary.gate.dsByFault.both || 0}, unclassified=${summary.gate.dsByFault.unclassified || 0}, stale=${summary.gate.dsStaleCount}; DS conflicts arbitrated to model: ${summary.gate.dsFlaggedArbitrated}).`, "");
  L.push(`## Result`, "");
  L.push(`- Qwen wrong answers: **${summary.totalQwenWrong}** (error rows: ${summary.qwenErrorCount})`);
  L.push(`- Confirmed LLM errors: **${summary.confirmedLlmErrors}** (reused from DS clean audit: ${summary.reusedFromDsCleanAudit}; independently reviewed: ${summary.independentlyReviewed})`);
  L.push(`- Not confirmed / returned to DS loop: **${summary.unconfirmed}**`);
  L.push(`- All Qwen wrong answers are LLM errors: **${summary.allLlmErrors ? "yes" : "no"}**`, "");
  if (summary.unresolved.length) {
    L.push(`## Items not confirmed as LLM errors`, "");
    for (const u of summary.unresolved) L.push(`- \`${u.questionId}\` — ${u.issue_type}: ${u.reason}${u.suggested_fix ? ` · fix: ${u.suggested_fix}` : ""}`);
    L.push("");
  }
  const sample = items.filter((x) => x.llm_error_confirmed).slice(0, 8);
  if (sample.length) {
    L.push(`## Confirmed LLM errors (first ${sample.length})`, "");
    for (const x of sample) L.push(`- \`${x.questionId}\` — ${x.issue_type} · ${x.basis} · parsed \`${JSON.stringify(x.parsedModelAnswer)}\` vs key \`${JSON.stringify(x.expectedKey)}\` — ${String(x.reason || "").slice(0, 260)}`);
    L.push("");
  }
  return L.join("\n") + "\n";
}

function getQwenWrongAnswerReview({ outputRoot, bookId, evalId }) {
  const P = evalPaths(outputRoot, bookId, evalId);
  const summary = readJson(path.join(P.evalDir, "qwen-wrong-answer-review-summary.json"), null);
  if (!summary) return null;
  const items = readJsonl(path.join(P.evalDir, "qwen-wrong-answer-review.jsonl"));
  return { ...summary, items };
}

module.exports = { SCHEMA_VERSION, DEFAULT_MODEL_KEY, dsGate, runQwenWrongAnswerReview, getQwenWrongAnswerReview };

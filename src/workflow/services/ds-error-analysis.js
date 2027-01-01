"use strict";

/**
 * Formal DS wrong-answer post-analysis (v2).
 *
 * Pipeline per non-correct DeepSeek answer:
 *   step 0 — evaluated-snapshot vs current-item staleness check (deterministic)
 *   step 1 — blind question / answer-key audit (does NOT see the DS answer)
 *   step 2 — independent DS answer audit (does NOT see the project key)
 *   step 3 — deterministic reconciliation: model | question | both | unclassified
 *
 * The two LLM audits are independent calls so that the judge cannot simply
 * rationalise the project's key or the model's answer. Stale rows keep a
 * verdict for the *evaluated snapshot* but are marked `requires_reevaluation`.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("./store");
const { getRawModel } = require("./config-store");
const { getPrompt } = require("./prompt-registry");
const { chatCompletion } = require("../../core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../../core/classification/server/llm-util");

const SCHEMA_VERSION = "ds-post-analysis-v2.3";
const DEFAULT_MODEL_KEY = "deepseek-v4.1-flash";
const DEFAULT_RUN_ID = "section-chunks-review-v1";
const FAULTS = ["model", "question", "both", "unclassified"];

const sha1 = (s) => crypto.createHash("sha1").update(String(s)).digest("hex");
const str = (v) => String(v == null ? "" : v).trim();
const norm = (s) => str(s).replace(/\s+/g, " ");
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const shortChunk = (chunkId) => String(chunkId || "").split("::").pop();
const toBool = (v) => v === true || v === "true" || v === 1 || v === "1";
const uniq = (a) => [...new Set(a)];

function evalPaths(outputRoot, bookId, evalId) {
  const bookRoot = path.join(outputRoot, bookId);
  const evalDir = path.join(bookRoot, "earth corpus graphy", "evaluations", evalId);
  const cfg = readJson(path.join(evalDir, "config.json"), {});
  const runId = str(cfg.runId) || DEFAULT_RUN_ID;
  return {
    bookRoot,
    evalDir,
    runId,
    step4: path.join(bookRoot, "earth corpus graphy-section-review", "step 04-knowledge-questions", runId),
    docsDir: path.join(process.cwd(), "docs"),
  };
}

function stripTfPrefix(q) {
  return str(q).replace(/^Determine whether the following statement is true or false\s*:\s*/i, "");
}

function buildSourceContext(step4, results) {
  const blockLogic = new Map();
  try {
    for (const b of readJsonl(path.join(step4, "block-logic.jsonl"))) blockLogic.set(`${shortChunk(b.chunkId)}#${b.blockIndex}`, b);
  } catch { /* no block logic available */ }
  const blockText = new Map();
  const innerDir = path.join(step4, "..", "..", "previews", "inner-segments", DEFAULT_RUN_ID);
  try {
    for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
      const j = readJson(path.join(innerDir, f), null);
      for (const seg of j?.segments || []) blockText.set(`${shortChunk(j.chunkId)}#${seg.index}`, seg.text || "");
    }
  } catch { /* no inner segments */ }
  return { blockLogic, blockText };
}

// Deterministic attention hints: options (or a true/false statement) asserting
// universal/necessary consequences are exactly the ones whose preconditions the
// stem must state. Injected into every audit payload so the auditors must
// verify each one against the stem's assumptions alone.
const UNIVERSAL_RE = /\b(must|cannot|can't|always|never|only|requires|necessarily|whenever|forces|imply|guarantee|ensures?|best|optimal|least restrictive|most restrictive|prefer(red)?|minim(al|iz\w+)|maxim(al|iz\w+))\b/gi;
function universalClaims(row) {
  const texts = [];
  if (row.kind === "trueFalse") texts.push({ label: "statement", text: stripTfPrefix(row.question) });
  for (const o of arr(row.options)) texts.push({ label: str(o.label).toUpperCase() || "?", text: str(o.text) });
  const out = [];
  for (const t of texts) {
    UNIVERSAL_RE.lastIndex = 0;
    const hits = uniq((t.text.match(UNIVERSAL_RE) || []).map((w) => w.toLowerCase()));
    if (hits.length) out.push({ option: t.label, quantifiers: hits, text: t.text.slice(0, 300) });
  }
  return out;
}

function snapshotOfRow(row) {
  return {
    questionId: row.questionId,
    kind: row.kind,
    variant: row.variant,
    question: row.question,
    statement: row.kind === "trueFalse" ? stripTfPrefix(row.question) : undefined,
    options: row.options || [],
    expected_answer: row.kind === "trueFalse" ? row.expectedKey : undefined,
    correct_option: row.kind === "singleChoice" ? row.expectedKey : undefined,
    correct_options: row.kind === "multiChoice" ? row.expectedKey : undefined,
    expected_key: row.expectedKey,
    referenceAnswer: row.referenceAnswer || "",
    assumptions: row.assumptions || [],
    focusPoint: row.focusPoint || "",
    chainStepIds: row.chainStepIds || [],
  };
}

function keyEquivalent(row, q) {
  if (!q) return false;
  if (row.kind === "trueFalse") return q.expectedAnswer === row.expectedKey;
  const qk = arr(q.correctOptions != null ? q.correctOptions : q.correctOption).map(str).sort();
  const rk = arr(row.expectedKey).map(str).sort();
  return JSON.stringify(qk) === JSON.stringify(rk);
}

function staleFields(row, q) {
  if (!q) return ["missing_current_item"];
  const d = [];
  if (norm(q.question) !== norm(row.question)) d.push("question");
  if (JSON.stringify(q.assessmentMeta?.options || q.options || []) !== JSON.stringify(row.options || [])) d.push("options");
  if (!keyEquivalent(row, q)) d.push("key");
  return d;
}

function normalizeQuestionAudit(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const validRaw = x.question_valid ?? x.questionValid;
  const keyRaw = x.answer_key_correct ?? x.answerKeyCorrect;
  if (validRaw === undefined || keyRaw === undefined) return null;
  const defects = (Array.isArray(x.defects) ? x.defects : []).map((d) => ({
    type: str(d?.type || d?.kind || "other"),
    severity: str(d?.severity || "material").toLowerCase() === "minor" ? "minor" : "material",
    description: str(d?.description || d?.detail || d?.reason || d),
  })).filter((d) => d.description);
  return {
    question_valid: toBool(validRaw),
    answer_key_correct: toBool(keyRaw),
    defects,
    corrected_key: x.corrected_key !== undefined ? x.corrected_key : (x.correctedKey !== undefined ? x.correctedKey : null),
    confidence: str(x.confidence || "medium").toLowerCase(),
    reason: str(x.reason),
    suggested_fix: str(x.suggested_fix || x.suggestedFix),
  };
}

function normalizeAnswerAudit(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const status = str(x.model_answer_status || x.modelAnswerStatus || x.status).toLowerCase();
  if (!["correct", "incorrect", "defensible"].includes(status)) return null;
  return {
    model_answer_status: status,
    defensible_reading: toBool(x.defensible_reading ?? x.defensibleReading) || status === "defensible",
    model_errors: arr(x.model_errors || x.modelErrors).map(str).filter(Boolean),
    correct_answer_from_source: x.correct_answer_from_source !== undefined ? x.correct_answer_from_source : (x.correctAnswerFromSource !== undefined ? x.correctAnswerFromSource : null),
    per_option_truth: Array.isArray(x.per_option_truth) ? x.per_option_truth.map((o) => ({ option: str(o?.option || o?.label).toUpperCase(), verdict: str(o?.verdict || o?.truth).toLowerCase(), reason: str(o?.reason || "") })).filter((o) => o.option) : [],
    auditor_true_options: x.auditor_true_options !== undefined ? x.auditor_true_options : (x.auditorTrueOptions !== undefined ? x.auditorTrueOptions : null),
    reasoning_conclusion: str(x.reasoning_conclusion || x.reasoningConclusion || ""),
    reasoning_consistent: typeof x.reasoning_consistent === "boolean" ? x.reasoning_consistent : (typeof x.reasoningConsistent === "boolean" ? x.reasoningConsistent : null),
    confidence: str(x.confidence || "medium").toLowerCase(),
    reason: str(x.reason),
  };
}

function normalizeCritic(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  if (x.material_defect_found === undefined && x.materialDefectFound === undefined) return null;
  const defects = (Array.isArray(x.defects) ? x.defects : []).map((d) => ({
    type: str(d?.type || d?.kind || "other"),
    severity: str(d?.severity || "material").toLowerCase() === "minor" ? "minor" : "material",
    description: str(d?.description || d?.detail || d?.reason || d),
  })).filter((d) => d.description);
  return {
    material_defect_found: toBool(x.material_defect_found ?? x.materialDefectFound),
    defects,
    corrected_key: x.corrected_key !== undefined ? x.corrected_key : (x.correctedKey !== undefined ? x.correctedKey : null),
    confidence: str(x.confidence || "medium").toLowerCase(),
    reason: str(x.reason),
    suggested_fix: str(x.suggested_fix || x.suggestedFix),
  };
}

function normalizeArbitration(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const validRaw = x.question_valid ?? x.questionValid;
  const status = str(x.ds_answer_status || x.dsAnswerStatus || x.model_answer_status).toLowerCase();
  if (validRaw === undefined || !["correct", "incorrect", "defensible"].includes(status)) return null;
  const ca = x.correct_answer !== undefined ? x.correct_answer : (x.correctAnswer !== undefined ? x.correctAnswer : null);
  return {
    correct_answer: ca,
    question_valid: toBool(validRaw),
    question_defect: str(x.question_defect || x.questionDefect || ""),
    ds_answer_status: status,
    corrected_key: x.corrected_key !== undefined ? x.corrected_key : (x.correctedKey !== undefined ? x.correctedKey : null),
    confidence: str(x.confidence || "medium").toLowerCase(),
    reason: str(x.reason),
    suggested_fix: str(x.suggested_fix || x.suggestedFix),
  };
}

function answerValue(v, kind) {
  if (kind === "trueFalse") {
    if (v === true || v === "true" || v === "True" || v === "TRUE") return true;
    if (v === false || v === "false" || v === "False" || v === "FALSE") return false;
    return null;
  }
  if (kind === "multiChoice") return arr(v).map((x) => str(x).toUpperCase()).filter(Boolean).sort();
  if (kind === "singleChoice") return str(v).toUpperCase();
  return v;
}

function answersEqual(a, b, kind) {
  const av = answerValue(a, kind), bv = answerValue(b, kind);
  if (av == null || bv == null) return false;
  if (Array.isArray(av) || Array.isArray(bv)) return JSON.stringify(arr(av).slice().sort()) === JSON.stringify(arr(bv).slice().sort());
  return av === bv;
}

function auditConsistency({ qa, aa, critic, row }) {
  const issues = [];
  const parsed = row.answerParsed;
  if (aa) {
    const ca = aa.correct_answer_from_source;
    if (ca !== null && ca !== undefined) {
      const agrees = answersEqual(ca, parsed, row.kind);
      if (aa.model_answer_status === "correct" && !agrees) issues.push(`answer audit says correct, but its correct_answer_from_source ${JSON.stringify(ca)} != parsed model answer ${JSON.stringify(parsed)}`);
      if (aa.model_answer_status === "incorrect" && agrees) issues.push(`answer audit says incorrect, but its correct_answer_from_source ${JSON.stringify(ca)} equals parsed model answer ${JSON.stringify(parsed)}`);
    }
    if (qa && qa.question_valid && qa.answer_key_correct && ca !== null && ca !== undefined && !answersEqual(ca, row.expectedKey, row.kind)) {
      issues.push(`question audit says key valid, but answer audit's answer ${JSON.stringify(ca)} != evaluated key ${JSON.stringify(row.expectedKey)}`);
    }
    if (qa && qa.corrected_key !== null && qa.corrected_key !== undefined && ca !== null && ca !== undefined && !answersEqual(qa.corrected_key, ca, row.kind)) {
      issues.push(`question audit corrected_key ${JSON.stringify(qa.corrected_key)} != answer audit answer ${JSON.stringify(ca)}`);
    }
    if (critic && critic.material_defect_found && critic.corrected_key !== null && critic.corrected_key !== undefined && ca !== null && ca !== undefined && !answersEqual(critic.corrected_key, ca, row.kind)) {
      issues.push(`critic corrected_key ${JSON.stringify(critic.corrected_key)} != answer audit answer ${JSON.stringify(ca)}`);
    }
  }
  return issues;
}

function rowKind(expectedKey) { return typeof expectedKey === "boolean" ? "trueFalse" : Array.isArray(expectedKey) ? "multiChoice" : "singleChoice"; }

function combineVerdict(qa, aa, stale, critic = null, arbitration = null, { criticAttempted = false, arbitrationAttempted = false, needArb = false, auditConflicts = [], modelAnswer = null, expectedKey = null, kind = null } = {}) {
  const qaMaterial = Boolean(qa) && (qa.question_valid === false || qa.answer_key_correct === false || (qa.defects || []).some((d) => d.severity === "material"));
  const criticMaterial = Boolean(critic) && critic.material_defect_found === true;
  // The arbitration's own corrective key is authoritative when present. Do NOT trust
  // arbitration.ds_answer_status blindly: recompute it from correct_answer vs the
  // parsed model answer. Otherwise an inconsistent arbitration can turn a plain
  // model error into a phantom "question / grading mismatch" (or vice versa).
  const hasArbAnswer = Boolean(arbitration) && arbitration.correct_answer !== undefined && arbitration.correct_answer !== null;
  const arbKeyCorrect = hasArbAnswer && expectedKey !== null && expectedKey !== undefined
    ? answersEqual(arbitration.correct_answer, expectedKey, kind || rowKind(expectedKey)) : null;
  const arbDsStatus = hasArbAnswer && modelAnswer !== null && modelAnswer !== undefined
    ? (answersEqual(arbitration.correct_answer, modelAnswer, kind || rowKind(expectedKey)) ? "correct" : "incorrect") : null;
  const arbInvalid = Boolean(arbitration) && (arbitration.question_valid === false || Boolean(arbitration.question_defect));
  // Key correction: arbitration's correct answer differs from the evaluated key.
  const arbKeyDefect = arbKeyCorrect === false;
  // The arbitration sees both first-pass audits, the critic and the model answer,
  // so when it explicitly rules the item valid (no question_defect, key unchanged), its verdict
  // overrides a sticky first-pass material flag; the override is recorded in `why`.
  const arbOverruledAudit = Boolean(arbitration) && !arbInvalid && !arbKeyDefect && (qaMaterial || criticMaterial);
  const qdef = arbitration ? (arbInvalid || arbKeyDefect) : (qaMaterial || criticMaterial);
  const dsStatus = arbitration ? (arbDsStatus || arbitration.ds_answer_status) : (aa?.model_answer_status || null);
  let fault = "unclassified", subtype = "", why = "";
  // A failed or missing critical audit step is NEVER treated as a pass.
  if (criticAttempted && !critic) {
    return { fault: "unclassified", subtype: "audit_incomplete_critic", why: "The adversarial critic call failed (e.g. rate limit); the item cannot be treated as validated. Re-run required.", question_material_defect: null, question_valid: null, answer_key_correct: null, corrected_key: null, ds_answer_status: dsStatus, confidence: "low", needs_manual_review: true, requires_reevaluation: stale.length > 0, audit_conflicts: auditConflicts };
  }
  if (needArb && arbitrationAttempted && !arbitration) {
    return { fault: "unclassified", subtype: "audit_incomplete_arbitration", why: "Arbitration was required (audits disagree or a defect/grading conflict exists) but the call failed; no verdict may be recorded. Re-run required.", question_material_defect: null, question_valid: qa?.question_valid ?? null, answer_key_correct: qa?.answer_key_correct ?? null, corrected_key: null, ds_answer_status: dsStatus, confidence: "low", needs_manual_review: true, requires_reevaluation: stale.length > 0, audit_conflicts: auditConflicts };
  }
  if (auditConflicts.length && !arbitration) {
    return { fault: "unclassified", subtype: "audit_conflict_needs_review", why: `Audit stages conflict and no arbitration ruled: ${auditConflicts.join("; ")}`, question_material_defect: null, question_valid: qa?.question_valid ?? null, answer_key_correct: qa?.answer_key_correct ?? null, corrected_key: null, ds_answer_status: dsStatus, confidence: "low", needs_manual_review: true, requires_reevaluation: stale.length > 0, audit_conflicts: auditConflicts };
  }
  if (!qa || !aa || !dsStatus) {
    why = "Audit output missing or unparseable; manual review required.";
  } else if (qdef && dsStatus === "incorrect") {
    fault = "both"; subtype = "question_defect_and_model_error";
    why = "The item/key has a material defect AND the DS answer is independently incorrect.";
  } else if (qdef) {
    fault = "question"; subtype = (arbitration?.question_defect || arbKeyDefect) ? "key_or_question_defect" : (criticMaterial ? "critic_found_question_defect" : (qaMaterial ? "question_defect" : "key_or_question_defect"));
    why = arbKeyDefect
      ? `The arbitration's correct answer ${JSON.stringify(arbitration.correct_answer)} differs from the evaluated key ${JSON.stringify(expectedKey)}: key correction required (DS answer ${dsStatus}).`
      : "The item/key has a material defect; the DS answer is correct or defensible under the literal text.";
  } else if (dsStatus === "incorrect") {
    const reasoningMapping = auditConflicts.some((c) => /reasoning conclusion does not map/.test(c));
    fault = "model"; subtype = arbOverruledAudit ? "model_only_arbiter_overruled_audit" : (reasoningMapping ? "model_reasoning_answer_mismatch" : "model_only");
    why = arbOverruledAudit
      ? `The first-pass audit/critic flagged a material question issue, but the arbitration (which sees both audits, the critic and the model answer) explicitly ruled the item valid and the DS answer incorrect: ${str(arbitration?.reason || "").slice(0, 400)}`
      : "The item is valid and its key is correct; the DS answer is independently incorrect.";
  } else if (dsStatus === "correct") {
    fault = "question"; subtype = "grading_or_key_mismatch";
    why = "After arbitration the DS answer is correct although the recorded key comparison marked it wrong — the key/grading needs review.";
  } else {
    fault = "question"; subtype = "defensible_reading";
    why = "The DS answer is a defensible reading of the item; the question wording/assumption needs tightening.";
  }
  const confs = [qa?.confidence, aa?.confidence, critic?.confidence, arbitration?.confidence].filter(Boolean);
  const conf = confs.includes("low") ? "low" : confs.includes("medium") ? "medium" : "high";
  // Cross-stage conflicts are always surfaced for human review even when the
  // arbitration made a final call — the ruling must be checkable against them.
  const needsReview = fault === "unclassified" || conf === "low" || auditConflicts.length > 0 || arbOverruledAudit;
  return {
    fault,
    subtype,
    why,
    question_material_defect: qdef,
    question_valid: arbitration ? arbitration.question_valid : (qa?.question_valid ?? null),
    answer_key_correct: arbitration ? (arbKeyCorrect === null ? (qa?.answer_key_correct ?? null) : arbKeyCorrect) : (qa?.answer_key_correct ?? null),
    corrected_key: arbitration?.corrected_key ?? arbitration?.correct_answer ?? qa?.corrected_key ?? critic?.corrected_key ?? null,
    ds_answer_status: dsStatus,
    confidence: conf,
    needs_manual_review: needsReview,
    requires_reevaluation: stale.length > 0,
    audit_conflicts: auditConflicts,
  };
}

async function callAuditJson(promptId, payload, cfg, { maxTokens = 2600 } = {}) {
  const prompt = getPrompt(promptId);
  if (!prompt) throw new Error(`prompt not found: ${promptId}`);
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
  throw new Error(`audit call failed after retries: ${lastErr}`);
}

async function analyzeOne({ row, q, src, cfg, force, cacheDir, promptVersion }) {
  const stale = staleFields(row, q);
  const snapshot = snapshotOfRow(row);
  const short = shortChunk(row.chunkId);
  const bl = src.blockLogic.get(`${short}#${row.blockIndex}`) || null;
  const blockText = src.blockText.get(`${short}#${row.blockIndex}`) || "";
  const cacheKey = sha1(JSON.stringify({ schema: SCHEMA_VERSION, promptVersion, row, snapshot, source: blockText, chain: bl?.smallChain, stale }));
  const cacheFile = path.join(cacheDir, `${cacheKey}.json`);
  if (!force && fs.existsSync(cacheFile)) {
    const hit = readJson(cacheFile, null);
    if (hit && hit.schemaVersion === SCHEMA_VERSION && !((hit.errors || []).length) && !(hit.fault === "unclassified" && String(hit.subtype || "").startsWith("audit_incomplete"))) {
      // Recompute the verdict from the cached audits with the CURRENT combine logic.
      // This keeps cached analyses coherent after workflow fixes without re-calling models.
      // A wrong model answer SHOULD differ from the arbitration's correct
      // answer; only a status/answer contradiction is a real conflict. Drop the
      // old false-positive string and recompute consistency from the fields.
      const conflicts = (hit.audit_conflicts || []).filter((c) => !/^arbitration correct answer .* differs from the DS answer it called (?:incorrect|correct)$/.test(c) && !/^arbitration corrected key .* differs from the evaluated key/.test(c));
      if (hit.arbitration && hit.arbitration.correct_answer !== undefined && hit.arbitration.correct_answer !== null) {
        const arbEqModel = answersEqual(hit.arbitration.correct_answer, row.answerParsed, row.kind);
        const arbStatus = str(hit.arbitration.ds_answer_status || (arbEqModel ? "correct" : "incorrect"));
        if (arbStatus === "correct" && !arbEqModel) conflicts.push(`arbitration called the DS answer correct but its correct answer ${JSON.stringify(hit.arbitration.correct_answer)} differs from the parsed DS answer ${JSON.stringify(row.answerParsed)}`);
        if (arbStatus === "incorrect" && arbEqModel) conflicts.push(`arbitration called the DS answer incorrect but its correct answer ${JSON.stringify(hit.arbitration.correct_answer)} equals the parsed DS answer ${JSON.stringify(row.answerParsed)}`);
        if (!answersEqual(hit.arbitration.correct_answer, row.expectedKey, row.kind)) conflicts.push(`arbitration corrected key ${JSON.stringify(hit.arbitration.correct_answer)} differs from the evaluated key ${JSON.stringify(row.expectedKey)}`);
      }
      const reVerdict = combineVerdict(hit.question_audit, hit.answer_audit, hit.stale, hit.question_critic, hit.arbitration, {
        criticAttempted: hit.critic_attempted, arbitrationAttempted: hit.arbitration_attempted, needArb: hit.arbitration_triggered, auditConflicts: conflicts, modelAnswer: row.answerParsed, expectedKey: row.expectedKey, kind: row.kind,
      });
      const re = { ...hit, ...reVerdict, audit_conflicts: reVerdict.audit_conflicts || conflicts };
      try { writeJson(cacheFile, { ...re, raw: hit.raw }); } catch {}
      return re;
    }
  }
  const sourcePayload = {
    section_key: row.sectionKey,
    section_title: row.sectionTitle,
    block_heading: row.blockHeading,
    block_text: blockText,
    small_chain: bl?.smallChain || null,
  };
  const universal = universalClaims(row);
  const qPayload = { ...sourcePayload, item: snapshot, item_kind: row.kind, universal_claims: universal };
  const aPayload = {
    ...sourcePayload,
    item: { ...snapshot, referenceAnswer: undefined, expected_answer: undefined, correct_option: undefined, correct_options: undefined, expected_key: undefined },
    model_answer: row.modelAnswer,
    model_reason: (row.wrongReason || row.modelReason || ""),
    parsed_model_answer: row.answerParsed,
    universal_claims: universal,
  };
  let qaRaw = null, aaRaw = null, criticRaw = null, arbRaw = null, reappraisalRaw = null;
  let qa = null, aa = null, critic = null, arbitration = null, reappraisal = null;
  let criticAttempted = false, arbitrationAttempted = false;
  const errors = [];
  const [qRes, aRes] = await Promise.allSettled([
    callAuditJson("ds-question-audit", qPayload, cfg, { maxTokens: 2600 }),
    callAuditJson("ds-answer-audit", aPayload, cfg, { maxTokens: 2200 }),
  ]);
  if (qRes.status === "fulfilled") { qaRaw = qRes.value.raw; qa = normalizeQuestionAudit(qRes.value.parsed); if (!qa) errors.push("question audit schema invalid"); }
  else errors.push(`question audit failed: ${String(qRes.reason?.message || qRes.reason)}`);
  if (aRes.status === "fulfilled") { aaRaw = aRes.value.raw; aa = normalizeAnswerAudit(aRes.value.parsed); if (!aa) errors.push("answer audit schema invalid"); }
  else errors.push(`answer audit failed: ${String(aRes.reason?.message || aRes.reason)}`);

  // step 1b — adversarial critic only when the first question audit says valid
  if (qa && qa.question_valid === true) {
    criticAttempted = true;
    try {
      const cRes = await callAuditJson("ds-question-critic", { ...sourcePayload, item: snapshot, item_kind: row.kind, universal_claims: universal, first_pass_audit: qa }, cfg, { maxTokens: 2200 });
      criticRaw = cRes.raw; critic = normalizeCritic(cRes.parsed);
      if (!critic) errors.push("question critic schema invalid");
    } catch (e) { errors.push(`question critic failed: ${String(e.message || e)}`); }
  }

  // step 3 — arbitration when audits disagree, a defect exists, or the key verdict conflicts with the answer audit
  let consistencyIssues = auditConsistency({ qa, aa, critic, row });
  const qdef = Boolean(qa) && (qa.question_valid === false || qa.answer_key_correct === false || (qa.defects || []).some((d) => d.severity === "material")) || Boolean(critic?.material_defect_found);

  // Cross-stage conflicts that must not be flattened into a single verdict.
  const auditConflicts = [];
  if (qa && aa && qa.question_valid === true && qa.answer_key_correct === true && aa.model_answer_status === "correct" && row.grading && row.grading.verdict === "wrong") {
    auditConflicts.push("answer audit says the DS answer is correct while the deterministic key comparison graded it wrong");
  }
  if (aa && aa.correct_answer_from_source != null && aa.model_answer_status === "incorrect" && !answersEqual(aa.correct_answer_from_source, row.expectedKey, row.kind)) {
    auditConflicts.push(`answer auditor's independent true set ${JSON.stringify(aa.correct_answer_from_source)} differs from the evaluated key ${JSON.stringify(row.expectedKey)}`);
  }
  if (aa && aa.reasoning_consistent === false) {
    auditConflicts.push("DS reasoning conclusion does not map onto the option it parsed (option-mapping mismatch)");
  }
  const needArb = Boolean(qa && aa) && (consistencyIssues.length > 0 || qdef || auditConflicts.length > 0 || (qa.question_valid === true && aa.model_answer_status !== "incorrect"));
  if (needArb) {
    arbitrationAttempted = true;
    try {
      const aPayload2 = {
        ...sourcePayload,
        item: snapshot,
        parsed_model_answer: row.answerParsed,
        first_pass_question_audit: qa,
        first_pass_answer_audit: aa,
        audit_conflicts: auditConflicts,
        question_critic: critic,
        disagreement: consistencyIssues.length ? consistencyIssues.join(" | ") : (qdef ? "First-pass audits find a material question/key defect." : "Answer audit does not mark the DS answer incorrect although the deterministic key comparison did."),
      };
      const rRes = await callAuditJson("ds-arbitration", aPayload2, cfg, { maxTokens: 2600 });
      arbRaw = rRes.raw; arbitration = normalizeArbitration(rRes.parsed);
      if (!arbitration) errors.push("arbitration schema invalid");
      else {
        // record any remaining inconsistency between the arbiter's own correct answer and the parsed model answer;
        // combineVerdict recomputes ds_answer_status from correct_answer so the record stays coherent.
        if (arbitration.correct_answer != null) {
          const arbEqModel = answersEqual(arbitration.correct_answer, row.answerParsed, row.kind);
          const arbStatus = str(arbitration.ds_answer_status || (arbEqModel ? "correct" : "incorrect"));
          if (arbStatus === "correct" && !arbEqModel) auditConflicts.push(`arbitration called the DS answer correct but its correct answer ${JSON.stringify(arbitration.correct_answer)} differs from the parsed DS answer ${JSON.stringify(row.answerParsed)}`);
          if (arbStatus === "incorrect" && arbEqModel) auditConflicts.push(`arbitration called the DS answer incorrect but its correct answer ${JSON.stringify(arbitration.correct_answer)} equals the parsed DS answer ${JSON.stringify(row.answerParsed)}`);
          if (!answersEqual(arbitration.correct_answer, row.expectedKey, row.kind)) auditConflicts.push(`arbitration corrected key ${JSON.stringify(arbitration.correct_answer)} differs from the evaluated key ${JSON.stringify(row.expectedKey)}`);
        }
      }
    } catch (e) { errors.push(`arbitration failed: ${String(e.message || e)}`); }
  }
  // Second key reappraisal: if the arbitration overrules a clean first-pass audit
  // AND a clean adversarial critic, the key-defect call must be independently
  // re-checked before it can invalidate an item (prevents a single erroneous
  // derivation—e.g. rate subtraction or a composed-scheme order claim—from
  // being recorded as a question defect).
  if (arbitration && qa && critic && qa.question_valid === true && qa.answer_key_correct === true && !(qa.defects || []).some((d) => d.severity === "material") && !critic.material_defect_found && !(critic.defects || []).some((d) => d.severity === "material")) {
    const arbKeyDefect = arbitration.question_valid === false || Boolean(arbitration.question_defect) || (arbitration.correct_answer != null && !answersEqual(arbitration.correct_answer, row.expectedKey, row.kind));
    if (arbKeyDefect) {
      try {
        const rpPayload = {
          ...sourcePayload, item: snapshot, parsed_model_answer: row.answerParsed,
          first_pass_question_audit: qa, first_pass_answer_audit: aa, question_critic: critic,
          first_arbitration: arbitration, audit_conflicts: auditConflicts,
          disagreement: "First-pass question audit and adversarial critic both validate the item/key; the first arbitration rejects the key or declares a material defect. Independently re-check that decisive call.",
        };
        const rpRes = await callAuditJson("ds-key-reappraisal", rpPayload, cfg, { maxTokens: 3000 });
        reappraisalRaw = rpRes.raw; reappraisal = normalizeArbitration(rpRes.parsed);
        if (!reappraisal) errors.push("key reappraisal schema invalid");
        else {
          arbitration = { ...reappraisal, reappraisal: true };
          // drop conflicts that only reflected the first arbitration's rejected key
          for (let i = auditConflicts.length - 1; i >= 0; i--) if (/^arbitration /.test(auditConflicts[i])) auditConflicts.splice(i, 1);
          if (arbitration.correct_answer != null && !answersEqual(arbitration.correct_answer, row.expectedKey, row.kind)) auditConflicts.push(`reappraisal corrected key ${JSON.stringify(arbitration.correct_answer)} differs from the evaluated key ${JSON.stringify(row.expectedKey)}`);
        }
      } catch (e) { errors.push(`key reappraisal failed: ${String(e.message || e)}`); }
    }
  }
  const verdict = combineVerdict(qa, aa, stale, critic, arbitration, { criticAttempted, arbitrationAttempted, needArb, auditConflicts, modelAnswer: row.answerParsed, expectedKey: row.expectedKey, kind: row.kind });
  const out = {
    schemaVersion: SCHEMA_VERSION,
    questionId: row.questionId, chunkId: row.chunkId, sectionKey: row.sectionKey, blockIndex: row.blockIndex, blockHeading: row.blockHeading,
    kind: row.kind, variant: row.variant, question: row.question, options: row.options || [], evaluatedKey: row.expectedKey,
    referenceAnswer: row.referenceAnswer, modelAnswer: row.modelAnswer, modelReason: (row.wrongReason || row.modelReason || ""),
    answerParsed: row.answerParsed !== undefined ? row.answerParsed : null,
    consistencyError: row.consistencyError || null,
    reasoningConclusion: row.reasoningConclusion !== undefined ? row.reasoningConclusion : null,
    reasonAnswerInconsistency: row.reasonAnswerInconsistency === true,
    reasonAnswerCheck: row.reasonAnswerCheck || "",
    reasonMissing: !row.wrongReason,
    optionTruth: row.optionTruth || null,
    grading: { verdict: row.verdict, score: row.score, reason: row.reason },
    evaluated_snapshot: snapshot, stale_fields: stale, stale: stale.length > 0,
    current_item: q ? { question: q.question, options: q.assessmentMeta?.options || q.options || [], key: q.kind === "trueFalse" ? q.expectedAnswer : (q.correctOptions || q.correctOption || null), rationale: q.rationale || "" } : null,
    question_audit: qa, question_critic: critic, answer_audit: aa, arbitration, key_reappraisal: reappraisal,
    arbitration_triggered: needArb, audit_consistency_issues: consistencyIssues,
    critic_attempted: criticAttempted, arbitration_attempted: arbitrationAttempted,
    audit_conflicts: verdict.audit_conflicts || [],
    promptVersion,
    ...verdict, errors, cacheKey, analyzedAt: new Date().toISOString(),
  };
  fs.mkdirSync(cacheDir, { recursive: true });
  writeJson(cacheFile, { ...out, raw: { question_audit: qaRaw, answer_audit: aaRaw, question_critic: criticRaw, arbitration: arbRaw, key_reappraisal: reappraisalRaw } });
  return out;
}

function markdownReport({ evalId, modelKey, summary, items, generatedAt }) {
  const L = [];
  L.push(`# DeepSeek Wrong-Answer Post-Analysis — ${evalId}`, "");
  L.push(`Generated: ${generatedAt} · DS model: \`${modelKey}\` · schema: \`${SCHEMA_VERSION}\``, "");
  L.push("## Method (multi-step post-analysis)", "");
  L.push("1. **Snapshot/value audit** — every evaluated row is compared with the current question source (`question`, `options`, `key`); a stale row is flagged `requires_reevaluation` and is never silently attributed to the model as if it were current.");
  L.push("2. **Blind question audit** — the auditor solves the **evaluated snapshot** from the exact source block, checks every option/statement, key completeness, missing constants/conditions, undefined symbols and boundary cases, and applies the stem-precondition rule: every option must be literally true under exactly the assumptions written in the public stem (universal_claims hints force the check; block context never supplies a precondition the stem omits); it does **not** see the DeepSeek answer.");
  L.push("2b. **Adversarial question critic** — when the first pass calls an item valid, a second strict pass runs a counterexample-state probe (construct a state satisfying all and only the stem\'s assumptions in which a keyed option fails or a non-keyed option holds), then checks constants dropped by options, extra true options, boundary values in inclusive CFL ranges, approximate source relations turned into exact equivalence, block-scope gaps.");
  L.push("3. **Independent DS answer audit + arbitration** — a second call solves the item from the literal text without seeing the project key and compares the **parsed model answer**; when the two audits disagree, a key/answer inconsistency exists, or a defect was found, an arbitration pass sees everything and issues the final ruling.");
  L.push("4. **Deterministic reconciliation** — question defect + DS incorrect → **both**; question defect + DS correct/defensible → **question**; valid item + DS incorrect → **model**; DS correct while marked wrong → **question (key/grading)**.");
  L.push("", "## Verdict summary", "");
  L.push("| fault | count |", "|---|---:|");
  for (const f of FAULTS) L.push(`| ${f} | ${summary.byFault[f] || 0} |`);
  L.push("", `Non-correct DS answers analysed: **${summary.analyzed}/${summary.totalNonCorrect}**. Stale evaluated snapshots: **${summary.staleCount}** → ${summary.staleQuestionIds.length ? summary.staleQuestionIds.map((x) => `\`${x}\``).join(", ") : "none"}. Needs manual review: **${(summary.needsManualReview || []).length}**; rows with recorded cross-stage conflicts: **${summary.conflictCount ?? 0}**; audit-incomplete (failed calls): **${summary.auditIncompleteCount ?? 0}**.`);
  L.push("", "A call failure is never treated as a pass: failed critic/arbitration → `audit_incomplete` (unclassified, needs re-run). Cross-stage conflicts (audit says DS correct while key comparison says wrong, answer auditor's true set differs from the key, reasoning-to-option mismatch) are preserved in `audit_conflicts` and flagged `needs_manual_review` even when arbitration makes a final ruling.");
  L.push("| kind | non-correct | model | question | both | unclassified |", "|---|---:|---:|---:|---:|---:|");
  for (const k of Object.keys(summary.byKind)) {
    const x = summary.byKind[k];
    L.push(`| ${k} | ${x.total} | ${x.model} | ${x.question} | ${x.both} | ${x.unclassified} |`);
  }
  L.push("");

  const ordered = items.slice().sort((a, b) => String(a.questionId).localeCompare(String(b.questionId)));
  const qFlagged = ordered.filter((x) => x.fault === "question" || x.fault === "both");
  if (qFlagged.length) {
    L.push("## Items flagged as question/key faults (quick index)", "");
    for (const x of qFlagged) L.push(`- \`${x.questionId}\` — **${x.fault}**${x.subtype ? ` (${x.subtype})` : ""}`);
    L.push("");
  }

  L.push("## Per-item review (all non-correct DS answers)", "");
  L.push("Each item below shows: **1. the evaluated question as written**, **2. what DeepSeek chose and the decision process it recorded**, **3. the pipeline\'s model-vs-question verdict with its evidence**.", "");
  ordered.forEach((x, i) => {
    L.push(`### ${i + 1}. \`${x.questionId}\` — ${x.sectionKey} / block ${x.blockIndex} — ${x.kind}`, "");
    if (x.stale) L.push(`> **STALE SNAPSHOT — requires re-evaluation** (stale fields: \`${(x.stale_fields || []).join(", ") || "unknown"}\`). The verdict below describes the evaluated snapshot only.`, "");
    L.push(`**1. Question (evaluated as written)**`, "");
    L.push(x.question || "(missing)");
    if (x.options?.length) {
      L.push("");
      for (const o of x.options) L.push(`- **${o.label}.** ${o.text}`);
    }
    L.push("");
    L.push(`**Evaluated key:** \`${JSON.stringify(x.evaluatedKey)}\``);
    if (x.referenceAnswer) L.push(`**Reference rationale:** ${str(x.referenceAnswer).slice(0, 600)}`);
    L.push("");
    L.push(`**2. DeepSeek choice and recorded decision process**`, "");
    L.push(`**Parsed answer:** \`${JSON.stringify(x.answerParsed ?? null)}\` · **Grading:** ${x.grading?.verdict || "n/a"} (score ${x.grading?.score ?? "n/a"}) — ${x.grading?.reason || ""}`);
    L.push("");
    L.push("**Raw model answer:**", "", "```", str(x.modelAnswer).slice(0, 1200) || "(empty)", "```");
    if (x.modelReason) L.push("", `**Decision process (recorded in the eval stage, without revealing the verdict or key):** ${x.modelReason}`);
    L.push("");
    L.push(`**3. Program verdict**`, "");
    L.push(`**Fault: ${x.fault.toUpperCase()}**${x.subtype ? ` — ${x.subtype}` : ""} · confidence ${x.confidence || "n/a"}${x.needs_manual_review ? " · ⚠ needs manual review" : ""}`);
    L.push("");
    L.push(str(x.why) || "(no rationale recorded)");
    if ((x.audit_conflicts || []).length) L.push("", ...x.audit_conflicts.map((c) => `- ⚠ **Recorded cross-stage conflict:** ${c}`));
    const auditBits = [];
    if (x.question_audit) auditBits.push(`question audit: valid=${x.question_audit.question_valid}, key_correct=${x.question_audit.answer_key_correct}, confidence=${x.question_audit.confidence}${x.question_audit.defects?.length ? `, defects: ${x.question_audit.defects.map((d) => `${d.severity}/${d.type}`).join("; ")}` : ""}`);
    if (x.question_critic) auditBits.push(`critic: material_defect_found=${x.question_critic.material_defect_found}, confidence=${x.question_critic.confidence}`);
    if (x.answer_audit) {
      const po = (x.answer_audit.per_option_truth || []).map((o) => `${o.option}=${o.verdict}`).join(", ");
      auditBits.push(`answer audit: model answer ${x.answer_audit.model_answer_status}, correct-from-source ${JSON.stringify(x.answer_audit.correct_answer_from_source)}${x.answer_audit.auditor_true_options ? `, auditor_true_options ${JSON.stringify(x.answer_audit.auditor_true_options)}` : ""}${po ? `, per-option truth: ${po}` : ""}${(x.answer_audit.model_errors || []).length ? `, model_errors: ${x.answer_audit.model_errors.join("; ").slice(0, 240)}` : ""}${x.answer_audit.reasoning_consistent === false ? `, reasoning_conclusion "${str(x.answer_audit.reasoning_conclusion).slice(0, 200)}" (mapping conflict)` : (x.answer_audit.reasoning_conclusion ? `, reasoning_conclusion "${str(x.answer_audit.reasoning_conclusion).slice(0, 160)}"` : "")}`);
    }
    if (x.arbitration) auditBits.push(`arbitration: question_valid=${x.arbitration.question_valid}, DS answer ${x.arbitration.ds_answer_status}${x.arbitration.correct_answer != null ? `, correct answer ${JSON.stringify(x.arbitration.correct_answer)}` : ""}`);
    if (auditBits.length) {
      L.push("");
      for (const b of auditBits) L.push(`- ${b}`);
    }
    if (x.arbitration?.reason) L.push("", `**Arbitration rationale:** ${str(x.arbitration.reason).slice(0, 900)}`);
    if (x.errors?.length) L.push("", `**Audit errors:** ${x.errors.join(" | ")}`);
    L.push("", "---", "");
  });

  const uItems = ordered.filter((x) => x.fault === "unclassified" || x.needs_manual_review);
  if (uItems.length) {
    L.push("## Needs manual review", "");
    for (const x of uItems) L.push(`- \`${x.questionId}\` — ${str(x.why).slice(0, 200)}${x.errors?.length ? ` (${x.errors.join("; ")})` : ""}`);
    L.push("");
  }
  return L.join("\n");
}

function faultCategoryOf(x) {
  if (x.reasonAnswerInconsistency) return "reason_answer_inconsistency";
  const errs = (x.answer_audit && Array.isArray(x.answer_audit.model_errors)) ? x.answer_audit.model_errors : [];
  if (x.answer_audit && x.answer_audit.model_answer_status === "correct" && x.arbitration && x.arbitration.ds_answer_status === "incorrect") return "derivation_correct_option_mapping_wrong";
  if (errs.some((e) => /(?:option|answer)_mapping_error|wrong_final_answer|derivation_correct_option_mapping_wrong/.test(e))) return "derivation_correct_option_mapping_wrong";
  if (errs.some((e) => /^(missing_true_option|extra_option)/.test(e))) return "option_set_incomplete_or_overcomplete";
  if (x.reasonMissing && x.fault === "model") return "posthoc_reason_missing";
  if (errs.length) return "derivation_or_knowledge_error";
  return "other";
}

async function runDsErrorAnalysis(options = {}) {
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
  const allRows = readJsonl(path.join(P.evalDir, "results.jsonl"));
  let dsRows = allRows.filter((r) => r.modelKey === modelKey && r.verdict !== "correct" && r.verdict !== "error");
  if (options.questionIds?.length) { const s = new Set(options.questionIds); dsRows = dsRows.filter((r) => s.has(r.questionId)); }
  const questions = readJsonl(path.join(P.step4, "section-questions.jsonl"));
  const qMap = new Map(questions.map((q) => [q.questionId, q]));
  const src = buildSourceContext(P.step4, allRows);
  const cfg = getRawModel(modelKey);
  if (!cfg) throw new Error(`model not found in registry: ${modelKey}`);
  const promptVersion = sha1([
    getPrompt("ds-question-audit")?.currentText || "",
    getPrompt("ds-question-critic")?.currentText || "",
    getPrompt("ds-answer-audit")?.currentText || "",
    getPrompt("ds-arbitration")?.currentText || "",
    getPrompt("ds-key-reappraisal")?.currentText || "",
    SCHEMA_VERSION,
  ].join("\n---\n")).slice(0, 16);
  const cacheDir = path.join(P.evalDir, "ds-post-analysis-cache");
  const items = new Array(dsRows.length);
  let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= dsRows.length) return;
      const row = dsRows[i];
      try {
        items[i] = await analyzeOne({ row, q: qMap.get(row.questionId), src, cfg, force, cacheDir, promptVersion });
      } catch (e) {
        items[i] = {
          schemaVersion: SCHEMA_VERSION, questionId: row.questionId, chunkId: row.chunkId, sectionKey: row.sectionKey, blockIndex: row.blockIndex,
          blockHeading: row.blockHeading, kind: row.kind, variant: row.variant, question: row.question, options: row.options || [],
          evaluatedKey: row.expectedKey, referenceAnswer: row.referenceAnswer, modelAnswer: row.modelAnswer, modelReason: (row.wrongReason || row.modelReason || ""),
          grading: { verdict: row.verdict, score: row.score, reason: row.reason }, stale: staleFields(row, qMap.get(row.questionId)).length > 0,
          stale_fields: staleFields(row, qMap.get(row.questionId)), fault: "unclassified", subtype: "audit_failed", why: String(e.message || e),
          question_material_defect: null, question_valid: null, answer_key_correct: null, corrected_key: null, ds_answer_status: null,
          confidence: "low", needs_manual_review: true, requires_reevaluation: staleFields(row, qMap.get(row.questionId)).length > 0,
          question_audit: null, answer_audit: null, errors: [String(e.message || e)], audit_conflicts: [], analyzedAt: new Date().toISOString(),
        };
      }
      console.log(`[ds-post-analysis] ${i + 1}/${dsRows.length} ${items[i].questionId.split("::").slice(-2).join("::")} → ${items[i].fault}${items[i].stale ? " (stale)" : ""}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, dsRows.length || 1) }, () => worker()));

  for (const x of items) x.faultCategory = faultCategoryOf(x);
  const byCategory = {};
  for (const x of items) byCategory[x.faultCategory] = (byCategory[x.faultCategory] || 0) + 1;
  const byFault = Object.fromEntries(FAULTS.map((f) => [f, items.filter((x) => x.fault === f).length]));
  const byKind = {};
  for (const x of items) {
    const k = x.kind || "unknown";
    byKind[k] = byKind[k] || { total: 0, model: 0, question: 0, both: 0, unclassified: 0 };
    byKind[k].total++; byKind[k][x.fault] = (byKind[k][x.fault] || 0) + 1;
  }
  const staleQuestionIds = uniq(items.filter((x) => x.stale).map((x) => x.questionId));
  const questionIds = items.filter((x) => x.fault === "question" || x.fault === "both").map((x) => x.questionId);
  const generatedAt = new Date().toISOString();
  const summary = {
    schemaVersion: SCHEMA_VERSION, evalId, modelKey, generatedAt,
    method: "snapshot staleness check + blind question/key audit + adversarial critic + independent DS answer audit + arbitration + deterministic reconciliation",
    totalNonCorrect: dsRows.length, analyzed: items.length,
    byFault, byKind, byCategory,
    reasonAnswerInconsistencyCount: items.filter((x) => x.reasonAnswerInconsistency).length,
    reasonAnswerInconsistencyIds: items.filter((x) => x.reasonAnswerInconsistency).map((x) => x.questionId),
    reasonMissingCount: items.filter((x) => x.reasonMissing && x.fault === "model").length,
    derivationMappingErrorCount: items.filter((x) => x.faultCategory === "derivation_correct_option_mapping_wrong").length,
    staleCount: staleQuestionIds.length, staleQuestionIds,
    questionIds, requiresReevaluation: staleQuestionIds,
    needsManualReview: items.filter((x) => x.needs_manual_review).map((x) => x.questionId),
    conflictCount: items.filter((x) => (x.audit_conflicts || []).length).length,
    conflictQuestionIds: items.filter((x) => (x.audit_conflicts || []).length).map((x) => x.questionId),
    auditIncompleteCount: items.filter((x) => /audit_incomplete/.test(x.subtype || "")).length,
    audited: items.length - byFault.unclassified,
  };
  const md = markdownReport({ evalId, modelKey, summary, items, generatedAt });
  // Archive old v1 outputs once before overwriting canonical files.
  for (const ext of ["jsonl", "json", "md"]) {
    const base = ext === "json" ? path.join(P.evalDir, "ds-error-analysis-summary.json") : path.join(P.evalDir, `ds-error-analysis.${ext}`);
    if (!base || !fs.existsSync(base)) continue;
    const old = path.join(P.evalDir, `ds-error-analysis.v1.${ext}`);
    if (!fs.existsSync(old)) { try { fs.copyFileSync(base, old); } catch {} }
  }
  writeJsonlAtomic(path.join(P.evalDir, "ds-post-analysis.jsonl"), items);
  writeJson(path.join(P.evalDir, "ds-post-analysis-summary.json"), summary);
  writeJsonlAtomic(path.join(P.evalDir, "ds-error-analysis.jsonl"), items);
  writeJson(path.join(P.evalDir, "ds-error-analysis-summary.json"), { ...summary, items });
  const reportDoc = str(cfg0.reportDoc) || "chapter14-15-ds-error-analysis.md";
  const scopeLine = (cfg0.excludedChapters || []).length
    ? `> Scope: chapter(s) ${cfg0.excludedChapters.join(", ")} (Introduction) excluded from this report; ${cfg0.questionCount || "?"} questions / ${dsRows.length} DS non-correct answers in scope.`
    : "";
  const mdOut = scopeLine ? md.replace(/\n\n/, `\n\n${scopeLine}\n\n`) : md;
  fs.writeFileSync(path.join(P.evalDir, "ds-error-analysis.md"), mdOut, "utf8");
  fs.mkdirSync(P.docsDir, { recursive: true });
  fs.writeFileSync(path.join(P.docsDir, reportDoc), mdOut, "utf8");
  if (reportDoc !== "chapter14-15-ds-error-analysis.md") fs.writeFileSync(path.join(P.docsDir, "chapter14-15-ds-error-analysis.md"), mdOut, "utf8");

  // Update manifest / run-state with the formal post-analysis pointer.
  const runDir = path.join(outputRoot, "earth corpus graphy", "runs", DEFAULT_RUN_ID);
  for (const [fname, key] of [["manifest.json", "chapter1415BlockEval"], ["run-state.json", "chapter1415BlockEval"]]) {
    try {
      const p = path.join(runDir, fname); const j = readJson(p, null); if (!j) continue;
      j[key] = { ...(j[key] || {}), dsWrongCount: summary.totalNonCorrect, dsAttribution: byFault, questionDefectIds: questionIds, staleQuestionIds, dsPostAnalysis: { schemaVersion: SCHEMA_VERSION, evalId, modelKey, generatedAt, byFault, staleQuestionIds, questionIds, report: "docs/chapter14-15-ds-error-analysis.md" } };
      writeJson(p, j);
    } catch { /* optional */ }
  }
  return { summary, items };
}

function getDsAnalysis({ outputRoot, bookId, evalId }) {
  const P = evalPaths(outputRoot, bookId, evalId);
  const summary = readJson(path.join(P.evalDir, "ds-post-analysis-summary.json"), null);
  if (!summary) return null;
  const items = readJsonl(path.join(P.evalDir, "ds-post-analysis.jsonl"));
  return { ...summary, items };
}

module.exports = { SCHEMA_VERSION, FAULTS, DEFAULT_MODEL_KEY, evalPaths, snapshotOfRow, staleFields, combineVerdict, runDsErrorAnalysis, getDsAnalysis, buildSourceContext, universalClaims };

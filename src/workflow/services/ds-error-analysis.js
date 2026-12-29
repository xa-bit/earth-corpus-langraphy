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

const SCHEMA_VERSION = "ds-post-analysis-v2.2";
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
  return {
    bookRoot,
    evalDir: path.join(bookRoot, "earth corpus graphy", "evaluations", evalId),
    step4: path.join(bookRoot, "earth corpus graphy-section-review", "step 04-knowledge-questions", DEFAULT_RUN_ID),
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
const UNIVERSAL_RE = /\b(must|cannot|can't|always|never|only|requires|necessarily|whenever|forces|imply|guarantee|ensures?)\b/gi;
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

function combineVerdict(qa, aa, stale, critic = null, arbitration = null) {
  const qaMaterial = Boolean(qa) && (qa.question_valid === false || qa.answer_key_correct === false || (qa.defects || []).some((d) => d.severity === "material"));
  const criticMaterial = Boolean(critic) && critic.material_defect_found === true;
  const arbInvalid = Boolean(arbitration) && (arbitration.question_valid === false || Boolean(arbitration.question_defect));
  // The arbitration sees both first-pass audits, the critic and the model answer,
  // so when it explicitly rules the item valid (no question_defect), its verdict
  // overrides a sticky first-pass material flag; the override is recorded in `why`.
  const arbOverruledAudit = Boolean(arbitration) && !arbInvalid && (qaMaterial || criticMaterial);
  const qdef = arbitration ? arbInvalid : (qaMaterial || criticMaterial);
  const dsStatus = arbitration ? arbitration.ds_answer_status : (aa?.model_answer_status || null);
  let fault = "unclassified", subtype = "", why = "";
  if (!qa || !aa || !dsStatus) {
    why = "Audit output missing or unparseable; manual review required.";
  } else if (qdef && dsStatus === "incorrect") {
    fault = "both"; subtype = "question_defect_and_model_error";
    why = "The item/key has a material defect AND the DS answer is independently incorrect.";
  } else if (qdef) {
    fault = "question"; subtype = arbitration?.question_defect ? "key_or_question_defect" : (criticMaterial ? "critic_found_question_defect" : (qaMaterial ? "question_defect" : "key_or_question_defect"));
    why = "The item/key has a material defect; the DS answer is correct or defensible under the literal text.";
  } else if (dsStatus === "incorrect") {
    fault = "model"; subtype = arbOverruledAudit ? "model_only_arbiter_overruled_audit" : "model_only";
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
  return {
    fault,
    subtype,
    why,
    question_material_defect: qdef,
    question_valid: arbitration ? arbitration.question_valid : (qa?.question_valid ?? null),
    answer_key_correct: qa?.answer_key_correct ?? null,
    corrected_key: arbitration?.corrected_key ?? qa?.corrected_key ?? critic?.corrected_key ?? null,
    ds_answer_status: dsStatus,
    confidence: conf,
    needs_manual_review: fault === "unclassified" || conf === "low",
    requires_reevaluation: stale.length > 0,
  };
}

async function callAuditJson(promptId, payload, cfg, { maxTokens = 2600 } = {}) {
  const prompt = getPrompt(promptId);
  if (!prompt) throw new Error(`prompt not found: ${promptId}`);
  const text = prompt.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
  let lastErr = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens, reasoningId: "effort:none" }, text, { timeoutMs: 300000, retries: 1 });
    const parsed = extractJsonFromLLMOutput(raw);
    if (parsed && typeof parsed === "object") return { parsed, raw };
    lastErr = "unparseable JSON";
  }
  throw new Error(`audit output invalid: ${lastErr}`);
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
    if (hit && hit.schemaVersion === SCHEMA_VERSION) return hit;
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
  let qaRaw = null, aaRaw = null, criticRaw = null, arbRaw = null;
  let qa = null, aa = null, critic = null, arbitration = null;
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
    try {
      const cRes = await callAuditJson("ds-question-critic", { ...sourcePayload, item: snapshot, item_kind: row.kind, universal_claims: universal, first_pass_audit: qa }, cfg, { maxTokens: 2200 });
      criticRaw = cRes.raw; critic = normalizeCritic(cRes.parsed);
      if (!critic) errors.push("question critic schema invalid");
    } catch (e) { errors.push(`question critic failed: ${String(e.message || e)}`); }
  }

  // step 3 — arbitration when audits disagree, a defect exists, or the key verdict conflicts with the answer audit
  let consistencyIssues = auditConsistency({ qa, aa, critic, row });
  const qdef = Boolean(qa) && (qa.question_valid === false || qa.answer_key_correct === false || (qa.defects || []).some((d) => d.severity === "material")) || Boolean(critic?.material_defect_found);
  const needArb = Boolean(qa && aa) && (consistencyIssues.length > 0 || qdef || (qa.question_valid === true && aa.model_answer_status !== "incorrect"));
  if (needArb) {
    try {
      const aPayload2 = {
        ...sourcePayload,
        item: snapshot,
        parsed_model_answer: row.answerParsed,
        first_pass_question_audit: qa,
        first_pass_answer_audit: aa,
        question_critic: critic,
        disagreement: consistencyIssues.length ? consistencyIssues.join(" | ") : (qdef ? "First-pass audits find a material question/key defect." : "Answer audit does not mark the DS answer incorrect although the deterministic key comparison did."),
      };
      const rRes = await callAuditJson("ds-arbitration", aPayload2, cfg, { maxTokens: 2600 });
      arbRaw = rRes.raw; arbitration = normalizeArbitration(rRes.parsed);
      if (!arbitration) errors.push("arbitration schema invalid");
      else {
        // record any remaining inconsistency between the arbiter's own correct answer and the parsed model answer
        if (arbitration.correct_answer != null && arbitration.ds_answer_status === "correct" && !answersEqual(arbitration.correct_answer, row.answerParsed, row.kind)) {
          errors.push("arbitration inconsistent: says correct but correct_answer != parsed model answer");
        }
        if (arbitration.correct_answer != null && arbitration.ds_answer_status === "incorrect" && answersEqual(arbitration.correct_answer, row.answerParsed, row.kind)) {
          errors.push("arbitration inconsistent: says incorrect but correct_answer == parsed model answer");
        }
      }
    } catch (e) { errors.push(`arbitration failed: ${String(e.message || e)}`); }
  }
  const verdict = combineVerdict(qa, aa, stale, critic, arbitration);
  const out = {
    schemaVersion: SCHEMA_VERSION,
    questionId: row.questionId, chunkId: row.chunkId, sectionKey: row.sectionKey, blockIndex: row.blockIndex, blockHeading: row.blockHeading,
    kind: row.kind, variant: row.variant, question: row.question, options: row.options || [], evaluatedKey: row.expectedKey,
    referenceAnswer: row.referenceAnswer, modelAnswer: row.modelAnswer, modelReason: (row.wrongReason || row.modelReason || ""),
    grading: { verdict: row.verdict, score: row.score, reason: row.reason },
    evaluated_snapshot: snapshot, stale_fields: stale, stale: stale.length > 0,
    current_item: q ? { question: q.question, options: q.assessmentMeta?.options || q.options || [], key: q.kind === "trueFalse" ? q.expectedAnswer : (q.correctOptions || q.correctOption || null), rationale: q.rationale || "" } : null,
    question_audit: qa, question_critic: critic, answer_audit: aa, arbitration,
    arbitration_triggered: needArb, audit_consistency_issues: consistencyIssues,
    ...verdict, errors, cacheKey, analyzedAt: new Date().toISOString(),
  };
  fs.mkdirSync(cacheDir, { recursive: true });
  writeJson(cacheFile, { ...out, raw: { question_audit: qaRaw, answer_audit: aaRaw, question_critic: criticRaw, arbitration: arbRaw } });
  return out;
}

function markdownReport({ evalId, modelKey, summary, items, generatedAt }) {
  const L = [];
  L.push(`# DeepSeek Wrong-Answer Post-Analysis — ${evalId}`, "");
  L.push(`Generated: ${generatedAt} · DS model: \`${modelKey}\` · schema: \`${SCHEMA_VERSION}\``, "");
  L.push("## Method (multi-step post-analysis)", "");
  L.push("1. **Snapshot/value audit** — every evaluated row is compared with the current question source (`question`, `options`, `key`); a stale row is flagged `requires_reevaluation` and is never silently attributed to the model as if it were the current item.");
  L.push("2. **Blind question audit** — the auditor solves the **evaluated snapshot** from the exact source block, checks every option/statement, key completeness, missing constants/conditions, undefined symbols and boundary cases, and applies the stem-precondition rule: every option must be literally true under exactly the assumptions written in the public stem (universal_claims hints force the check; block context never supplies a precondition the stem omits); it does **not** see the DeepSeek answer.");
  L.push("2b. **Adversarial question critic** — when the first pass calls an item valid, a second strict pass runs a counterexample-state probe (construct a state satisfying all and only the stem's assumptions in which a keyed option fails or a non-keyed option holds), then checks constants dropped by options, extra true options, boundary values in inclusive CFL ranges, approximate source relations turned into exact equivalence, block-scope gaps).");
  L.push("3. **Independent DS answer audit + arbitration** — a second call solves the item from the literal text without seeing the project key and compares the **parsed model answer**; when the two audits disagree, a key/answer inconsistency is detected, or a question defect exists, an independent arbiter re-solves the item and settles question validity and DS-answer status.");
  L.push("4. **Deterministic reconciliation** — question defect + DS incorrect → **both**; question defect + DS correct/defensible → **question**; valid item + DS incorrect → **model**; DS correct while marked wrong → **question (key/grading)**; missing audit → **unclassified**.");
  L.push("", "## Verdict summary", "");
  L.push("| fault | count |", "|---|---:|");
  for (const f of FAULTS) L.push(`| ${f} | ${summary.byFault[f] || 0} |`);
  L.push("", `Non-correct DS answers analysed: **${summary.analyzed}/${summary.totalNonCorrect}**. Stale evaluated snapshots: **${summary.staleCount}** → ${summary.staleQuestionIds.length ? summary.staleQuestionIds.map((x) => `\`${x}\``).join(", ") : "none"}.`, "");
  L.push("| kind | non-correct | model | question | both | unclassified |", "|---|---:|---:|---:|---:|---:|");
  for (const k of Object.keys(summary.byKind)) {
    const x = summary.byKind[k];
    L.push(`| ${k} | ${x.total} | ${x.model} | ${x.question} | ${x.both} | ${x.unclassified} |`);
  }
  L.push("");

  const stale = items.filter((x) => x.stale);
  if (stale.length) {
    L.push("## Items requiring re-evaluation (stale evaluated snapshot)", "");
    L.push("These rows were evaluated on an older question/option/key version than the current question source. The verdict below describes the **evaluated snapshot** only; the row must be re-evaluated before it can be treated as a current result.", "");
    for (const x of stale) {
      L.push(`- \`${x.questionId}\` — stale fields: \`${x.stale_fields.join(", ")}\`; evaluated-snapshot verdict: **${x.fault}**${x.question_audit ? `; question_valid=${x.question_audit.question_valid}, key_correct=${x.question_audit.answer_key_correct}` : ""}.`);
    }
    L.push("");
  }

  const qItems = items.filter((x) => x.fault === "question" || x.fault === "both");
  L.push("## Question defects / both (material question problems)", "");
  if (!qItems.length) L.push("None found by the blind audit.");
  for (const x of qItems) {
    L.push(`### ${x.questionId} — ${x.sectionKey} / block ${x.blockIndex} — ${x.kind}`, "");
    L.push(`**Verdict:** **${x.fault}**${x.subtype ? ` (${x.subtype})` : ""}${x.stale ? " · **STALE SNAPSHOT — requires re-evaluation**" : ""}`, "");
    L.push(`**Question (evaluated snapshot):** ${x.question}`, "");
    if (x.options?.length) L.push(x.options.map((o) => `- ${o.label}. ${o.text}`).join("\n"), "");
    L.push(`**Evaluated key:** ${JSON.stringify(x.evaluatedKey)}${x.question_audit?.corrected_key != null ? ` · **Audit corrected key:** ${JSON.stringify(x.question_audit.corrected_key)}` : ""}`, "");
    L.push(`**Question audit:** valid=${x.question_audit?.question_valid}, key_correct=${x.question_audit?.answer_key_correct}, confidence=${x.question_audit?.confidence ?? "n/a"}`);
    if (x.question_audit?.defects?.length) L.push("", ...x.question_audit.defects.map((d) => `- **${d.severity}/${d.type}:** ${d.description}`));
    if (x.question_audit?.reason) L.push("", `**Question-audit reason:** ${x.question_audit.reason}`);
    if (x.question_audit?.suggested_fix) L.push("", `**Suggested fix:** ${x.question_audit.suggested_fix}`);
    if (x.question_critic) L.push("", `**Adversarial critic:** material_defect_found=${x.question_critic.material_defect_found}, confidence=${x.question_critic.confidence}${x.question_critic.reason ? ` — ${x.question_critic.reason}` : ""}`);
    if (x.arbitration) L.push("", `**Arbitration:** question_valid=${x.arbitration.question_valid}, DS answer=${x.arbitration.ds_answer_status}, corrected_key=${JSON.stringify(x.arbitration.corrected_key)} — ${x.arbitration.reason}`);
    L.push("", `**DeepSeek answer (raw):**`, "", "```", str(x.modelAnswer).slice(0, 2500), "```", "");
    L.push(`**DS answer audit:** ${x.answer_audit?.model_answer_status ?? "n/a"} · correct-from-source=${JSON.stringify(x.answer_audit?.correct_answer_from_source ?? null)} · confidence=${x.answer_audit?.confidence ?? "n/a"}`);
    if (x.answer_audit?.model_errors?.length) L.push("", ...x.answer_audit.model_errors.map((e) => `- ${e}`));
    if (x.answer_audit?.reason) L.push("", `**DS-audit reason:** ${x.answer_audit.reason}`);
    if (x.stale) {
      L.push("", `**Current question D option / key now:** ${x.current_item?.options?.find((o) => o.label === "D")?.text || "(see current source)"} · key=${JSON.stringify(x.current_item?.key)}`);
      L.push("", "> **Re-evaluation required:** this row is stale; do not count this evaluated-snapshot verdict as a current model error.");
    }
    L.push("", "---", "");
  }

  const mItems = items.filter((x) => x.fault === "model" && !x.stale);
  L.push("## Model-only errors (valid item, DS answer incorrect)", "");
  if (!mItems.length) L.push("None.");
  for (const x of mItems) {
    L.push(`- \`${x.questionId}\` (${x.sectionKey} / block ${x.blockIndex}, ${x.kind})${x.arbitration_triggered ? " · arbitrated" : ""} — ${x.arbitration?.reason || x.answer_audit?.model_errors?.join("; ") || x.answer_audit?.reason || x.why}`);
  }
  L.push("", "## Unclassified / needs manual review", "");
  const uItems = items.filter((x) => x.fault === "unclassified" || x.needs_manual_review);
  if (!uItems.length) L.push("None.");
  for (const x of uItems) L.push(`- \`${x.questionId}\` — ${x.why || "manual review"}${x.errors?.length ? ` (${x.errors.join("; ")})` : ""}`);
  L.push("");
  return L.join("\n");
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
          question_audit: null, answer_audit: null, errors: [String(e.message || e)], analyzedAt: new Date().toISOString(),
        };
      }
      console.log(`[ds-post-analysis] ${i + 1}/${dsRows.length} ${items[i].questionId.split("::").slice(-2).join("::")} → ${items[i].fault}${items[i].stale ? " (stale)" : ""}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, dsRows.length || 1) }, () => worker()));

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
    byFault, byKind, staleCount: staleQuestionIds.length, staleQuestionIds,
    questionIds, requiresReevaluation: staleQuestionIds,
    needsManualReview: items.filter((x) => x.needs_manual_review).map((x) => x.questionId),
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
  fs.writeFileSync(path.join(P.evalDir, "ds-error-analysis.md"), md, "utf8");
  fs.mkdirSync(P.docsDir, { recursive: true });
  fs.writeFileSync(path.join(P.docsDir, "chapter14-15-ds-error-analysis.md"), md, "utf8");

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

module.exports = { SCHEMA_VERSION, FAULTS, DEFAULT_MODEL_KEY, evalPaths, snapshotOfRow, staleFields, combineVerdict, runDsErrorAnalysis, getDsAnalysis };

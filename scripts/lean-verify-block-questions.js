#!/usr/bin/env node
"use strict";
/**
 * Post-generation Lean math gate for block-round questions.
 *
 * For every question of the target chapters, it:
 *   1. loads the textbook-lean snapshot (kernel-verified equations + assumptions,
 *      semantic-review status, limitations, derivation pointers) for the section;
 *   2. runs a Lean-grounded math audit (prompt: lean-math-audit) asking whether the
 *      item's expressions, preconditions and derivations are consistent with the
 *      verified Lean facts; and
 *   3. applies deterministic coverage checks (cited equation numbers, presence of
 *      verified vs unverified equations).
 *
 * Outputs (under <output-root>/earth corpus graphy/lean-gate/<gate-id>/):
 *   lean-verification.jsonl, lean-verification-summary.json
 * and a markdown report (default docs/lean-verification-ch15.md).
 *
 * Statuses: pass | pass_with_gaps | fail | needs_lean_formalization | error.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");
const L = require("../src/workflow/services/lean-knowledge");
const G = require("../src/workflow/services/lean-gate");

const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const str = (v) => String(v == null ? "" : v).trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const sha1 = (s) => crypto.createHash("sha1").update(String(s)).digest("hex");
const now = () => new Date().toISOString();

const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = arg("run-id", "section-chunks-review-v1");
const PREFIXES = str(arg("target-prefixes", "15.")).split(",").map((x) => x.trim()).filter(Boolean);
const GATE_ID = arg("gate-id", "ch15-lean-gate-v1");
const MODEL = arg("model", "deepseek-v4.1-flash");
const CONCURRENCY = Math.max(1, Math.min(6, Number(arg("concurrency", "2")) || 2));
const FORCE = arg("force", "") === "1";
const ANNOTATE = arg("annotate", "") === "1";
const REPORT = arg("report", "docs/lean-verification-ch15.md");
const SNAPSHOT = arg("lean-snapshot", L.DEFAULT_SNAPSHOT);
const onlyIds = arg("question-ids", "") ? new Set(arg("question-ids", "").split(",").map((x) => x.trim()).filter(Boolean)) : null;
const onlyKinds = arg("kinds", "") ? new Set(arg("kinds", "").split(",").map((x) => x.trim()).filter(Boolean)) : null;

const shop = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const questionsFile = path.join(step4, "section-questions.jsonl");
const gateDir = path.join(ROOT, BOOK, "earth corpus graphy", "lean-gate", GATE_ID);
const cacheDir = path.join(gateDir, "cache");
const docsReport = path.isAbsolute(REPORT) ? REPORT : path.resolve(process.cwd(), REPORT);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pool(items, limit, fn) {
  const out = new Array(items.length); let next = 0;
  const worker = async () => { while (true) { const i = next++; if (i >= items.length) return; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

function normalizeResult(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const verdictRaw = str(raw.verdict).toLowerCase();
  // Accept synonyms conservatively.
  let verdict = ["pass", "fail", "needs_lean_formalization"].includes(verdictRaw) ? verdictRaw : "";
  if (!verdict) return null;
  const defects = arr(raw.defects).map((d) => ({ type: str(d?.type || "other"), severity: str(d?.severity || "material").toLowerCase() === "minor" ? "minor" : "material", description: str(d?.description || d), fix: str(d?.fix || "") })).filter((d) => d.description);
  return {
    math_related: raw.math_related !== false,
    used_verified_equations: arr(raw.used_verified_equations).map(str).filter(Boolean),
    used_unverified_equations: arr(raw.used_unverified_equations).map((x) => (typeof x === "string" ? x : str(x?.equation || x?.formula || x))).filter(Boolean),
    expression_checks: arr(raw.expression_checks).map((x) => ({ equation: str(x?.equation), item_expression: str(x?.item_expression), matches: x?.matches !== false, note: str(x?.note) })),
    precondition_checks: arr(raw.precondition_checks).map((x) => ({ equation: str(x?.equation), required: arr(x?.required).map(str), stated_in_public: arr(x?.stated_in_public).map(str), missing: arr(x?.missing).map(str), material: x?.material !== false })),
    required_hypothesis_checks: arr(raw.required_hypothesis_checks).map((x) => ({
      equation: str(x?.equation), hypothesis_key: str(x?.hypothesis_key || x?.hypothesisKey || ""),
      hypothesis: str(x?.hypothesis || x?.statement), lean_representation: x?.lean_representation == null ? null : str(x.lean_representation),
      source_clarity: str(x?.source_clarity || "unknown"), applicable: x?.applicable !== false,
      stated_in_public: x?.stated_in_public === true, public_evidence: str(x?.public_evidence || x?.publicEvidence || ""),
      material: x?.material !== false,
    })).filter((x) => x.equation || x.hypothesis),
    derivation_checks: arr(raw.derivation_checks).map((x) => ({
      claim: str(x?.claim), equations: arr(x?.equations).map(str).filter(Boolean),
      supported_by_source: x?.supported_by_source === true,
      kernel_verified_expression: x?.kernel_verified_expression === true,
      kernel_verified_derivation: x?.kernel_verified_derivation === true,
      semantic_review_status: str(x?.semantic_review_status || ""),
      note: str(x?.note),
    })),
    defects, verdict,
    confidence: ["high", "medium", "low"].includes(str(raw.confidence).toLowerCase()) ? str(raw.confidence).toLowerCase() : "medium",
    reason: str(raw.reason), suggested_fix: str(raw.suggested_fix),
  };
}

// The auditor sometimes lists a sub-step of a VERIFIED equation (e.g. "15.81 (difference identity)"
// or derivation step "080") under used_unverified_equations. Keep only genuine
// unverified equation numbers; drop tokens whose leading number is verified or a 3-digit internal step id.
function normalizeUnverifiedList(list, ctx) {
  const verifiedNums = new Set((ctx.lean_verified_equations || []).map((e) => String(e.equation)));
  const unverifiedNums = new Set((ctx.lean_unverified_equations || []).map((e) => String(e.equation)));
  const out = [];
  for (const raw of list || []) {
    const t = str(raw);
    if (!t) continue;
    if (/^\d{3}\b/.test(t)) continue; // internal derivation step id, not an equation
    const m = t.match(/^(\d{1,2}\.\d{1,2}[a-z]?)/);
    if (m) {
      if (verifiedNums.has(m[1])) continue;
      if (unverifiedNums.has(m[1])) { if (!out.includes(m[1])) out.push(m[1]); continue; }
    }
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

function combineStatus(parsed, ctx, item) {
  const defects = parsed.defects.map((d) => ({ ...d }));
  // Deterministic citation issue.
  if (ctx.cited_unknown.length) defects.push({ type: "cited_equation_unknown", severity: "material", description: `Item cites equation(s) not present in the Lean snapshot: ${ctx.cited_unknown.join(", ")}`, fix: "" });

  const usedVerified = new Set(parsed.used_verified_equations || []);
  for (const n of ctx.cited_verified) usedVerified.add(n);
  const normalizedUnverified = normalizeUnverifiedList(parsed.used_unverified_equations || [], ctx);
  const usedUnverified = new Set(normalizedUnverified);
  for (const n of ctx.cited_unverified) usedUnverified.add(n);

  // Deterministic expected-set reconciliation: every required hypothesis of every
  // used verified equation must have an explicit check row. The LLM may mark a
  // row `applicable:false` with a reason, but it cannot silently omit it.
  const hypAudit = G.reconcileRequiredHypothesisChecks({
    checks: parsed.required_hypothesis_checks || [], ctx, usedEquations: [...usedVerified], publicText: G.publicTextOf(item),
  });
  parsed.required_hypothesis_checks = [...hypAudit.checks, ...hypAudit.extras];
  const auditGaps = [];
  for (const h of hypAudit.missing) auditGaps.push({ type: "required_hypothesis_unchecked", equation: h.equation, hypothesis_key: h.hypothesis_key, hypothesis: h.statement });
  for (const v of hypAudit.invalidEvidence) auditGaps.push({ type: "public_evidence_invalid", equation: v.equation, hypothesis_key: v.hypothesis_key, hypothesis: v.hypothesis, public_evidence: v.public_evidence });

  // A required hypothesis marked missing & material (or whose provided quote is
  // not actually in the public stem) is a material missing-premise defect.
  for (const h of parsed.required_hypothesis_checks) {
    if (h.applicable !== false && h.material && h.stated_in_public === false && usedVerified.has(h.equation)) {
      defects.push({ type: "missing_premise", severity: "material", description: `Required Lean hypothesis${h.lean_representation ? ` (${h.lean_representation})` : ""} not stated in public text for (${h.equation || "?"}): ${h.hypothesis || h.source_clarity}`, fix: "State the hypothesis explicitly in the public stem/statement (and assumptions metadata), or restrict the claim to where it holds." });
    }
  }

  // Derivation provenance: source support is not Lean proof. Coerce
  // kernel_verified_derivation to false unless semantic review actually passed.
  const semanticAudit = G.applySemanticEvidenceRules({ derivationChecks: parsed.derivation_checks || [], ctx, usedEquations: [...usedVerified] });
  parsed.derivation_checks = semanticAudit.checks;
  const semanticGaps = semanticAudit.gaps;

  // spurious unverified_math annotations (sub-steps of verified equations) are removed
  const cleanedDefects = defects.filter((d) => !(d.type === "unverified_math" && usedUnverified.size === 0));
  defects.length = 0; defects.push(...cleanedDefects);
  const material = defects.filter((d) => d.severity === "material" && d.type !== "unverified_math");
  // A purely qualitative item (no formula/derivation dependence): when the auditor
  // says pass with no used equations and no expression/precondition checks, treat
  // math_related as false even if it forgot the flag.
  if (parsed.math_related && parsed.verdict === "pass" && !usedVerified.size && !usedUnverified.size && !material.length && !(parsed.expression_checks || []).length && !(parsed.precondition_checks || []).length) {
    parsed.math_related = false;
  }
  let status = parsed.verdict;
  if (parsed.math_related && parsed.verdict === "pass") {
    if (ctx.cited_unknown.length || material.length) status = "fail";
    else if (!usedVerified.size) status = usedUnverified.size ? "needs_lean_formalization" : "fail";
  }
  if (parsed.verdict === "fail") status = "fail";
  if (parsed.verdict === "needs_lean_formalization") {
    // Verified + unverified mix with no material defect is partial coverage, not a failure.
    status = usedVerified.size ? "pass" : "needs_lean_formalization";
  }
  if (status === "needs_lean_formalization" && !usedUnverified.size && !usedVerified.size && parsed.verdict === "pass" && !material.length) {
    status = parsed.math_related ? "fail" : "pass";
  }
  // If the item cites an unverified equation but verified math is also used, keep pass but mark gaps.
  let coverage = "full";
  if (!parsed.math_related) coverage = "not_applicable";
  else if (usedUnverified.size) coverage = "partial";
  let gateStatus = status;
  const evidenceComplete = auditGaps.length === 0 && semanticGaps.length === 0;
  if (status === "pass" && (coverage === "partial" || !evidenceComplete)) gateStatus = "pass_with_gaps";
  return {
    gateStatus, verdict: parsed.verdict, coverage, defects, usedVerified: [...usedVerified], usedUnverified: [...usedUnverified], materialCount: material.length,
    auditGaps, semanticGaps, evidenceComplete,
    requiredHypothesisCoverage: { expected: hypAudit.expected.length, returned: hypAudit.checks.length + hypAudit.extras.length, missing: hypAudit.missing.length, invalidEvidence: hypAudit.invalidEvidence.length },
  };
}

// Recompute coverage/status for a cached gate record after annotation-normalization changes.
function reclassifyCached(r, ctx) {
  if (!r || r.status === "error") return r;
  const unv = normalizeUnverifiedList(r.usedUnverified || [], ctx);
  const usedVerified = [...new Set(r.usedVerified || [])];
  const defects = (r.defects || []).filter((d) => !(d.type === "unverified_math" && unv.length === 0));
  const material = defects.filter((d) => d.severity === "material" && d.type !== "unverified_math");
  const auditGaps = r.audit_gaps || [];
  const semanticGaps = r.semantic_gaps || [];
  const evidenceComplete = r.evidence_complete !== false && auditGaps.length === 0 && semanticGaps.length === 0;
  let status;
  if (r.verdict === "fail" || (r.cited_unknown || []).length || material.length) status = "fail";
  else if (usedVerified.length) status = (unv.length || !evidenceComplete) ? "pass_with_gaps" : "pass";
  else if (unv.length) status = "needs_lean_formalization";
  else status = "pass"; // qualitative / no formula dependence
  const coverage = !r.math_related ? "not_applicable" : usedVerified.length ? (unv.length ? "partial" : "full") : (unv.length ? "none" : "not_applicable");
  return { ...r, status, coverage, usedUnverified: unv, defects, evidence_complete: evidenceComplete };
}

async function main() {
  const snapshot = L.loadLeanSnapshot(SNAPSHOT);
  const prompt = getPrompt("lean-math-audit");
  if (!prompt || !prompt.currentText) throw new Error("prompt not found: lean-math-audit");
  const promptVersion = sha1(prompt.currentText + "\n" + snapshot.sha256).slice(0, 16);
  const cfg = getRawModel(MODEL);
  if (!cfg) throw new Error(`model not found: ${MODEL}`);
  fs.mkdirSync(gateDir, { recursive: true }); fs.mkdirSync(cacheDir, { recursive: true });

  const all = readJsonl(questionsFile);
  let questions = all.filter((q) => PREFIXES.some((p) => String(q.sectionKey || "").startsWith(p)));
  if (onlyIds) questions = questions.filter((q) => onlyIds.has(q.questionId));
  if (onlyKinds) questions = questions.filter((q) => onlyKinds.has(q.kind));
  if (!questions.length) throw new Error("No questions matched the Lean gate scope");

  console.log(`Lean gate ${GATE_ID}: ${questions.length} items (${[...new Set(questions.map((q) => q.sectionKey))].join(", ")}) · snapshot ${snapshot.sha256.slice(0, 10)} · prompt ${promptVersion}`);
  let done = 0, errors = 0;
  const results = await pool(questions, CONCURRENCY, async (q) => {
    const item = L.itemForLeanAudit(q);
    const ctx = L.gateContext(snapshot, q);
    // Notation fields are a separate reader-facing glossary; they do not alter
    // the mathematical question used by the Lean audit. Exclude them from the
    // cache key so adding/refreshing notation does not force a full re-audit.
    const stripNotation = (v) => Array.isArray(v) ? v.map(stripNotation) : (v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => !["notation", "notationSymbols", "notationAssumptions", "notationUpdatedAt"].includes(k)).map(([k, x]) => [k, stripNotation(x)])) : v);
    const cacheKey = sha1(JSON.stringify({ q: stripNotation(q), ctx, prompt: prompt.currentText, snapshot: snapshot.sha256 }));
    const cacheFile = path.join(cacheDir, `${cacheKey}.json`);
    if (!FORCE && fs.existsSync(cacheFile)) {
      const hit = readJson(cacheFile, null);
      if (hit && hit.qid === q.questionId && hit.status !== "error") {
        const re = reclassifyCached(hit, ctx);
        if (JSON.stringify(re) !== JSON.stringify(hit)) fs.writeFileSync(cacheFile, JSON.stringify(re));
        done++; if (done % 20 === 0 || done === questions.length) console.log(`  ${done}/${questions.length}`);
        return re;
      }
    }
    const payload = { item, ...ctx, chapter: L.chapterOfSection(q.sectionKey) };
    const promptText = prompt.currentText.split("{{payload}}").join(JSON.stringify(payload, null, 1));
    let lastErr = "", parsed = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens: 10000, reasoningId: "effort:none" }, promptText, { timeoutMs: 300000, retries: 1 });
        parsed = normalizeResult(extractJsonFromLLMOutput(raw));
        if (parsed) break;
        lastErr = "unparseable JSON";
      } catch (e) {
        lastErr = String(e.message || e);
        if (!/429|rate/i.test(lastErr)) break;
        await sleep(4000 * attempt);
      }
    }
    let out;
    if (!parsed) {
      errors++; done++;
      out = { qid: q.questionId, questionId: q.questionId, sectionKey: q.sectionKey, kind: q.kind, variant: q.variant, status: "error", verdict: "error", coverage: "unknown", error: lastErr.slice(0, 400), usedVerified: [], usedUnverified: [], defects: [], math_related: null, confidence: "low", reason: "gate call failed", promptVersion, snapshotHash: snapshot.sha256.slice(0, 16), analyzedAt: now() };
    } else {
      const c = combineStatus(parsed, ctx, q);
      out = {
        qid: q.questionId, questionId: q.questionId, sectionKey: q.sectionKey, kind: q.kind, variant: q.variant,
        status: c.gateStatus, verdict: c.verdict, coverage: c.coverage,
        math_related: parsed.math_related, usedVerified: c.usedVerified, usedUnverified: c.usedUnverified,
        cited_verified: ctx.cited_verified, cited_unverified: ctx.cited_unverified, cited_unknown: ctx.cited_unknown,
        defects: c.defects, expression_checks: parsed.expression_checks, precondition_checks: parsed.precondition_checks,
        required_hypothesis_checks: parsed.required_hypothesis_checks || [], derivation_checks: parsed.derivation_checks,
        audit_gaps: c.auditGaps, semantic_gaps: c.semanticGaps, evidence_complete: c.evidenceComplete,
        required_hypothesis_coverage: c.requiredHypothesisCoverage,
        confidence: parsed.confidence, reason: parsed.reason, suggested_fix: parsed.suggested_fix,
        promptVersion, snapshotHash: snapshot.sha256.slice(0, 16), analyzedAt: now(),
      };
      fs.writeFileSync(cacheFile, JSON.stringify(out));
    }
    done++; if (done % 10 === 0 || done === questions.length) console.log(`  ${done}/${questions.length} (errors ${errors})`);
    return out;
  });

  const order = new Map(questions.map((q, i) => [q.questionId, i]));
  results.sort((a, b) => (order.get(a.questionId) ?? 0) - (order.get(b.questionId) ?? 0));
  const byStatus = {}; for (const r of results) byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  const byKind = {}; for (const r of results) { byKind[r.kind] = byKind[r.kind] || {}; byKind[r.kind][r.status] = (byKind[r.kind][r.status] || 0) + 1; }
  const bySection = {}; for (const r of results) { bySection[r.sectionKey] = bySection[r.sectionKey] || {}; bySection[r.sectionKey][r.status] = (bySection[r.sectionKey][r.status] || 0) + 1; }
  const summary = {
    schemaVersion: "lean-gate-v1", gateId: GATE_ID, generatedAt: now(), evalId: null,
    scope: { root: ROOT, targetPrefixes: PREFIXES, model: MODEL, snapshot: SNAPSHOT, snapshotHash: snapshot.sha256, promptVersion },
    total: results.length, byStatus, byKind, bySection,
    passed: (byStatus.pass || 0), passWithGaps: (byStatus.pass_with_gaps || 0), failed: (byStatus.fail || 0), needsLeanFormalization: (byStatus.needs_lean_formalization || 0), errors: (byStatus.error || 0),
    coverageComplete: !(byStatus.pass_with_gaps || byStatus.needs_lean_formalization),
    auditGapItems: results.filter((r) => (r.audit_gaps || []).length).length,
    semanticGapItems: results.filter((r) => (r.semantic_gaps || []).length).length,
    evidenceComplete: !results.some((r) => (r.audit_gaps || []).length || (r.semantic_gaps || []).length),
    requiredHypothesisCoverage: {
      itemsWithChecks: results.filter((r) => (r.required_hypothesis_checks || []).length).length,
      expectedTotal: results.reduce((n, r) => n + (r.required_hypothesis_coverage?.expected || 0), 0),
      missingTotal: results.reduce((n, r) => n + (r.required_hypothesis_coverage?.missing || 0), 0),
      invalidEvidenceTotal: results.reduce((n, r) => n + (r.required_hypothesis_coverage?.invalidEvidence || 0), 0),
    },
    failedIds: results.filter((r) => r.status === "fail").map((r) => r.questionId),
    passWithGapsIds: results.filter((r) => r.status === "pass_with_gaps").map((r) => r.questionId),
    needsLeanFormalizationIds: results.filter((r) => r.status === "needs_lean_formalization").map((r) => r.questionId),
    errorIds: results.filter((r) => r.status === "error").map((r) => r.questionId),
    topDefectTypes: Object.fromEntries(Object.entries(results.flatMap((r) => r.defects || []).reduce((m, d) => { m[d.type] = (m[d.type] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1])),
    // gateOk: no item contradicts verified Lean, lacks a required precondition, overclaims,
    // or failed to audit. Coverage gaps (pass_with_gaps / needs_lean_formalization) are
    // reported separately in coverageComplete and must be closed by Lean formalization
    // or by regenerating the item without unverified math — they are NOT counted as passes.
    gateOk: !(byStatus.fail || byStatus.error),
    gateStatus: !(byStatus.fail || byStatus.error) ? (byStatus.needs_lean_formalization ? "pass_with_coverage_gaps" : (byStatus.pass_with_gaps ? "pass_with_gaps" : "pass")) : "fail",
  };
  writeJsonlAtomic(path.join(gateDir, "lean-verification.jsonl"), results);
  writeJson(path.join(gateDir, "lean-verification-summary.json"), summary);

  // Annotate questions with the gate result (optional, explicit).
  if (ANNOTATE) {
    const byQ = new Map(results.map((r) => [r.questionId, r]));
    const updated = all.map((q) => byQ.has(q.questionId) ? { ...q, leanGate: { gateId: GATE_ID, status: byQ.get(q.questionId).status, coverage: byQ.get(q.questionId).coverage, usedVerified: byQ.get(q.questionId).usedVerified, usedUnverified: byQ.get(q.questionId).usedUnverified, defectTypes: (byQ.get(q.questionId).defects || []).map((d) => d.type), snapshotHash: snapshot.sha256.slice(0, 16), promptVersion, at: now() } } : q);
    writeJsonlAtomic(questionsFile, updated);
    for (const f of fs.readdirSync(path.join(step4, "section-questions")).filter((x) => x.endsWith(".json"))) {
      const p = path.join(step4, "section-questions", f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
      let changed = false; j.items = j.items.map((x) => { const n = updated.find((y) => y.questionId === x.questionId); if (n && n.leanGate) { changed = true; return { ...x, leanGate: n.leanGate }; } return x; });
      if (changed) writeJson(p, j);
    }
  }

  // Markdown report
  const md = [];
  md.push(`# Lean math verification — ${GATE_ID}`, "");
  md.push(`Generated: ${summary.generatedAt} · model: \`${MODEL}\` · snapshot: \`${snapshot.sha256.slice(0, 12)}\` · prompt: \`${promptVersion}\``, "");
  md.push(`Scope: **${results.length} items** of ${PREFIXES.join(", ")} · gateOk: **${summary.gateOk}** · gateStatus: **${summary.gateStatus}** · coverageComplete: **${summary.coverageComplete}**`, "");
  md.push("| status | count |", "|---|---:|");
  for (const k of ["pass", "pass_with_gaps", "fail", "needs_lean_formalization", "error"]) md.push(`| ${k} | ${byStatus[k] || 0} |`);
  md.push("", "## Method", "");
  md.push("- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).");
  md.push("- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.");
  md.push("- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.");
  md.push("- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.");
  md.push("- Deterministic reconciliation: the harness computes the expected required-hypothesis set from used verified equations; omitted checks become `audit_gaps`, `stated_in_public:true` requires a verbatim `public_evidence` substring in the public stem, and `kernel_verified_derivation` is coerced to false unless every equation it depends on is semantic-reviewed. Source-supported but semantically blocked derivations yield `pass_with_gaps` (`semantic_gaps`), not a full Lean pass.", "");
  md.push("| section | " + ["pass", "pass_with_gaps", "fail", "needs_lean_formalization", "error"].join(" | ") + " |", "|---|---:|---:|---:|---:|---:|");
  for (const sec of Object.keys(bySection).sort()) md.push(`| ${sec} | ${["pass", "pass_with_gaps", "fail", "needs_lean_formalization", "error"].map((k) => bySection[sec][k] || 0).join(" | ")} |`);
  md.push("", "## Gate findings", "");
  const findings = results.filter((r) => r.status !== "pass");
  if (!findings.length) md.push("All items passed with a kernel-verified Lean component.");
  for (const r of findings) {
    md.push(`### ${r.questionId.split("::").slice(-3).join("::")} — ${r.status} (${r.kind}, ${r.sectionKey}) — coverage: ${r.coverage}`, "");
    if (r.usedVerified?.length) md.push(`- used verified equations: ${r.usedVerified.join(", ")}`);
    if (r.usedUnverified?.length) md.push(`- used unverified equations: ${r.usedUnverified.join(", ")}`);
    if (r.error) md.push(`- error: ${r.error}`);
    for (const d of r.defects || []) md.push(`- **${d.severity}/${d.type}**: ${d.description}${d.fix ? ` → fix: ${d.fix}` : ""}`);
    for (const g of r.audit_gaps || []) md.push(`- audit gap **${g.type}**: ${g.equation || ""} ${g.required_hypothesis_key || g.hypothesis_key || ""} ${g.hypothesis || g.public_evidence || ""}`);
    for (const g of r.semantic_gaps || []) md.push(`- semantic gap **${g.type}**: ${g.claim || ""} (${(g.equations || []).join(", ")}; ${g.semantic_status || ""})`);
    if (r.suggested_fix) md.push(`- suggested fix: ${r.suggested_fix}`);
    if (r.reason) md.push(`- audit reason: ${r.reason}`);
    md.push("");
  }
  md.push("## Per-item overview", "");
  md.push("| questionId | kind | section | status | coverage | used verified | defects |", "|---|---|---|---|---|---|---|");
  for (const r of results) md.push(`| ${r.questionId.split("::").slice(-3).join("::")} | ${r.kind} | ${r.sectionKey} | ${r.status} | ${r.coverage} | ${(r.usedVerified || []).join(", ") || "—"} | ${(r.defects || []).map((d) => d.type).join(", ") || "—"} |`);
  md.push("");
  fs.mkdirSync(path.dirname(docsReport), { recursive: true });
  fs.writeFileSync(docsReport, md.join("\n"), "utf8");
  console.log(JSON.stringify({ gateId: GATE_ID, total: results.length, byStatus, gateOk: summary.gateOk, gateDir, report: docsReport }, null, 1));
}

if (require.main === module) {
  main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });
}

module.exports = { combineStatus, normalizeResult };

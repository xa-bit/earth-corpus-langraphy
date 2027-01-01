"use strict";

/**
 * Deterministic reconciliation helpers for the post-generation Lean math gate.
 *
 * The LLM auditor is allowed to judge applicability/materiality and to collect
 * evidence, but it is NOT allowed to decide which Lean hypotheses exist. Every
 * required hypothesis of every used verified equation must have an explicit
 * check (with an `applicable` decision); every `stated_in_public:true` claim
 * must carry a verbatim quote from the public stem; and provenance of a
 * derivation is tracked separately from kernel-checked expressions.
 */
const L = require("./lean-knowledge");

const str = (v) => String(v == null ? "" : v).trim();
const norm = (v) => str(v)
  // Evidence quotes in real LLM output may use Unicode math while the stem uses
  // LaTeX (or vice versa), and the auditor may omit LaTeX spacing. Normalize
  // both sides before substring checking.
  .replace(/\\(?:left|right|displaystyle)(?![A-Za-z])/g, "")
  .replace(/\\langle\s*/g, "⟨").replace(/\\rangle\s*/g, "⟩")
  .replace(/\^\{\\prime\}/g, "'").replace(/\^\{?\s*\\prime\s*\}?/g, "'")
  .replace(/\\(prime|rho|nu|partial|neq|ne|nabla|cdot)(?![A-Za-z])/g, (_, c) => ({
    prime: "'", rho: "ρ", nu: "ν", partial: "∂", neq: "≠", ne: "≠", nabla: "∇", cdot: "·",
  }[c]))
  .replace(/([ρν])\s*_\s*\{?(\w+)\}?/g, "$1$2")
  .replace(/\\[,;! ]/g, " ")
  .replace(/\\/g, "")
  .replace(/\s+/g, " ").trim();

function expectedHypotheses(ctx, usedEquations) {
  const used = new Set((usedEquations || []).map(str).filter(Boolean));
  const out = new Map();
  for (const h of ctx.required_hypotheses || []) {
    if (!used.has(h.equation)) continue;
    const key = h.hypothesis_key || L.hypothesisKey(h);
    if (!out.has(key)) out.set(key, { ...h, hypothesis_key: key });
  }
  return [...out.values()];
}

function matchCheckToExpected(check, expected) {
  const key = str(check.hypothesis_key || check.hypothesisKey);
  if (key) return expected.find((e) => e.hypothesis_key === key) || null;
  const text = norm(check.hypothesis || check.statement || "");
  if (text) {
    const exact = expected.find((e) => norm(e.statement) === text);
    if (exact) return exact;
    for (const e of expected) {
      const a = norm(e.statement), b = text;
      if (a && (a.includes(b) || b.includes(a))) return e;
    }
  }
  // Backward-compatible fallback for old (pre-hypothesis_key) gate outputs:
  // only accept a unique, reasonably similar hypothesis within the same equation.
  if (!text) return null;
  let best = null, bestScore = 0, ties = 0;
  for (const e of expected) {
    if (check.equation && str(e.equation) !== str(check.equation)) continue;
    const score = L.textSimilarity(text, e.statement);
    if (score > bestScore) { best = e; bestScore = score; ties = 1; }
    else if (score === bestScore && score > 0) ties++;
  }
  return best && bestScore >= 0.55 && ties === 1 ? best : null;
}

function publicTextOf(item) {
  return str(item?.statement || item?.question);
}

function evidenceInPublic(evidence, publicText) {
  const ev = norm(evidence), pub = norm(publicText);
  return Boolean(ev && pub && pub.includes(ev));
}

function reconcileRequiredHypothesisChecks({ checks = [], ctx, usedEquations, publicText }) {
  const expected = expectedHypotheses(ctx, usedEquations);
  const byKey = new Map();
  const extra = [];
  for (const check of checks) {
    const exp = matchCheckToExpected(check, expected);
    if (!exp) { extra.push(check); continue; }
    if (!byKey.has(exp.hypothesis_key)) byKey.set(exp.hypothesis_key, { check, exp });
  }
  const reconciled = [];
  const missing = [];
  const invalidEvidence = [];
  for (const exp of expected) {
    const hit = byKey.get(exp.hypothesis_key);
    if (!hit) { missing.push(exp); continue; }
    const c = hit.check;
    const applicable = c.applicable !== false;
    let stated = c.stated_in_public === true;
    const evidence = str(c.public_evidence || c.publicEvidence || "");
    let evidenceValid = false;
    if (stated) {
      evidenceValid = evidenceInPublic(evidence, publicText);
      if (!evidenceValid) {
        invalidEvidence.push({ equation: exp.equation, hypothesis_key: exp.hypothesis_key, hypothesis: exp.statement, public_evidence: evidence });
        stated = false;
      }
    }
    reconciled.push({
      ...c,
      equation: exp.equation,
      hypothesis_key: exp.hypothesis_key,
      hypothesis: str(c.hypothesis || c.statement || exp.statement),
      applicable,
      stated_in_public: stated,
      evidence_valid: evidenceValid,
    });
  }
  return { expected, checks: reconciled, extras: extra, missing, invalidEvidence };
}

function semanticVerdictOfEquation(ctx, equation) {
  const eq = (ctx.lean_verified_equations || []).find((e) => str(e.equation) === str(equation));
  if (!eq) return { equation: str(equation), found: false, semantic_status: "unknown", semantic_review_status: "unknown", effective_status: "unknown", semantic_verified: false };
  const reviewStatus = str(eq.semantic_review?.status || "unknown");
  const semanticStatus = str(eq.semantic_status || "unknown");
  const semanticVerified = semanticStatus === "reviewed" && reviewStatus === "passed";
  const effectiveStatus = semanticVerified ? "passed"
    : reviewStatus === "blocked" ? "blocked"
    : (semanticStatus === "changes_requested" || reviewStatus === "changes_requested") ? "changes_requested"
    : reviewStatus === "passed" ? "rule_audit_passed_only"
    : "unknown";
  return {
    equation: str(equation), found: true, semantic_status: semanticStatus, semantic_review_status: reviewStatus,
    effective_status: effectiveStatus, semantic_verified: semanticVerified,
  };
}

function worstSemanticStatus(statuses) {
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.includes("changes_requested")) return "changes_requested";
  if (statuses.includes("rule_audit_passed_only")) return "rule_audit_passed_only";
  if (statuses.includes("unknown") || statuses.length === 0) return "unknown";
  if (statuses.every((x) => x === "passed")) return "passed";
  return statuses[0];
}

/**
 * Split "source supports this derivation", "the Lean expression is
 * kernel-verified" and "Lean actually proves this derivation under a
 * semantically verified formalization". A `kernel_verified_derivation` claim is
 * coerced to false unless every equation it depends on has semanticStatus
 * `reviewed` AND semanticReview.status `passed`.
 */
function applySemanticEvidenceRules({ derivationChecks = [], ctx, usedEquations = [] }) {
  const gaps = [];
  const out = derivationChecks.map((d) => {
    const listed = Array.isArray(d.equations) ? d.equations.map(str).filter(Boolean) : [];
    const inferred = listed.length ? listed : L.extractEquationNumbers(d.claim || "");
    const eqStatuses = (inferred.length ? inferred : usedEquations.map(str)).map((eq) => semanticVerdictOfEquation(ctx, eq));
    const semanticStatus = worstSemanticStatus(eqStatuses.map((x) => x.effective_status));
    const allSemanticVerified = eqStatuses.length > 0 && eqStatuses.every((x) => x.semantic_verified);
    const requestedKernel = d.kernel_verified_derivation === true;
    const kernelDerivation = requestedKernel && allSemanticVerified;
    const supportedSource = d.supported_by_source === true;
    if (supportedSource && !kernelDerivation) {
      gaps.push({
        type: "semantic_unverified_derivation", claim: str(d.claim), equations: eqStatuses.map((x) => x.equation),
        semantic_status: semanticStatus, kernel_verified_derivation: false,
        note: "source-supported but not Lean semantic-verified" + (requestedKernel ? "; model claimed kernel_verified_derivation=true, coerced to false" : ""),
      });
    } else if (requestedKernel && !allSemanticVerified) {
      gaps.push({
        type: "unsupported_kernel_derivation", claim: str(d.claim), equations: eqStatuses.map((x) => x.equation),
        semantic_status: semanticStatus, kernel_verified_derivation: false,
      });
    }
    return {
      claim: str(d.claim),
      equations: inferred,
      supported_by_source: supportedSource,
      kernel_verified_expression: d.kernel_verified_expression === true,
      kernel_verified_derivation: kernelDerivation,
      semantic_review_status: semanticStatus,
      note: str(d.note),
    };
  });
  return { checks: out, gaps };
}

module.exports = {
  expectedHypotheses, matchCheckToExpected, reconcileRequiredHypothesisChecks,
  semanticVerdictOfEquation, applySemanticEvidenceRules, evidenceInPublic, publicTextOf,
};

"use strict";

/**
 * Lean-verified mathematics as calibration for question generation and as the
 * ground truth for the post-generation Lean math gate.
 *
 * Data source: scripts/export-textbook-lean.js writes a snapshot from the
 * textbook-lean SQLite workspace(s) (kernel-verified equations + assumptions +
 * semantic-review status + limitations + derivation pointers).
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const DEFAULT_SNAPSHOT = path.join(REPO_ROOT, "data", "lean", "gfd-textbook-lean-snapshot.json");

const str = (v) => String(v == null ? "" : v).trim();
const norm = (s) => str(s).replace(/\s+/g, " ");

// Equation numbers cited in public text or rationale, e.g. "(15.3)", "15.10", "15.30a".
const EQ_NUM_RE = /(?:\(?\b)(1[0-9]|2[0-9]|[1-9])\.(\d{1,2})([a-z]?)\b\)?/g;

function extractEquationNumbers(text) {
  const out = new Set();
  const s = str(text);
  EQ_NUM_RE.lastIndex = 0;
  let m;
  const isSectionRef = (idx) => /(?:Section|Sec\.|§|Chapter|Ch\.)\s*$/i.test(s.slice(Math.max(0, idx - 24), idx));
  while ((m = EQ_NUM_RE.exec(s))) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 30 && !isSectionRef(m.index)) out.add(`${m[1]}.${m[2]}${m[3] || ""}`);
  }
  // Expand ranges like "(15.17)–(15.19)" or "15.17-15.19" (same chapter, short span) so
  // that the gates see the intermediate equations too.
  const rangeRe = /(\d{1,2})\.(\d{1,2})[a-z]?\)?\s*[–—\-]\s*\(?(\d{1,2})\.(\d{1,2})[a-z]?/g;
  let r;
  while ((r = rangeRe.exec(s))) {
    const c1 = Number(r[1]), a = Number(r[2]), c2 = Number(r[3]), b = Number(r[4]);
    if (c1 === c2 && c1 >= 1 && c1 <= 30 && b > a && b - a <= 30 && !isSectionRef(r.index)) for (let k = a; k <= b; k++) out.add(`${c1}.${k}`);
  }
  return [...out].sort((x, y) => { const ax = x.match(/^(\d+)\.(\d+)([a-z]?)$/), ay = y.match(/^(\d+)\.(\d+)([a-z]?)$/); if (!ax || !ay) return x.localeCompare(y); return Number(ax[1]) - Number(ay[1]) || Number(ax[2]) - Number(ay[2]) || String(ax[3]).localeCompare(String(ay[3])); });
}

function loadLeanSnapshot(file = DEFAULT_SNAPSHOT) {
  const p = path.resolve(file);
  if (!fs.existsSync(p)) throw new Error(`Lean snapshot not found: ${p} (run scripts/export-textbook-lean.js or pass --lean-snapshot=)`);
  const raw = fs.readFileSync(p, "utf8");
  const snap = JSON.parse(raw);
  if (!snap || !Array.isArray(snap.equations)) throw new Error(`Lean snapshot invalid: ${p}`);
  snap.snapshotPath = p;
  snap.sha256 = crypto.createHash("sha256").update(raw).digest("hex");
  return snap;
}

function chapterOfSection(sectionKey) {
  return str(sectionKey).split(".")[0];
}

function equationsForSection(snapshot, sectionKey) {
  const key = str(sectionKey);
  return (snapshot.equations || []).filter((e) => e.sectionKey === key);
}

function verifiedForSection(snapshot, sectionKey) {
  return equationsForSection(snapshot, sectionKey).filter((e) => e.leanVerified);
}

function unverifiedForSection(snapshot, sectionKey) {
  return equationsForSection(snapshot, sectionKey).filter((e) => !e.leanVerified);
}

function compactAssumption(a) {
  return {
    statement: str(a.statement),
    kind: str(a.kind || "other"),
    explicitInSource: !!a.explicitInSource,
    necessary: !!a.necessaryForTheorem,
    formalizationSideCondition: !!a.introducedDuringFormalization,
    explanation: str(a.explanation || "").slice(0, 220),
  };
}

function equationReference(e, { includeReview = true, includeDerivation = true } = {}) {
  return {
    equation: e.equationNumber || e.label,
    raw_latex: e.rawLatex,
    normalized: e.normalized || undefined,
    lean_declaration: e.declaration ? `${e.declaration.kind || "theorem"} ${e.declaration.name}` : null,
    source_equation_numbers: e.declaration?.sourceEquationNumbers || [],
    semantic_status: e.semanticStatus,
    semantic_review: includeReview && e.semanticReview ? {
      status: e.semanticReview.status,
      recommendation: e.semanticReview.recommendation || undefined,
      additional_assumptions: e.semanticReview.additionalAssumptions || [],
    } : undefined,
    assumptions: (e.assumptions || []).filter((a) => a.statement).map(compactAssumption),
    limitations: e.limitations || [],
    derivation: includeDerivation && e.derivation ? {
      title: e.derivation.title,
      summary: e.derivation.summary,
      status: e.derivation.status,
      unresolved_questions: e.derivation.unresolvedQuestions || [],
    } : undefined,
  };
}

/**
 * Reference block injected into question generation (pre-generation calibration).
 * Kernel-verified equations only; unverified ones are listed as "do not silently rely on".
 */
function generationReference(snapshot, sectionKey, { blockText = "", smallChain = null } = {}) {
  const verified = verifiedForSection(snapshot, sectionKey);
  const unverified = unverifiedForSection(snapshot, sectionKey);
  if (!verified.length && !unverified.length) return null;
  const numeric = Number(chapterOfSection(sectionKey));
  const norm = (t) => str(t).replace(/\s+/g, "");
  const blockNorm = norm(blockText);
  const chainNorm = norm(JSON.stringify(smallChain || {}));
  const text = [blockText, JSON.stringify(smallChain || {})].join(" ");
  // Block-scope evidence must be specific: the equation number itself, or a
  // substantial normalized fragment of its LaTeX — NOT generic symbols like f/ρ
  // that appear everywhere and would pull the whole section into every block.
  const score = (e) => {
    let s = 0;
    const num = e.equationNumber || "";
    if (num && new RegExp(`(^|[^0-9.])${num.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9]|$)`).test(text)) s += 10;
    const raw = norm(e.rawLatex || "");
    const core = raw.replace(/^\$|\$$/g, "").slice(0, 48);
    if (core.length >= 14 && (blockNorm.includes(core) || chainNorm.includes(core))) s += 6;
    return s;
  };
  const ordered = verified.slice().map((e) => ({ e, s: score(e) })).sort((a, b) => b.s - a.s);
  // BLOCK-SCOPED: only equations whose number appears in this block's text/small chain
  // (or that score on the block's symbols) may be used as premises/values. Other
  // section equations are context only — importing a later result into this block
  // creates a source-scope defect (caught by quality audit).
  const hasBlock = str(blockText).length > 0 || Boolean(smallChain);
  const inBlock = (hasBlock ? ordered.filter((x) => x.s > 0) : ordered).map((x) => x.e);
  const contextOnly = (hasBlock ? ordered.filter((x) => x.s <= 0) : []).map((x) => x.e);
  const maxEq = 14;
  const included = inBlock.slice(0, maxEq);
  const ctxIncluded = contextOnly.slice(0, Math.max(0, maxEq - included.length));
  const ref = (e) => equationReference(e, { includeReview: true, includeDerivation: true });
  return {
    source: "textbook-lean (kernel-verified Lean 4 + Mathlib)",
    section: sectionKey,
    block_scope_rule: "ONLY the `verified_equations` whose equation number or formula appears in THIS block's text/small_chain may be used as premises, values or option claims. `section_context_equations` belong to other blocks of the same section: do NOT import them into this block's items (not as exact formulas, limits, or derived results) unless this block's own text/small_chain already states them. Using a later-section/later-block result here is a source-scope defect even if Lean proves it.",
    note: "Authoritative for the formulas it covers. Any public stem/option/statement that uses one of these equations must state the equation's physical/model preconditions (from `assumptions`: nonzero f/rho0/H, g'>=0, Boussinesq/f-plane, nonzero density gradient, etc.) whenever the claim depends on them. Never contradict a verified expression; `limitations` and `semantic_status` bound what the formalization actually claims (e.g. definitional record vs a proved derivation).",
    verified_equations: included.map(ref),
    section_context_equations: ctxIncluded.map(ref),
    verified_omitted_for_length: Math.max(0, verified.length - included.length - ctxIncluded.length),
    unverified_equations_do_not_rely_on: unverified.map((e) => ({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex, formalization_status: e.formalizationStatus })),
    _meta: { sectionKey, chapter: String(numeric) },
  };
}

/** Everything a post-generation math auditor needs for one item. */
function gateContext(snapshot, question) {
  const sectionKey = str(question.sectionKey || "");
  const verified = verifiedForSection(snapshot, sectionKey);
  const unverified = unverifiedForSection(snapshot, sectionKey);
  const itemText = [
    question.question, question.statement, question.referenceAnswer, question.rationale,
    ...(Array.isArray(question.options) ? question.options.map((o) => o.text) : []),
    ...(Array.isArray(question.assumptions) ? question.assumptions : []),
  ].join("\n");
  const cited = extractEquationNumbers(itemText);
  const verifiedNums = new Set(verified.map((e) => e.equationNumber).filter(Boolean));
  const unverifiedNums = new Set(unverified.map((e) => e.equationNumber).filter(Boolean));
  const allNums = new Set([...verifiedNums, ...unverifiedNums]);
  return {
    section_key: sectionKey,
    section_title: question.sectionTitle || "",
    cited_equation_numbers: cited,
    cited_verified: cited.filter((n) => verifiedNums.has(n)),
    cited_unverified: cited.filter((n) => unverifiedNums.has(n)),
    cited_unknown: cited.filter((n) => !allNums.has(n)),
    lean_verified_equations: verified.map((e) => equationReference(e, { includeReview: true, includeDerivation: true })),
    lean_unverified_equations: unverified.map((e) => ({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex, formalization_status: e.formalizationStatus })),
  };
}

function itemForLeanAudit(question) {
  return {
    questionId: question.questionId,
    kind: question.kind,
    variant: question.variant,
    question: question.kind === "trueFalse" ? undefined : question.question,
    statement: question.kind === "trueFalse" ? (question.statement || question.question) : undefined,
    options: Array.isArray(question.options) ? question.options.map((o) => ({ label: o.label, text: o.text })) : [],
    reference_answer: question.referenceAnswer || question.reference_answer || "",
    key: question.kind === "trueFalse" ? question.expectedAnswer : (question.kind === "multiChoice" ? question.correctOptions : (question.kind === "singleChoice" ? question.correctOption : null)),
    rationale: question.rationale || "",
    assumptions: question.assumptions || [],
    focus_point: question.focusPoint || question.focus_point || "",
    counterexample: question.counterexample || undefined,
  };
}

function promptHash(question, context, promptText) {
  return crypto.createHash("sha1").update(JSON.stringify({ q: itemForLeanAudit(question), c: context, p: promptText })).digest("hex");
}

module.exports = {
  REPO_ROOT, DEFAULT_SNAPSHOT,
  extractEquationNumbers, loadLeanSnapshot, chapterOfSection,
  equationsForSection, verifiedForSection, unverifiedForSection,
  generationReference, gateContext, itemForLeanAudit, promptHash,
};

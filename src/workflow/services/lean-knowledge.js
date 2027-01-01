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
    // 7.3\times 10^{-5} / 7.3e-5 is a decimal magnitude, not equation (7.3).
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 14);
    if (/^\s*(?:\\times|×|[eE][-+]?\d)/.test(after)) continue;
    if ((m[3] === "e" || m[3] === "E") && /^[-+]?\d/.test(after.trimStart())) continue;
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

// Chapter-4 source labels that have no separate Lean node. They are *unverified
// source equations*, not hallucinated citations: the gate should report a coverage
// gap (pass_with_gaps / needs_lean_formalization), not a material `cited_unknown`.
const SOURCE_ONLY_EQUATIONS = {
  "4.21a": "Primitive horizontal x-momentum (4.21a); textbook-lean formalizes 4.21c–e, not a separate 4.21a node.",
  "4.21b": "Primitive horizontal y-momentum (4.21b); textbook-lean formalizes 4.21c–e, not a separate 4.21b node.",
};
// Composite labels used for a displayed group; expand to the component equations.
const EQUATION_GROUP_ALIASES = {
  "4.7": ["4.7a", "4.7b", "4.7c"],
  "4.21": ["4.21a", "4.21b", "4.21c", "4.21d", "4.21e"],
};

function snapshotEquationMaps(snapshot) {
  const verified = new Map();
  const unverified = new Map();
  for (const e of snapshot.equations || []) {
    if (!e.equationNumber) continue;
    (e.leanVerified ? verified : unverified).set(e.equationNumber, e);
  }
  return { verified, unverified };
}

function sourceOnlyEquation(num) {
  return SOURCE_ONLY_EQUATIONS[num] ? {
    equation: num, raw_latex: "", formalization_status: "source_only", note: SOURCE_ONLY_EQUATIONS[num],
  } : null;
}

/**
 * Resolve explicit equation citations globally (not just in the current section),
 * expand composite labels such as (4.21) or (4.7), and distinguish verified,
 * unverified, source-only (known source label without a Lean node) and unknown.
 */
function resolveCitedNumbers(snapshot, cited) {
  const { verified, unverified } = snapshotEquationMaps(snapshot);
  const verifiedOut = new Set(), unverifiedOut = new Set(), unknownOut = new Set(), groups = new Set();
  const addOne = (num) => {
    if (verified.has(num)) { verifiedOut.add(num); return; }
    if (unverified.has(num)) { unverifiedOut.add(num); return; }
    if (SOURCE_ONLY_EQUATIONS[num]) { unverifiedOut.add(num); return; }
    const children = EQUATION_GROUP_ALIASES[num];
    if (children) {
      groups.add(num);
      let any = false;
      for (const c of children) {
        if (verified.has(c)) { verifiedOut.add(c); any = true; }
        else if (unverified.has(c) || SOURCE_ONLY_EQUATIONS[c]) { unverifiedOut.add(c); any = true; }
      }
      if (!any) unknownOut.add(num);
      return;
    }
    unknownOut.add(num);
  };
  for (const num of cited || []) addOne(num);
  return {
    cited_verified: [...verifiedOut].sort(),
    cited_unverified: [...unverifiedOut].sort(),
    cited_unknown: [...unknownOut].sort(),
    cited_groups: [...groups].sort(),
  };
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

const wordsOf = (s) => new Set(str(s).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").split(/\s+/).filter((w) => w.length >= 2));
function textSimilarity(a, b) {
  const A = wordsOf(a), B = wordsOf(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const w of A) if (B.has(w)) hit++;
  return hit / Math.min(A.size, B.size);
}

function compactAssumption(a) {
  return {
    statement: str(a.statement),
    kind: str(a.kind || "other"),
    explicitInSource: !!a.explicitInSource,
    necessary: !!a.necessaryForTheorem,
    formalizationSideCondition: !!a.introducedDuringFormalization,
    leanRepresentation: a.leanRepresentation == null ? null : str(a.leanRepresentation),
    explanation: str(a.explanation || "").slice(0, 220),
  };
}

/**
 * Hypotheses that Lean actually needs for an equation, including the
 * formalization-only mathematical/range restrictions that the source may omit.
 * `source_unclear_hypotheses` is the subset a question/chain must surface when
 * it relies on that equation: not explicit in the source, or requested only by
 * the semantic review. `explicit-in-source` entries are retained for completeness.
 */
function requiredHypothesesForEquation(e) {
  const out = [];
  let ai = 0;
  for (const a of (e.assumptions || []).filter((x) => x.statement)) {
    if (!a.necessaryForTheorem) continue;
    const implicit = !a.explicitInSource || !!a.introducedDuringFormalization;
    out.push({
      id: `${e.equationNumber || e.label}:${a.leanRepresentation || `assumption-${ai}`}`,
      equation: e.equationNumber || e.label,
      source: "assumption",
      statement: str(a.statement),
      kind: str(a.kind || "other"),
      lean_representation: a.leanRepresentation == null ? null : str(a.leanRepresentation),
      explicit_in_source: !!a.explicitInSource,
      introduced_during_formalization: !!a.introducedDuringFormalization,
      source_clarity: implicit ? "not-explicit-in-source" : "explicit-in-source",
      explanation: str(a.explanation || "").slice(0, 260),
    });
    ai++;
  }
  // Semantic review additional assumptions: the reviewer's explicit judgement
  // about conditions the source/formalization does not state clearly. Dedupe
  // them against the structured Lean assumptions where they say the same thing.
  const sem = e.semanticReview || null;
  (sem?.additionalAssumptions || []).map(str).filter(Boolean).forEach((s, i) => {
    if (out.some((x) => textSimilarity(x.statement, s) >= 0.55)) return;
    out.push({
      id: `${e.equationNumber || e.label}:semantic-review-${i}`,
      equation: e.equationNumber || e.label,
      source: "semantic-review",
      statement: s,
      kind: "semantic-review-additional",
      lean_representation: null,
      explicit_in_source: false,
      introduced_during_formalization: null,
      source_clarity: "semantic-review-additional",
      explanation: `Semantic review (${sem.status || e.semanticStatus || "unknown"}${sem.recommendation ? `, ${sem.recommendation}` : ""}) lists this condition as needed; the source text/formalization does not state it clearly.`,
      semantic_status: sem.status || e.semanticStatus || null,
      semantic_recommendation: sem.recommendation || null,
    });
  });
  return out;
}

function hypothesisKey(h) {
  const statement = str(h?.statement || h?.hypothesis || "").replace(/\s+/g, " ").trim();
  const id = str(h?.id || h?.hypothesis_id || h?.lean_representation || "");
  return "hk_" + crypto.createHash("sha1").update(`${h?.equation || ""}|${id}|${statement}`).digest("hex").slice(0, 12);
}

function collectRequiredHypotheses(equations) {
  const seen = new Set();
  const out = [];
  for (const e of equations) {
    for (const h of requiredHypothesesForEquation(e)) {
      const k = `${h.equation}::${h.lean_representation || ""}::${str(h.statement).replace(/\s+/g, " ").toLowerCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(h);
    }
  }
  return out;
}

function equationReference(e, { includeReview = true, includeDerivation = true, includeRequired = true } = {}) {
  const required = includeRequired ? requiredHypothesesForEquation(e) : [];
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
    ...(includeRequired ? {
      required_hypotheses: required,
      source_unclear_hypotheses: required.filter((h) => h.source_clarity !== "explicit-in-source"),
    } : {}),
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
  // Cross-section equations explicitly cited in this block are legitimate scope:
  // include the verified ones (or record known source-only/unverified labels).
  const citationText = [blockText, JSON.stringify(smallChain || "")].join("\n");
  const cited = extractEquationNumbers(citationText);
  const resolved = resolveCitedNumbers(snapshot, cited);
  const maps = snapshotEquationMaps(snapshot);
  const sectionNums = new Set(verified.map((e) => e.equationNumber).filter(Boolean));
  const alreadyIn = new Set(inBlock.map((e) => e.equationNumber).filter(Boolean));
  const crossVerified = resolved.cited_verified
    .filter((n) => !sectionNums.has(n) && !alreadyIn.has(n))
    .map((n) => maps.verified.get(n)).filter(Boolean);
  const crossUnverified = resolved.cited_unverified
    .map((n) => maps.unverified.get(n) || sourceOnlyEquation(n)).filter(Boolean)
    .filter((e) => !unverified.some((x) => (x.equationNumber || x.label) === (e.equationNumber || e.equation || e.label)));
  const maxEq = 14;
  const included = [...inBlock, ...crossVerified].slice(0, maxEq);
  const ctxIncluded = contextOnly.slice(0, Math.max(0, maxEq - included.length));
  // Per-equation hypothesis lists would duplicate the block-level lists below;
  // keep them in the gate context only, and expose block-level lists for generation.
  const ref = (e) => equationReference(e, { includeReview: true, includeDerivation: true, includeRequired: false });
  const requiredHypotheses = collectRequiredHypotheses(included);
  const sourceUnclearHypotheses = requiredHypotheses.filter((h) => h.source_clarity !== "explicit-in-source");
  const unverifiedList = [...unverified, ...crossUnverified];
  return {
    source: "textbook-lean (kernel-verified Lean 4 + Mathlib)",
    section: sectionKey,
    block_scope_rule: "ONLY the `verified_equations` whose equation number or formula appears in THIS block's text/small_chain (including a cross-section equation explicitly cited in this block) may be used as premises, values or option claims. `section_context_equations` belong to other blocks of the same section: do NOT import them into this block's items (not as exact formulas, limits, or derived results) unless this block's own text/small_chain already states them. Using a later-section/later-block result here is a source-scope defect even if Lean proves it.",
    note: "Authoritative for the formulas it covers. Any public stem/option/statement that uses one of these equations must state its physical/model preconditions and required hypotheses (from `required_hypotheses`; especially the `source_unclear_hypotheses`: mathematical range restrictions, nonzero denominators, smoothness/Taylor sets, and model assumptions the source may not state clearly) whenever the claim depends on them. Never contradict a verified expression; `limitations` and `semantic_status` bound what the formalization actually claims (e.g. definitional record vs a proved derivation).",
    verified_equations: included.map(ref),
    section_context_equations: ctxIncluded.map(ref),
    cross_section_equations: crossVerified.map((e) => e.equationNumber),
    required_hypotheses: requiredHypotheses,
    source_unclear_hypotheses: sourceUnclearHypotheses,
    verified_omitted_for_length: Math.max(0, verified.length - included.length - ctxIncluded.length),
    unverified_equations_do_not_rely_on: unverifiedList.map((e) => ({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex || "", formalization_status: e.formalizationStatus, ...(e.note ? { note: e.note } : {}) })),
    _meta: { sectionKey, chapter: String(numeric) },
  };
}

const CONDITION_COVERAGE_RULES = [
  {
    id: "incompressibility",
    statement: /incompress|div(?:ergence)?[- ]?free|\\partial\s*u\s*\/?\s*\\partial\s*x.*\\partial\s*v/i,
    conditions: /incompress|不可压|div(?:ergence)?[- ]?free|连续方程|\\partial\s*(?:\\langle\s*u\s*\\rangle|u)\s*\/?\s*\\partial\s*x/i,
    usage: /incompress|不可压|flux|通量|散度|divergence|\\partial\s*(?:\\langle\s*u\s*\\rangle|u)\s*\/?\s*\\partial\s*x/i,
  },
  {
    id: "mean-field-extraction",
    statement: /mean[\s-]?fields?.*(?:pull|extract|outside|fixed|invariant)|\\langle\s*\\langle\s*u\s*\\rangle\s*v|mean-field extraction/i,
    conditions: /pull(?:ed)?\s+out|extract|提出|取出|\\langle\s*\\langle\s*u\s*\\rangle\s*v/i,
    usage: /pull(?:ed)?\s+out|extract|提出|取出|\\langle\s*\\langle\s*u\s*\\rangle\s*v/i,
  },
  {
    id: "zero-mean-fluctuation",
    statement: /zero[- ]mean|fluctuations?.*(?:zero|vanish)|\\langle\s*u\s*(?:\^)?\s*(?:\\prime|'|′)?\s*\\rangle\s*=\s*0/i,
    conditions: /零均值|zero[- ]mean|平均值.*(?:零|0)|\\langle\s*u\s*(?:\^)?\s*(?:\\prime|'|′)?\s*\\rangle\s*=\s*0/i,
    usage: /零均值|zero[- ]mean|\\langle\s*u\s*(?:\^)?\s*(?:\\prime|'|′)?\s*\\rangle\s*=\s*0/i,
  },
  {
    id: "linearity",
    statement: /linear(?:ity)? of (?:the )?averag|averaging operator.*linear|\\langle\s*a\s*f\s*\+\s*b\s*g/i,
    conditions: /线性|linear/i,
    usage: /线性|linear/i,
  },
  {
    id: "idempotence",
    statement: /idempot|\\langle\s*\\langle\s*a?\s*\\rangle\s*\\rangle|mean[\s-]?field.*invariant/i,
    conditions: /幂等|idempot|平均场.*不变|mean[\s-]?field.*(?:invariant|fixed)/i,
    usage: /幂等|idempot|平均场.*不变|mean[\s-]?field.*(?:invariant|fixed)/i,
  },
  {
    id: "derivative-commutation",
    statement: /commut(?:e|es|ing|ation).*(?:deriv|differential)|averaging.*commut|\\partial.*\\langle/i,
    conditions: /可交换|commut/i,
    usage: /可交换|commut/i,
  },
  {
    id: "constant-coefficients",
    statement: /independent of the averaging variable|pulled? outside averages|(?:f|nu|ρ0|rho0).*(?:constant|independent)/i,
    conditions: /常[数系]|constant|independent of the averaging|与平均变量无关/i,
    usage: /常[数系]|constant|independent of the averaging|与平均变量无关|无关/i,
  },
  {
    id: "differentiability",
    statement: /differentiab|smooth|sufficiently.*deriv|C\s*[²2]/i,
    conditions: /可微|光滑|differentiab|smooth/i,
    usage: /可微|光滑|differentiab|smooth/i,
  },
];

/**
 * Deterministic, deliberately conservative warnings for the block-logic stage:
 * when a physical/mathematical condition from lean_reference is clearly present
 * in a hypothesis statement, require a matching condition phrase in
 * small_chain.conditions AND a mention in steps/result. Unclassified
 * hypotheses are not warned about (LLM/manual review still needed).
 */
function leanCoverageWarnings(smallChain, leanReference) {
  if (!smallChain || !leanReference) return [];
  const conditions = str((smallChain.conditions || []).join(" \n "));
  const steps = str([...(smallChain.steps || []), smallChain.result || ""].join(" \n "));
  const eqSet = new Set((leanReference.verified_equations || []).map((e) => e.equation));
  const out = [];
  const seen = new Set();
  for (const h of leanReference.required_hypotheses || []) {
    if (eqSet.size && h.equation && !eqSet.has(h.equation)) continue;
    for (const rule of CONDITION_COVERAGE_RULES) {
      if (!rule.statement.test(h.statement || "")) continue;
      const key = `${rule.id}::${h.equation || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const inConditions = rule.conditions.test(conditions);
      const inSteps = rule.usage.test(steps);
      if (!inConditions || !inSteps) {
        out.push({
          equation: h.equation || "", hypothesis_key: h.hypothesis_key || hypothesisKey(h),
          condition: rule.id, missing: !inConditions ? (inSteps ? "conditions" : "conditions+steps") : "steps",
          statement: str(h.statement).slice(0, 220),
        });
      }
      break;
    }
  }
  return out;
}

/** Everything a post-generation math auditor needs for one item. */
function gateContext(snapshot, question) {
  const sectionKey = str(question.sectionKey || "");
  const sectionVerified = verifiedForSection(snapshot, sectionKey);
  const sectionUnverified = unverifiedForSection(snapshot, sectionKey);
  const maps = snapshotEquationMaps(snapshot);
  const itemText = [
    question.question, question.statement, question.referenceAnswer, question.rationale,
    question.thinking, question.counterexample ? JSON.stringify(question.counterexample) : "",
    ...(Array.isArray(question.options) ? question.options.map((o) => o.text) : []),
    ...(Array.isArray(question.assumptions) ? question.assumptions : []),
  ].join("\n");
  const cited = extractEquationNumbers(itemText);
  const resolved = resolveCitedNumbers(snapshot, cited);
  const seenVerified = new Set(), seenUnverified = new Set();
  const ctxVerified = [];
  for (const e of sectionVerified) {
    if (seenVerified.has(e.equationNumber)) continue;
    seenVerified.add(e.equationNumber); ctxVerified.push(e);
  }
  for (const num of resolved.cited_verified) {
    if (seenVerified.has(num)) continue;
    const e = maps.verified.get(num);
    if (e) { seenVerified.add(num); ctxVerified.push(e); }
  }
  const ctxUnverified = [];
  for (const e of sectionUnverified) {
    if (seenUnverified.has(e.equationNumber)) continue;
    seenUnverified.add(e.equationNumber); ctxUnverified.push({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex, formalization_status: e.formalizationStatus });
  }
  for (const num of resolved.cited_unverified) {
    if (seenUnverified.has(num)) continue;
    seenUnverified.add(num);
    const e = maps.unverified.get(num);
    if (e) ctxUnverified.push({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex, formalization_status: e.formalizationStatus });
    else { const s = sourceOnlyEquation(num); if (s) ctxUnverified.push(s); }
  }
  const requiredHypotheses = collectRequiredHypotheses(ctxVerified).map((h) => ({ ...h, hypothesis_key: h.hypothesis_key || hypothesisKey(h) }));
  return {
    section_key: sectionKey,
    section_title: question.sectionTitle || "",
    cited_equation_numbers: cited,
    cited_verified: resolved.cited_verified,
    cited_unverified: resolved.cited_unverified,
    cited_unknown: resolved.cited_unknown,
    cited_groups: resolved.cited_groups,
    cross_section_equations: ctxVerified.filter((e) => e.sectionKey && e.sectionKey !== sectionKey).map((e) => e.equationNumber),
    // Per-equation hypothesis lists duplicate the top-level entries; the gate
    // reads the top-level `required_hypotheses` / `source_unclear_hypotheses`
    // (each entry names its equation) and the per-equation assumptions.
    lean_verified_equations: ctxVerified.map((e) => equationReference(e, { includeReview: true, includeDerivation: true, includeRequired: false })),
    lean_unverified_equations: ctxUnverified,
    required_hypotheses: requiredHypotheses,
    source_unclear_hypotheses: requiredHypotheses.filter((h) => h.source_clarity !== "explicit-in-source"),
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
    thinking: question.thinking || "",
    counterexample: question.counterexample || undefined,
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
  requiredHypothesesForEquation, collectRequiredHypotheses, hypothesisKey, textSimilarity,
  resolveCitedNumbers, snapshotEquationMaps, SOURCE_ONLY_EQUATIONS, EQUATION_GROUP_ALIASES,
  generationReference, gateContext, itemForLeanAudit, promptHash, leanCoverageWarnings,
};

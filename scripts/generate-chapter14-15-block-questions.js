#!/usr/bin/env node
"use strict";

/**
 * Block-based QA round (legacy round id: chapter14-15-block-qa-round; also used
 * for Chapters 1–3 via --target-prefixes=1.,2.,3. and 13–16).
 *
 * Pipeline per chunk:
 *   section chain (audited against source) → per-inner-block logic
 *   (assigned section-chain steps + block small chain) → per block:
 *   N >= 1 base QA (N chosen by the model, <= small_chain.steps.length; the
 *   union of base chain_step_ids must cover the block's whole small chain)
 *   + for EACH base QA exactly 1 trap QA, 1 true/false, 1 single choice,
 *   1 multiple choice (same knowledge point).
 *
 * Ch1–3 note: old legacy-section-v1 rows had exactly 1 base QA per chunk/section;
 * the new block round replaces them with >=1 base QA per inner block (often 2–4).
 *
 * Artifacts written:
 *   step 04-knowledge-questions/<run>/block-logic.jsonl
 *   step 04-knowledge-questions/<run>/section-questions.jsonl  (rows for 14/15 replaced)
 *   step 04-knowledge-questions/<run>/section-questions/<chunk>.json
 *   step 07-answer/<run>/answers.jsonl + step 08-thinking/<run>/thinking.jsonl (trap QA refs for 14/15)
 */

const fs = require("fs");
const path = require("path");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { loadTextbookErrors, activeErrorsForChunk } = require("../src/workflow/services/textbook-errors");
const { isIntroductionChunk, detectSourceScaffolding } = require("../src/workflow/services/question-contract");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, safeFilename } = require("../src/workflow/services/store");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const { extractJson, validateChain, evidenceMatches } = require("./generate-section-logic-questions");
const leanKnowledge = require("../src/workflow/services/lean-knowledge");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = arg("run-id", "section-chunks-review-v1");
const ROUND = "chapter14-15-block-qa-round";
const VERSION = "block-qa-v2";
const BLOCK_LOGIC_VERSION = "block-qa-v1";
// Prompt content is part of the QA cache identity: changing block-qa-set.md
// (e.g. new cross-type defect lessons) must invalidate old question sets even
// though questionSetVersion remains block-qa-v2 for existing data.
const QA_PROMPT_REV = require("crypto").createHash("sha256").update(getPrompt("block-qa-set")?.currentText || "").digest("hex").slice(0, 12);
const BLOCK_LOGIC_PROMPT_REV = require("crypto").createHash("sha256").update(getPrompt("block-logic")?.currentText || "").digest("hex").slice(0, 12);
// Default iteration scope: chapters 15 and 16. Use --sections=... for an explicit
// subset of these, or --target-prefixes=13.,14. to widen the chapter scope itself.
const TARGET_PREFIXES = String(arg("target-prefixes", "15.,16.")).split(",").map((x) => x.trim()).filter(Boolean);
// When set, base/trap items keep referenceAnswer/validation data but their
// separate `answer` and `thinking` fields and step 07/08 reference artifacts are
// NOT generated/stored for this round (benchmark correctness can be checked first).
const DEFER_QA_ANSWER_THINKING = arg("defer-qa-answer-thinking", "0") === "1";
// Emergency retry option for a block whose small-chain step coverage keeps failing
// after all attempts: accept the best output but log the missing steps (used for
// Ch9 block 9.6#1 on 2027-01-02; recorded in docs). Default remains strict.
const ALLOW_STEP_COVERAGE_GAP = arg("allow-step-coverage-gap", "0") === "1";
// Emergency option for a model that keeps emitting a chain step one index beyond
// a block small chain (e.g. 19.5#1 asking for [2,3] with valid 0..2): clamp the
// out-of-range index to the final valid step and log a warning. Default strict.
const ALLOW_CHAIN_STEP_CLAMP = arg("allow-chain-step-clamp", "0") === "1";
const BASE_QA_MIN = 1;

function arg(name, fallback = "") {
  const pre = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(pre));
  return hit ? hit.slice(pre.length) : fallback;
}
const str = (v) => String(v == null ? "" : v).trim();
const list = (v) => (Array.isArray(v) ? v : []);
const unique = (v) => [...new Set(v.filter((x) => x !== null && x !== undefined && x !== ""))];
const normSpace = (s) => str(s).replace(/\s+/g, " ");
const log = (...a) => console.log(...a);
const lower = (s) => normSpace(s).toLowerCase();
function normalizeTruthTable(raw, labels, kind) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`${kind}.option_truth is required: object keyed A-D with {truth:boolean, reason:string}`);
  const out = {};
  for (const label of labels) {
    const v = raw[label] !== undefined ? raw[label] : raw[label.toLowerCase()];
    if (!v || typeof v !== "object") throw new Error(`${kind}.option_truth.${label} must be {truth:boolean, reason:string}`);
    const truth = typeof v.truth === "boolean" ? v.truth : (String(v.truth).toLowerCase() === "true" ? true : String(v.truth).toLowerCase() === "false" ? false : null);
    if (truth === null) throw new Error(`${kind}.option_truth.${label}.truth must be boolean`);
    const reason = str(v.reason);
    if (!reason) throw new Error(`${kind}.option_truth.${label}.reason is required`);
    out[label] = { truth, reason };
  }
  return out;
}
function seedFrom(s) { const h = require("crypto").createHash("sha1").update(String(s)).digest(); return h.readUInt32BE(0); }
function seededShuffle(arr, seedStr) { const a = arr.slice(); let s = seedFrom(seedStr); for (let i = a.length - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Compact, deterministic record of what the Lean reference asked this block to
// carry. Kept on block-logic rows so the Lean-aware logic is auditable even
// after the LLM prose is read on its own (and is passed to QA generation).
// Blocks whose visible text includes boundary context overlap get a cache tag
// derived from that text. The overlap is deliberately duplicated in the
// neighboring block, so its prompt/cache identity must change once (and then
// stay stable): old non-overlap block4 caches must not silently mask the new
// lead-in context on the next generation run.
function overlapCacheTag(seg) {
  if (!seg || !seg.overlap) return "";
  const hash = require("crypto").createHash("sha1").update(String(seg.text || "")).digest("hex").slice(0, 10);
  return `__ctx${hash}`;
}

function summarizeLeanRequirements(leanReference, snapshotHash = "") {
  if (!leanReference) return null;
  const pick = (h) => ({
    id: h.id, equation: h.equation, source: h.source, statement: h.statement, kind: h.kind,
    lean_representation: h.lean_representation || null, source_clarity: h.source_clarity,
    explicit_in_source: h.explicit_in_source === true,
    introduced_during_formalization: h.introduced_during_formalization === true,
  });
  return {
    snapshotHash: snapshotHash || null,
    equations: (leanReference.verified_equations || []).map((e) => e.equation),
    required_hypotheses: (leanReference.required_hypotheses || []).map(pick),
    source_unclear_hypotheses: (leanReference.source_unclear_hypotheses || []).map(pick),
  };
}

const HINT_RE = /\b(if not|if any|whether|is (?:this|it|the (?:statement|claim|assertion)) (?:correct|true|valid)|do you agree|check whether|identify (?:the )?(?:error|mistake|issue|problem|flaw)|what is wrong|what is the (?:error|problem|mistake)|comment on|spot the error|false premise|counterexample|trap|explain why or why not|is it possible that|can (?:this|these|the) .* (?:exist|hold|coexist))\b/i;
const META_RE = /\b(according to (?:the )?(?:passage|text|source|section|chunk|block|excerpt)|in this (?:passage|chunk|section|block|excerpt)|the (?:passage|chunk|source|section|block|excerpt) (?:states|explains|mentions|provides)|from the (?:passage|section|text|chunk|block)|logic (?:chain|network)|main thread|master thread)\b/i;
const QUESTION_START_RE = /^(Explain|Derive|Determine|Define|List|Name|Mention|Specify|What|Why|How|Which|Show|Compute|Calculate|Describe|Discuss|State|Find|Give|Identify|Compare|Contrast|Evaluate|Assess|Analyze|Justify|Prove|Use|Using|Consider|Suppose|Assume|Characterize|Relate|Verify|Demonstrate|Construct|Apply|Sketch|Draw|Label|Classify|Distinguish|Enumerate|Convert|Infer|Predict|Match|Select|Choose|Indicate|Provide|Highlight|Recall|In |For |Given |Starting |Take |Begin |Write |Express |Estimate |Obtain |Solve |Outline |Summarize|Based on)\b/i;

function cleanPublic(text, label, { allowQuestion = true, allowStatement = true } = {}) {
  const v = str(text);
  if (!v) throw new Error(`${label} is empty`);
  if (META_RE.test(v)) throw new Error(`${label} refers to source/chunk/chain scaffolding`);
  const scaff = detectSourceScaffolding(v);
  if (scaff) throw new Error(`${label} contains unprovided-discourse scaffolding ("${scaff}"); rewrite self-contained without "the discussion/passage/text"`);
  return v;
}
function assertEvidence(blockTextOrSection, quotes, label) {
  const qs = list(quotes).map(str).filter(Boolean);
  if (!qs.length || !evidenceMatches(blockTextOrSection, qs).length) throw new Error(`${label}: at least one verbatim evidence quote must occur in THIS inner block's block.text. Evidence from another inner block or later in the section is invalid here: drop or rewrite that base QA, and keep only base QAs fully grounded in this block (emitting just 1 base QA is fine if the block only covers that much).`);
  return qs;
}
function isQuestionForm(question) {
  const q = str(question);
  if (/\?/.test(q) || QUESTION_START_RE.test(q)) return true;
  // Imperative after a leading condition/prepositional phrase:
  // e.g. "Under the Boussinesq approximation ..., derive the APE ..." / "For a two-layer ..., determine ...".
  if (/^(?:Under|For|In|On|At|Across|Near|Over|Throughout|Within|Given|Using|With|Consider|Assume|Suppose|When|If|Based on)\b[^.!?]*[,;:]\s*(?:derive|determine|show|explain|find|compute|calculate|describe|state|prove|estimate|obtain|compare|discuss|identify|write|express|evaluate|justify|verify|demonstrate|characterize|relate|define|construct|apply|analyze|assess|outline|summarize|list)\b/i.test(q)) return true;
  // A context sentence followed by an explicit imperative prompt:
  // e.g. "A frontal zone has ... . Explain why ... and what ... ." / "In 1D advection, ... . Explain how ... and state ... ."
  if (/[.!?,;:]\s*(?:Explain|Derive|Determine|Show|Find|Compute|Calculate|Describe|Discuss|State|Prove|Estimate|Obtain|Compare|Contrast|Evaluate|Assess|Analyze|Justify|Identify|Write|Express|Verify|Demonstrate|Characterize|Relate|Define|Construct|Apply|Outline|Summarize|List|Name|Give|Mention|Specify)\b/i.test(q)) return true;
  return false;
}

// ---------- block logic ----------
function validateBlockLogic(raw, { chain, blockText, sectionKey, blockIndex }) {
  const o = raw && typeof raw === "object" ? raw : {};
  const nSteps = chain.reasoningSteps.length;
  const idx = unique(list(o.step_indices).map((x) => Number(x)).filter((x) => Number.isInteger(x) && x >= 0 && x < nSteps)).sort((a, b) => a - b);
  if (!idx.length) throw new Error(`block ${blockIndex}: step_indices must contain at least one valid section-chain step index (0..${nSteps - 1})`);
  const role = str(o.role);
  if (role.length < 20) throw new Error(`block ${blockIndex}: role is too short / empty`);
  const scRaw = o.small_chain || o.smallChain || {};
  const steps = list(scRaw.steps).map(str).filter(Boolean);
  if (steps.length < 2 || steps.length > 4) throw new Error(`block ${blockIndex}: small_chain.steps must contain 2-4 steps (got ${steps.length})`);
  const smallChain = {
    chainTitle: str(scRaw.chain_title || scRaw.chainTitle),
    problem: str(scRaw.problem),
    steps,
    result: str(scRaw.result),
    conditions: list(scRaw.conditions).map(str).filter(Boolean),
    evidenceQuotes: list(scRaw.evidence_quotes || scRaw.evidenceQuotes).map(str).filter(Boolean),
  };
  if (!smallChain.chainTitle || !smallChain.problem || !smallChain.result) throw new Error(`block ${blockIndex}: small_chain requires chain_title, problem, result`);
  if (!smallChain.conditions.length) throw new Error(`block ${blockIndex}: small_chain.conditions is empty`);
  assertEvidence(blockText, smallChain.evidenceQuotes, `block ${blockIndex} small_chain`);
  const quotes = assertEvidence(blockText, o.evidence_quotes || o.evidenceQuotes, `block ${blockIndex}`);
  return { stepIndices: idx, role: role.slice(0, 1200), smallChain, evidenceQuotes: quotes };
}

// ---------- question set validation ----------
function checkAssumptions(text, sectionKey) {
  const t = String(text || "");
  const sec = String(sectionKey || "");
  const out = [];
  const hasDensityRelation = /thermal[- ]wind|\\\\partial v\/\\\\partial z|density gradient|\\\\rho_0|hydrostatic|geostrophic balance|reduced gravity|g'/i.test(t) || /density gradient/i.test(t);
  if ((sec === "15.1" || sec === "15.2" || sec === "15.3") && hasDensityRelation) {
    if (!/Boussinesq|constant reference density|reference density/i.test(t)) out.push("state the Boussinesq approximation / constant reference density ρ0 explicitly");
  }
  if ((sec === "15.1" || sec === "15.2" || sec === "15.3") && /\bf\b|Coriolis/i.test(t) && /thermal[- ]wind|\\\\partial v\/\\\\partial z|shear|geostroph/i.test(t)) {
    if (!/Northern Hemisphere|Southern Hemisphere|f\s*[<>]\s*0|f>0|f<0/i.test(t)) out.push("state the hemisphere / sign of f explicitly (e.g. Northern Hemisphere, f>0)");
  }
  // Deformation radius must carry the sqrt; catch literal R=g'H/f / v=-g'H patterns.
  if (/R\s*=\s*g'H\s*\/\s*f|v\s*=\s*-\s*g'H|\bR\s*=\s*\\?frac\{g'H\}/.test(t)) out.push("deformation radius / amplitude must use sqrt(g'H): R=sqrt(g'H)/f, |v|=sqrt(g'H)");
  if ((sec === "15.2" || sec === "15.3") && /deformation radius|R\s*=|R\b/.test(t) && /g'H/.test(t) && !/\\\\sqrt\{g'H\}|sqrt\{g'H\}|sqrt\(g'H\)|√/.test(t)) out.push("include the square root in R = sqrt(g'H)/f where R is used");
  return out;
}

function repairPublicSetup(publicText, sectionKey, assumptions, isQuestion) {
  let pub = str(publicText);
  const asm = list(assumptions).map(str).filter(Boolean);
  const sec = String(sectionKey || "");
  const combined = [pub, ...asm].join("\n");
  const add = [];
  const densityTrigger = /thermal[- ]wind|\\partial v\/\\partial z|density gradient|\\rho_0|hydrostatic|geostrophic balance|reduced gravity|\bg'/i.test(combined) || /density gradient/i.test(combined);
  if ((sec === "15.1" || sec === "15.2" || sec === "15.3") && densityTrigger && !/Boussinesq|constant reference density|reference density/i.test(combined)) {
    pub = "Assume the Boussinesq approximation and a constant reference density $\\rho_0$ (so $|\\rho-\\rho_0|\\ll\\rho_0$). " + pub;
    add.push("Boussinesq approximation; constant reference density $\\rho_0$");
  }
  const signTrigger = /\bf\b|Coriolis/i.test(combined) && /thermal[- ]wind|\\partial v\/\\partial z|shear|geostroph/i.test(combined);
  if ((sec === "15.1" || sec === "15.2" || sec === "15.3") && signTrigger && !/Northern Hemisphere|Southern Hemisphere|f\s*[<>]\s*0|f>0|f<0/i.test(combined)) {
    pub = "Take the Northern Hemisphere ($f>0$, on an $f$-plane). " + pub;
    add.push("Northern Hemisphere, $f>0$ (f-plane)");
  }
  return { text: pub, assumptions: [...asm, ...add] };
}

const PSEUDO_TRAP_RE = /^(?:none\b|n\/?a\b|not applicable|no (?:false|real|actual)? ?premise|no correction|nothing)\b/i;
const TRAP_CORRECT_REF_RE = /^(?:the (?:statement|claim|assertion) is (?:correct|true|valid)|this (?:statement|claim) is (?:correct|true|valid))\b/i;
function assertOpenMath(text, label) {
  const v = str(text);
  if (!v) return;
  if (META_RE.test(v) || detectSourceScaffolding(v)) throw new Error(`${label} contains source/scaffolding language; answers and thinking must be self-contained`);
  const dollars = (v.match(/\$/g) || []).length;
  if (dollars % 2) throw new Error(`${label} has unbalanced $ math delimiters`);
}

function validateOneBaseSet(raw, { blockText, sectionKey, smallChainStepCount, trapForm, blockIndex, baseOrdinal = 1 }) {
  const o = raw && typeof raw === "object" ? raw : {};
  const b = o.base_qa || o.baseQa;
  if (!b) throw new Error(`block ${blockIndex}: base_qas[${baseOrdinal}] missing base_qa`);
  let baseQuestion = cleanPublic(b.question, "base_qa.question");
  const baseAssumptionsPre = list(b.assumptions).map(str).filter(Boolean);
  if (!baseAssumptionsPre.length) throw new Error("base_qa.assumptions is required");
  const baseRepaired = repairPublicSetup(baseQuestion, sectionKey, baseAssumptionsPre, true);
  baseQuestion = baseRepaired.text;
  if (!isQuestionForm(baseQuestion)) throw new Error("base_qa.question must be in question form (ends with ? or starts with Explain/Derive/Determine/...)");
  if (baseQuestion.length < 20) throw new Error("base_qa.question is too short");
  const n = Number(smallChainStepCount);
  const allSteps = Array.from({ length: n }, (_, i) => i);
  let baseSteps = unique(list(b.chain_step_ids || b.chainStepIds).map(Number)).sort((x, y) => x - y);
  const outOfRange = baseSteps.filter((x) => !allSteps.includes(x));
  if (outOfRange.length && ALLOW_CHAIN_STEP_CLAMP) {
    console.warn(`clamped out-of-range base_qa.chain_step_ids ${JSON.stringify(outOfRange)} to ${n - 1} in block ${blockIndex} (--allow-chain-step-clamp=1)`);
    baseSteps = unique(baseSteps.map((x) => Math.max(0, Math.min(n - 1, x)))).sort((x, y) => x - y);
  }
  if (!baseSteps.length || baseSteps.some((x) => !allSteps.includes(x))) throw new Error(`base_qa.chain_step_ids must be valid small-chain step indices 0..${n - 1} (got ${JSON.stringify(baseSteps)})`);
  // Each base QA covers a coherent non-empty subset of the block small chain.
  // COLLECTIVE coverage of all steps is enforced by validateQuestionSet across base QAs.
  const baseAssumptions = baseRepaired.assumptions;
  const baseRef = str(b.reference_answer || b.referenceAnswer);
  if (baseRef.length < 30) throw new Error("base_qa.reference_answer is required");
  assertOpenMath(baseRef, "base_qa.reference_answer");
  const baseFocus = str(b.focus_point || b.focusPoint);
  if (!baseFocus) throw new Error("base_qa.focus_point is required");
  const baseEvidence = assertEvidence(blockText, b.evidence_quotes || b.evidenceQuotes, "base_qa");
  const asmBase = checkAssumptions([baseQuestion, ...baseAssumptions].join("\n"), sectionKey);
  if (asmBase.length) throw new Error(`base_qa assumptions incomplete: ${asmBase.join("; ")}`);

  const d = o.derived || {};
  const need = ["trap_qa", "true_false", "single_choice", "multi_choice"];
  for (const k of need) if (!d[k] || typeof d[k] !== "object") throw new Error(`derived.${k} is required`);

  const common = (x, label, publicText) => {
    const asmPre = list(x.assumptions).map(str).filter(Boolean);
    if (!asmPre.length) throw new Error(`${label}.assumptions is required`);
    const repaired = repairPublicSetup(publicText, sectionKey, asmPre, false);
    const asm = repaired.assumptions;
    const focus = str(x.focus_point || x.focusPoint);
    if (!focus) throw new Error(`${label}.focus_point is required`);
    const steps = unique(list(x.chain_step_ids || x.chainStepIds).map(Number)).filter((i) => i >= 0 && i < n).sort((a, b2) => a - b2);
    if (!steps.length) throw new Error(`${label}.chain_step_ids is required (valid small-chain indices)`);
    let evidence = [];
    try { evidence = assertEvidence(blockText, x.evidence_quotes || x.evidenceQuotes, label); }
    catch { evidence = list(x.evidence_quotes || x.evidenceQuotes).map(str).filter(Boolean).slice(0, 3); }
    const asmIssues = checkAssumptions([repaired.text, ...asm].join("\n"), sectionKey);
    if (asmIssues.length) throw new Error(`${label} assumptions incomplete: ${asmIssues.join("; ")}`);
    return { assumptions: asm, focusPoint: focus, chainStepIds: steps, evidenceQuotes: evidence, publicText: repaired.text };
  };

  // trap QA
  const t = d.trap_qa;
  let tq = cleanPublic(t.question, "trap_qa.question");
  if (HINT_RE.test(tq)) throw new Error(`trap_qa contains a hint phrase: ${(tq.match(HINT_RE) || [""])[0]}`);
  const tRepaired = repairPublicSetup(tq, sectionKey, list(t.assumptions).map(str).filter(Boolean), /\?/.test(tq));
  tq = tRepaired.text;
  const tfRaw = str(t.trap_form || t.trapForm).toLowerCase();
  if (tfRaw && tfRaw !== "statement") throw new Error("trap_qa must be statement form (got trap_form=" + tfRaw + "); question-form traps are disabled");
  const effectiveTrapForm = "statement";
  if (/\?/.test(tq)) throw new Error("trap_qa statement form must not contain a question mark");
  if (/^(Explain|Derive|Determine|Find|Compute|Calculate|Which|What|Why|How|Show|Discuss|Evaluate|Identify|State|Comment|Check|Please)\b/i.test(tq)) throw new Error("trap_qa statement form must be declarative");
  const ce = t.counterexample || {};
  const falsePremise = str(ce.false_premise || ce.falsePremise);
  const whyFalse = str(ce.why_false || ce.whyFalse);
  const expectedCorrection = str(ce.expected_correction || ce.expectedCorrection);
  if (!falsePremise || !whyFalse || !expectedCorrection) throw new Error("trap_qa.counterexample requires false_premise, why_false, expected_correction");
  if (PSEUDO_TRAP_RE.test(falsePremise) || /^no correction\b/i.test(expectedCorrection)) throw new Error("trap_qa.counterexample does not define a real false premise/correction (got pseudo-trap metadata such as 'None'/'no correction'); redesign the trap so its public statement is actually false");
  const tRef = str(t.reference_answer || t.referenceAnswer);
  if (!tRef) throw new Error("trap_qa.reference_answer is required");
  if (TRAP_CORRECT_REF_RE.test(tRef)) throw new Error("trap_qa.reference_answer says the statement is correct; a trap must be false (pseudo-trap rejected)");
  if (effectiveTrapForm === "statement" && !/\b(false|incorrect|invalid|wrong|not correct|contradict|error|inconsistent|violat|not true|untrue|not valid|flawed|mistaken|erroneous|does not hold|fails|faulty|not accurate)\b/i.test(tRef)) throw new Error("statement-form trap_qa reference answer must point out the problem");
  const tThink = str(t.thinking);
  if (tThink.length < 40) throw new Error("trap_qa.thinking is required");
  assertOpenMath(tRef, "trap_qa.reference_answer");
  assertOpenMath(tThink, "trap_qa.thinking");
  if (TRAP_CORRECT_REF_RE.test(tThink)) throw new Error("trap_qa.thinking says the statement is correct; a trap must be false (pseudo-trap rejected)");
  const tCommon = common(t, "trap_qa", tq);
  tq = tCommon.publicText;
  if (!tCommon.chainStepIds.some((s) => baseSteps.includes(s))) throw new Error("trap_qa must share at least one chain_step_ids step with its own base QA (same knowledge point)");

  // true/false
  const tfv = d.true_false;
  let tfStmt = cleanPublic(tfv.statement, "true_false.statement");
  if (/\?/.test(tfStmt)) throw new Error("true_false.statement must not be a question");
  tfStmt = repairPublicSetup(tfStmt, sectionKey, list(tfv.assumptions).map(str).filter(Boolean), false).text;
  if (typeof tfv.expected_answer !== "boolean" && typeof tfv.expectedAnswer !== "boolean") throw new Error("true_false.expected_answer must be boolean");
  const tfExp = tfv.expected_answer !== undefined ? tfv.expected_answer : tfv.expectedAnswer;
  const tfRat = str(tfv.rationale);
  if (!tfRat) throw new Error("true_false.rationale is required");
  assertOpenMath(tfRat, "true_false.rationale");
  const tfCommon = common(tfv, "true_false", tfStmt);

  // single choice
  const scv = d.single_choice;
  let scQ = cleanPublic(scv.question, "single_choice.question");
  scQ = repairPublicSetup(scQ, sectionKey, list(scv.assumptions).map(str).filter(Boolean), true).text;
  if (!isQuestionForm(scQ)) throw new Error("single_choice.question must read as a question");
  const scOpts = list(scv.options).map((x) => ({ label: str(x && x.label).toUpperCase(), text: str(x && x.text) }));
  if (scOpts.length !== 4 || unique(scOpts.map((x) => x.label)).sort().join("") !== "ABCD" || scOpts.some((x) => !x.text)) throw new Error("single_choice needs exactly 4 options A-D with text");
  const scCorrect = str(scv.correct_option || scv.correctOption).toUpperCase();
  if (!scOpts.some((x) => x.label === scCorrect)) throw new Error("single_choice.correct_option invalid");
  const scTruth = normalizeTruthTable(scv.option_truth || scv.optionTruth, scOpts.map((x) => x.label), "single_choice");
  const scDerived = scOpts.map((x) => x.label).filter((l) => scTruth[l].truth).sort().join("");
  if (scDerived !== scCorrect) throw new Error(`single_choice.option_truth true set (${scDerived}) must equal correct_option (${scCorrect}); fix the sign/label mapping`);
  const scRat = str(scv.rationale);
  if (!scRat) throw new Error("single_choice.rationale is required");
  assertOpenMath(scRat, "single_choice.rationale");
  const scCommon = common(scv, "single_choice", [scQ, ...scOpts.map((x) => x.text)].join("\n"));

  // multiple choice
  const mcv = d.multi_choice;
  let mcQ = cleanPublic(mcv.question, "multi_choice.question");
  mcQ = repairPublicSetup(mcQ, sectionKey, list(mcv.assumptions).map(str).filter(Boolean), true).text;
  if (!isQuestionForm(mcQ)) throw new Error("multi_choice.question must read as a question");
  const mcOpts = list(mcv.options).map((x) => ({ label: str(x && x.label).toUpperCase(), text: str(x && x.text) }));
  if (mcOpts.length !== 4 || unique(mcOpts.map((x) => x.label)).sort().join("") !== "ABCD" || mcOpts.some((x) => !x.text)) throw new Error("multi_choice needs exactly 4 options A-D with text");
  const mcCorrect = unique(list(mcv.correct_options || mcv.correctOptions).map((x) => str(x).toUpperCase()));
  if (mcCorrect.length < 2 || mcCorrect.length > 3 || mcCorrect.some((x) => !mcOpts.some((o) => o.label === x))) throw new Error(`multi_choice must have 2 or 3 correct options among A-D (got ${mcCorrect.length}: ${JSON.stringify(mcCorrect)}); key must be all and only the true options. Rewrite at least one option into a clearly false statement or add a needed precondition; do NOT key all four or fewer than two, and keep options grounded in the block.`);
  const mcTruth = normalizeTruthTable(mcv.option_truth || mcv.optionTruth, mcOpts.map((x) => x.label), "multi_choice");
  const mcDerived = mcOpts.map((x) => x.label).filter((l) => mcTruth[l].truth).sort();
  if (JSON.stringify(mcDerived) !== JSON.stringify(mcCorrect)) throw new Error(`multi_choice.option_truth true set (${mcDerived.join(",")}) must equal correct_options (${mcCorrect.join(",")})`);
  const mcRat = str(mcv.rationale);
  if (!mcRat) throw new Error("multi_choice.rationale is required");
  assertOpenMath(mcRat, "multi_choice.rationale");
  const mcCommon = common(mcv, "multi_choice", [mcQ, ...mcOpts.map((x) => x.text)].join("\n"));

  assertPrecisionContract("true_false", tfStmt, list(tfv.assumptions).map(str).filter(Boolean));
  assertPrecisionContract("single_choice", [scQ, ...scOpts.map((x) => x.text)].join("\n"), list(scv.assumptions).map(str).filter(Boolean));
  assertPrecisionContract("multi_choice", [mcQ, ...mcOpts.map((x) => x.text)].join("\n"), list(mcv.assumptions).map(str).filter(Boolean));
  return {
    baseQa: { question: baseQuestion, referenceAnswer: baseRef, assumptions: baseAssumptions, chainStepIds: baseSteps, focusPoint: baseFocus, evidenceQuotes: baseEvidence },
    trapQa: { question: tq, trapForm: effectiveTrapForm, falsePremise, whyFalse, expectedCorrection, referenceAnswer: tRef, thinking: tThink, ...tCommon },
    trueFalse: { statement: tfStmt, expectedAnswer: tfExp, rationale: tfRat, ...tfCommon },
    singleChoice: { question: scQ, options: scOpts, optionTruth: scTruth, correctOption: scCorrect, rationale: scRat, ...scCommon },
    multiChoice: { question: mcQ, options: mcOpts, optionTruth: mcTruth, correctOptions: mcCorrect, rationale: mcRat, ...mcCommon },
  };
}

function assertPrecisionContract(label, text, assumptions) {
  const t = String(text || "");
  const publicText = `${t}\n${(assumptions || []).join("\n")}`;
  const where = `${label}: `;
  if (/uniform level of approximation/i.test(t) && !/formal order|same order of accuracy|uniform error magnitude/i.test(publicText)) {
    throw new Error(`${where}"uniform level of approximation" is ambiguous; say "same formal order of accuracy" or specify the comparison baseline.`);
  }
  if (/\b(?:greater|higher|better) accuracy\b|\bmore accurate\b/i.test(t) && !/\b(?:than|compared (?:with|to)|relative to|rather than|baseline)\b/i.test(t)) {
    throw new Error(`${where}comparative accuracy claim needs an explicit comparison baseline (e.g. "compared with the two-point one-sided scheme in A").`);
  }
  const boundaryFraction = /(?:boundary[- ]point(?:s)?|boundary points|fraction of (?:the )?(?:grid|domain) points (?:that (?:are|lie) on|near) the boundary)/i.test(t) && /(?:tends? to zero|goes? to zero|vanishes?|disappears?|negligible)/i.test(t);
  if (boundaryFraction && /(?:tolerat|lower[- ]order|disappear|ignore|no effect|irrelevant|unimportant)/i.test(t)) {
    const hedged = /(?:may|might|can sometimes|not guaranteed|must still|heuristic|textbook (?:argues|claims|suggests)|source (?:argues|claims|suggests)|rather than a general theorem)/i.test(t);
    const flatDisappear = /\bdisappears?\b/i.test(t) && !/\b(?:not|never|cannot|does not|doesn't)\s+disappear/i.test(t);
    if (!hedged || flatDisappear) throw new Error(`${where}boundary-point-fraction heuristic must be hedged (may sometimes be tolerated; global effect must still be assessed) or attributed to the textbook — do not state it as a general theorem and do not say the effect disappears.`);
  }
  if (/truncation error of the solution/i.test(t) && !/global discretization error/i.test(t)) {
    throw new Error(`${where}define ε_u=ũ−u as the global discretization error; "truncation error of the solution" is ambiguous terminology.`);
  }
  const usesAnomalyRho = /g\s*(?:\\rho|ρ)\s*\/\s*(?:\\rho_?0|ρ_?0)|(?:\\rho|ρ)\s*(?:\\to|→)\s*0/.test(t);
  if (usesAnomalyRho && !/(?:density anomaly|perturbation density|density perturbation|ρ'|\rho')/i.test(publicText)) {
    throw new Error(`${where}ρ is used in a perturbation-density expression but never defined as density anomaly/perturbation density in the public stem or assumptions.`);
  }
  return publicText;
}

function validateQuestionSet(raw, { blockText, sectionKey, smallChainStepCount, trapForm, blockIndex }) {
  const o = raw && typeof raw === "object" ? raw : {};
  const arr = o.base_qas || o.baseQas;
  if (!Array.isArray(arr) || arr.length < BASE_QA_MIN) throw new Error(`block ${blockIndex}: base_qas must contain at least ${BASE_QA_MIN} base QA (got ${Array.isArray(arr) ? arr.length : typeof arr})`);
  const n = Number(smallChainStepCount);
  const maxBases = Math.max(BASE_QA_MIN, n);
  if (arr.length > maxBases) throw new Error(`block ${blockIndex}: base_qas has ${arr.length} bases but the small chain has only ${n} steps (max ${maxBases})`);
  const bases = arr.map((item, i) => {
    try { return validateOneBaseSet(item, { blockText, sectionKey, smallChainStepCount, trapForm, blockIndex, baseOrdinal: i + 1 }); }
    catch (e) { throw new Error(`base_qas[${i + 1}]: ${e.message}`); }
  });
  // Collective coverage: every step of THIS block's small chain must be covered by the base QAs.
  const union = new Set(bases.flatMap((b) => b.baseQa.chainStepIds));
  const missing = Array.from({ length: n }, (_, i) => i).filter((i) => !union.has(i));
  if (missing.length && !ALLOW_STEP_COVERAGE_GAP) throw new Error(`block ${blockIndex}: base QAs do not cover all small-chain steps; missing ${JSON.stringify(missing)} (each small-chain step 0..${n - 1} must be covered by at least one base QA)`);
  if (missing.length) console.warn(`accepted step-coverage gap in block ${blockIndex}: missing ${JSON.stringify(missing)} (--allow-step-coverage-gap=1)`);
  // No two bases with identical coverage / identical base question: each anchors a distinct knowledge point.
  const sigs = bases.map((b) => JSON.stringify(b.baseQa.chainStepIds));
  if (new Set(sigs).size !== sigs.length) throw new Error(`block ${blockIndex}: two base QAs have identical chain_step_ids (${sigs.join(" | ")}); give each base a distinct knowledge point/coverage subset`);
  const qtexts = bases.map((b) => lower(b.baseQa.question));
  if (new Set(qtexts).size !== qtexts.length) throw new Error(`block ${blockIndex}: duplicate base QA questions across base_qas`);
  return { baseQas: bases, baseQaCount: bases.length, coveredSteps: [...union].sort((a, b) => a - b) };
}

async function main() {
  const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
  const modelKey = arg("model", "deepseek-v4.1-flash");
  const concurrency = Math.max(1, Math.min(6, Number(arg("concurrency", "4")) || 4));
  const useLeanRefs = arg("lean-refs", "") === "1";
  const leanSnapshotPath = arg("lean-snapshot", leanKnowledge.DEFAULT_SNAPSHOT);
  const leanSnapshot = useLeanRefs ? leanKnowledge.loadLeanSnapshot(leanSnapshotPath) : null;
  const wanted = new Set(str(arg("sections", "")).split(",").map((x) => x.trim()).filter(Boolean));
  const skipChainAudit = arg("skip-chain-audit", "") === "1";
  const onlyBlocks = arg("only-blocks", "") === "1";
  // Fallback for short inner blocks whose later chain step can only be grounded
  // in the next block: retry with at most 1 base QA covering the whole block.
  const maxBaseOverride = Math.max(0, Number(arg("max-base", "0")) || 0);
  const runDir = path.join(outputRoot, "earth corpus graphy", "runs", RUN);
  const manifest = readJson(path.join(runDir, "manifest.json"), null);
  if (!manifest) throw new Error("missing manifest");
  const book = (manifest.books || []).find((b) => b.bookId === BOOK) || manifest.books[0];
  const out = book.outputDir;
  const chunks = readJsonl(path.join(out, "step 03-titles", RUN, "chunks.jsonl"));
  // Known textbook (source-text) errors for this book: items must follow the
  // corrected fact, not the verbatim source. Injected into chain/qa payloads.
  const textbookErrorRows = loadTextbookErrors(path.dirname(out))
    .filter((r) => ["open", "repair_applied", "acknowledged"].includes(r.status));
  if (textbookErrorRows.length) console.log(`[textbook-errors] ${textbookErrorRows.length} active entries loaded from registry`);
  let targets = chunks.filter((c) => c.processable !== false && c.previewOnly !== true && TARGET_PREFIXES.some((p) => String(c.sectionKey || "").startsWith(p)));
  if (arg("include-introduction", "0") !== "1") {
    const before = targets.length;
    targets = targets.filter((c) => !isIntroductionChunk(c));
    if (before !== targets.length) console.log(`SKIP Introduction chapter: ${before - targets.length} chunks excluded by default (--include-introduction=1 to override)`);
  }
  if (wanted.size) targets = targets.filter((c) => wanted.has(String(c.sectionKey || "")));
  const step4 = path.join(out, "step 04-knowledge-questions", RUN);
  const logicFile = path.join(step4, "section-logic.jsonl");
  const questionsFile = path.join(step4, "section-questions.jsonl");
  const blockLogicFile = path.join(step4, "block-logic.jsonl");
  const cacheDir = path.join(step4, "chapter14-15-block-cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const logicRows = readJsonl(logicFile);
  const logicByChunk = new Map(logicRows.map((r) => [String(r.chunkId), r]));
  const oldQuestions = readJsonl(questionsFile);
  const oldAnswers = readJsonl(path.join(out, "step 07-answer", RUN, "answers.jsonl")).filter((r) => !targets.some((c) => c.chunkId === r.chunkId));
  const oldThinking = readJsonl(path.join(out, "step 08-thinking", RUN, "thinking.jsonl")).filter((r) => !targets.some((c) => c.chunkId === r.chunkId));
  const modelCfg = getRawModel(modelKey);
  if (!modelCfg) throw new Error("model config missing");

  const logCall = async (promptId, payload, { maxTokens = 16384, temperature = 0.2, timeoutMs = 600000 } = {}) => {
    const p = getPrompt(promptId);
    if (!p) throw new Error(`prompt missing ${promptId}`);
    const prompt = p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
    let err = null;
    for (let a = 1; a <= 3; a++) {
      try {
        const raw = await chatCompletion({ ...modelCfg, reasoningId: "effort:none", temperature, maxTokens }, prompt, { timeoutMs, retries: 0 });
        return extractJson(raw);
      } catch (e) { err = e; await new Promise((r) => setTimeout(r, 1200 * a)); }
    }
    throw err;
  };

  async function pool(items, limit, fn) {
    const out = new Array(items.length); let next = 0;
    async function worker() { while (true) { const i = next++; if (i >= items.length) return; try { out[i] = await fn(items[i], i); } catch (e) { out[i] = { __error: e.message }; } } }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return out;
  }

  console.log(`ROUND ${ROUND}: ${targets.length} chunks (${targets.map((c) => c.sectionKey).join(", ")})`);

  // ---- load blocks ----
  const chunkData = [];
  for (const chunk of targets) {
    const innerFile = path.join(out, "previews", "inner-segments", RUN, `${safeFilename(chunk.chunkId)}.json`);
    const inner = readJson(innerFile, null);
    const segs = Array.isArray(inner?.segments) ? inner.segments : [{ index: 1, heading: "", text: chunk.content || "" }];
    const lr = logicByChunk.get(String(chunk.chunkId));
    if (!lr?.chain) throw new Error(`missing logic for ${chunk.sectionKey}`);
    chunkData.push({ chunk, chain: lr.chain, logicRow: lr, segs });
  }

  // ---- Phase 0: chain audit (all target chunks) + optional chain repair ----
  const chainAuditResults = new Map();
  if (!skipChainAudit) {
    const audit = await pool(chunkData, 4, async (cd) => {
      const raw = await logCall("section-chain-source-audit", {
        section: { chunk_id: cd.chunk.chunkId, section_key: cd.chunk.sectionKey, title: cd.chunk.title, text: cd.chunk.content },
        logic_chain: cd.chain,
      }, { maxTokens: 8192, temperature: 0 });
      const verdict = str(raw.verdict).toLowerCase();
      const issues = list(raw.issues).map(str).filter(Boolean);
      if (verdict !== "ok") log(`chain audit ${cd.chunk.sectionKey}: needs_fix: ${issues.slice(0, 4).join(" | ")}`);
      else log(`chain audit ${cd.chunk.sectionKey}: ok (${cd.chain.reasoningSteps.length} steps)`);
      return { verdict, issues, raw };
    });
    for (let i = 0; i < chunkData.length; i++) {
      const cd = chunkData[i], r = audit[i];
      chainAuditResults.set(cd.chunk.chunkId, r);
      if (r && r.verdict === "ok") { cd.chainAudit = { verdict: "ok", at: new Date().toISOString() }; continue; }
      // Repair: regenerate the chain with audit issues as feedback; validate; use new chain if valid.
      let fixed = null, lastErr = null;
      for (let a = 1; a <= 3 && !fixed; a++) {
        try {
          const raw = await logCall("section-logic-chain", {
            book_purpose: "", global_logic: [],
            chapter_role: "", section_logic: "",
            section: { chunk_id: cd.chunk.chunkId, section_key: cd.chunk.sectionKey, title: cd.chunk.title, text: cd.chunk.content },
            section_task: cd.logicRow.task || {},
            review_feedback: { failures: r?.issues || ["chain audit failed"], instruction: "Rewrite the section logic chain so every step is exactly supported by the source; fix all flagged issues." },
          }, { maxTokens: 12288, temperature: 0.2 });
          fixed = validateChain(raw, cd.chunk.content).chain;
        } catch (e) { lastErr = e.message; }
      }
      if (fixed) {
        cd.chain = fixed; cd.logicRow = { ...cd.logicRow, chain: fixed, chainAudit: { verdict: "repaired", issues: r?.issues || [], repairedAt: new Date().toISOString() }, validation: { evidenceQuotes: fixed.evidenceQuotes?.length || 0, dimensionalChecks: fixed.dimensionalChecks?.length || 0 } };
        logicByChunk.set(String(cd.chunk.chunkId), cd.logicRow);
        log(`chain audit ${cd.chunk.sectionKey}: repaired (${fixed.reasoningSteps.length} steps)`);
      } else {
        cd.chainAudit = { verdict: "needs_fix", issues: r?.issues || [], repairError: lastErr };
        log(`chain audit ${cd.chunk.sectionKey}: repair failed: ${lastErr}`);
      }
    }
  }

  // ---- Phase 1: block logic ----
  const blockRows = [];
  const blockLogicCache = new Map();
  for (const cd of chunkData) {
    const tasks = cd.segs.map((seg, i) => ({ cd, seg, blockIndex: i + 1 }));
    const results = await pool(tasks, concurrency, async ({ cd, seg, blockIndex }) => {
      const cacheFile = path.join(cacheDir, `${safeFilename(cd.chunk.chunkId)}__block${blockIndex}${useLeanRefs ? `__lean-${leanSnapshot.sha256.slice(0, 10)}` : ""}${overlapCacheTag(seg)}.json`);
      if (fs.existsSync(cacheFile)) {
        const hit = readJson(cacheFile, null);
        if (hit && hit.version === BLOCK_LOGIC_VERSION && (!useLeanRefs || (hit.promptRevision === BLOCK_LOGIC_PROMPT_REV && hit.snapshotHash === leanSnapshot.sha256.slice(0, 10)))) return hit.data;
      }
      const leanReference = useLeanRefs ? leanKnowledge.generationReference(leanSnapshot, cd.chunk.sectionKey, { blockText: seg.text || "" }) : null;
      const leanRequirements = summarizeLeanRequirements(leanReference, useLeanRefs ? leanSnapshot.sha256.slice(0, 10) : "");
      let feedback = null;
      // Known source errors are block-local; build them inside this task (the
      // old reference to the question-loop variable threw for every new block).
      const knownSourceErrors = activeErrorsForChunk(textbookErrorRows, cd.chunk.chunkId, cd.chunk.sectionKey)
        .filter((r) => r.wrongQuote)
        .map((r) => ({ wrongQuote: r.wrongQuote, correctedQuote: r.correctedQuote || "", explanation: r.explanation || "", guidance: r.guidance || "Do not copy this source text; generate from the corrected fact.", status: r.status }));
      for (let a = 1; a <= 4; a++) {
        try {
          const raw = await logCall("block-logic", {
            section: { chunk_id: cd.chunk.chunkId, section_key: cd.chunk.sectionKey, title: cd.chunk.title },
            section_chain: cd.chain,
            ...(knownSourceErrors.length ? { known_source_errors: knownSourceErrors } : {}),
            block: { block_index: blockIndex, heading: seg.heading || `${cd.chunk.sectionKey} block ${blockIndex}`, text: seg.text || "" },
            ...(leanReference ? { lean_reference: leanReference } : {}),
            ...(feedback ? { review_feedback: { failures: [feedback], instruction: "Fix every validator failure listed; keep the same small-chain task and source basis." } } : {}),
          }, { maxTokens: 12288, temperature: 0.2 });
          const v = validateBlockLogic(raw, { chain: cd.chain, blockText: seg.text || "", sectionKey: cd.chunk.sectionKey, blockIndex });
          const leanCoverageWarnings = leanReference ? leanKnowledge.leanCoverageWarnings(v.smallChain, leanReference) : [];
          const data = { ...v, heading: seg.heading || "", blockIndex, chunkId: cd.chunk.chunkId, sectionKey: cd.chunk.sectionKey, sectionTitle: (cd.chunk.sectionPath || [])[0] || cd.chunk.title || "", ...(leanRequirements ? { leanRequirements } : {}), ...(leanReference ? { leanCoverageWarnings } : {}) };
          writeJson(cacheFile, { version: BLOCK_LOGIC_VERSION, promptRevision: BLOCK_LOGIC_PROMPT_REV, snapshotHash: useLeanRefs ? leanSnapshot.sha256.slice(0, 10) : null, data, at: new Date().toISOString() });
          return data;
        } catch (e) { feedback = e.message; }
      }
      throw new Error(`block ${cd.chunk.sectionKey}#${blockIndex} logic failed: ${feedback}`);
    });
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (r && r.__error) { console.error(`FAILED block-logic ${cd.chunk.sectionKey}#${i + 1}: ${r.__error}`); continue; }
      blockRows.push(r);
    }
  }
  // Ensure every chunk-chain step is assigned to at least one block (lexical fallback for any gap).
  for (const cd of chunkData) {
    const rows = blockRows.filter((r) => r.chunkId === cd.chunk.chunkId).sort((a, b) => a.blockIndex - b.blockIndex);
    if (!rows.length) { console.warn(`no block logic rows for ${cd.chunk.sectionKey}`); continue; }
    const covered = new Set(rows.flatMap((r) => r.stepIndices));
    const n = cd.chain.reasoningSteps.length;
    for (let i = 0; i < n; i++) {
      if (covered.has(i)) continue;
      const stepText = lower(cd.chain.reasoningSteps[i]);
      let best = rows[0], bestScore = -1;
      for (const r of rows) {
        const seg = cd.segs[r.blockIndex - 1] || {};
        const words = unique(stepText.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 4));
        const score = words.filter((w) => lower(seg.text).includes(w)).length;
        if (score > bestScore) { bestScore = score; best = r; }
      }
      const updated = { ...best, stepIndices: unique([...best.stepIndices, i]).sort((a, b) => a - b), stepIndicesFallback: unique([...(best.stepIndicesFallback || []), i]) };
      const at = blockRows.findIndex((b) => b === best);
      if (at >= 0) blockRows[at] = updated;
      covered.add(i);
      console.log(`coverage fallback: step ${i} assigned to ${cd.chunk.sectionKey} block ${best.blockIndex}`);
    }
    rows.splice(0, rows.length, ...blockRows.filter((r) => r.chunkId === cd.chunk.chunkId).sort((a, b) => a.blockIndex - b.blockIndex));
  }

  // ---- Phase 2: per-block question set ----
  const questionRows = [];
  const answersRows = [];
  const thinkingRows = [];
  // Lean-reference runs must NOT hit the plain qa cache: the injected reference
  // changes the prompt, so cache under a snapshot-hash-specific directory.
  const qCacheDir = path.join(cacheDir, useLeanRefs ? `qa-lean-${leanSnapshot.sha256.slice(0, 10)}` : "qa");
  fs.mkdirSync(qCacheDir, { recursive: true });
  for (const cd of chunkData) {
    const rows = blockRows.filter((r) => r.chunkId === cd.chunk.chunkId).sort((a, b) => a.blockIndex - b.blockIndex);
    const results = await pool(rows, concurrency, async (bl) => {
      const seg = cd.segs[bl.blockIndex - 1] || {};
      const knownSourceErrors = activeErrorsForChunk(textbookErrorRows, cd.chunk.chunkId, cd.chunk.sectionKey)
        .filter((r) => r.wrongQuote)
        .map((r) => ({ wrongQuote: r.wrongQuote, correctedQuote: r.correctedQuote || "", explanation: r.explanation || "", guidance: r.guidance || "Do not copy this source text; generate from the corrected fact.", status: r.status }));
      const texErrHash = knownSourceErrors.length ? require("crypto").createHash("sha256").update(JSON.stringify(knownSourceErrors)).digest("hex").slice(0, 8) : "";
      const cacheFile = path.join(qCacheDir, `${safeFilename(cd.chunk.chunkId)}__block${bl.blockIndex}${texErrHash ? `__texerr${texErrHash}` : ""}${overlapCacheTag(seg)}.json`);
      if (fs.existsSync(cacheFile)) { const hit = readJson(cacheFile, null); if (hit && hit.version === VERSION && hit.promptRevision === QA_PROMPT_REV) return hit.data; }
      // Traps are always statement form (no question-form traps in this round).
      const trapForm = "statement";
      const leanReference = useLeanRefs ? leanKnowledge.generationReference(leanSnapshot, cd.chunk.sectionKey, { blockText: seg.text || "", smallChain: bl.smallChain }) : null;
      let feedback = null;
      let lastRaw = "";
      for (let a = 1; a <= 5; a++) {
        try {
          const naturalBaseMax = Math.max(BASE_QA_MIN, bl.smallChain?.steps?.length || 1);
          const baseMax = maxBaseOverride ? Math.min(maxBaseOverride, naturalBaseMax) : naturalBaseMax;
          const raw = await logCall("block-qa-set", {
            section: { chunk_id: cd.chunk.chunkId, section_key: cd.chunk.sectionKey, title: cd.chunk.title },
            block: { block_index: bl.blockIndex, heading: seg.heading || bl.heading || "", text: seg.text || "" },
            section_chain: cd.chain,
            assigned_section_steps: bl.stepIndices.map((i) => ({ index: i, text: cd.chain.reasoningSteps[i] })),
            small_chain: bl.smallChain,
            ...(knownSourceErrors.length ? { known_source_errors: knownSourceErrors } : {}),
            base_qa_min: BASE_QA_MIN,
            base_qa_max: baseMax,
            base_qa_policy: "Choose N >= 1 base QAs (N <= base_qa_max for this block). The union of chain_step_ids over the base QAs must cover every small-chain step 0..n-1, including the final result step; each base covers at least one step; no two bases may have identical chain_step_ids. Use more than one base when the block contains distinct mechanisms/derivations; do not mechanically split every step. Each base anchors exactly one trap + one true/false + one single-choice + one multiple-choice.",
            trap_form: trapForm,
            ...(leanReference ? { lean_reference: leanReference } : {}),
            ...(feedback ? { review_feedback: { failures: [feedback], instruction: "Fix every validator failure listed; keep collective coverage and all derived items valid." } } : {}),
          }, { maxTokens: 24576, temperature: 0.25 });
          lastRaw = typeof raw === "string" ? raw : JSON.stringify(raw);
          const v = validateQuestionSet(raw, { blockText: seg.text || "", sectionKey: cd.chunk.sectionKey, smallChainStepCount: bl.smallChain.steps.length, trapForm, blockIndex: bl.blockIndex });
          if (maxBaseOverride && v.baseQas.length > maxBaseOverride) throw new Error(`base_qas has ${v.baseQas.length} bases but --max-base=${maxBaseOverride} for this retry; emit at most ${maxBaseOverride} base QA covering the whole small chain inside this inner block`);
          writeJson(cacheFile, { version: VERSION, promptRevision: QA_PROMPT_REV, data: v, at: new Date().toISOString() });
          return v;
        } catch (e) { feedback = e.message; }
      }
      try { fs.writeFileSync(cacheFile.replace(/\.json$/, ".failed.json"), JSON.stringify({ block: `${cd.chunk.sectionKey}#${bl.blockIndex}`, feedback, lastRaw, at: new Date().toISOString() }, null, 1)); } catch {}
      throw new Error(`block ${cd.chunk.sectionKey}#${bl.blockIndex} questions failed: ${feedback} | lastRaw=${String(lastRaw || "").replace(/\s+/g, " ").slice(0, 700)}`.slice(0, 1600));
    });
    for (let i = 0; i < results.length; i++) {
      const bl = rows[i], v = results[i];
      if (!v || v.__error) { console.error(`FAILED block-qa ${cd.chunk.sectionKey}#${bl.blockIndex}: ${v?.__error || "empty"}`); continue; }
      const baseCount = v.baseQas.length;
      const baseIdFor = (k) => baseCount === 1 ? `${cd.chunk.chunkId}::qb${bl.blockIndex}::base` : `${cd.chunk.chunkId}::qb${bl.blockIndex}::base${k}`;
      const derivedIdFor = (k, suffix) => baseCount === 1 ? `${cd.chunk.chunkId}::qb${bl.blockIndex}::${suffix}` : `${cd.chunk.chunkId}::qb${bl.blockIndex}::base${k}::${suffix}`;
      const common = {
        runId: RUN, bookId: BOOK, chunkId: cd.chunk.chunkId, chunkTitle: cd.chunk.title || "", sectionKey: cd.chunk.sectionKey || "",
        sectionTitle: (cd.chunk.sectionPath || [])[0] || cd.chunk.title || "", blockId: `${cd.chunk.chunkId}::block:${bl.blockIndex}`, blockIndex: bl.blockIndex,
        blockHeading: bl.heading || "", questionSetVersion: VERSION, generationType: ROUND, baseQaCount: baseCount, baseQaMinPerBlock: BASE_QA_MIN,
        status: "generated", qualityStatus: "source+assumption-checked", createdAt: new Date().toISOString(),
      };
      for (let bIdx = 0; bIdx < baseCount; bIdx++) {
        const base = v.baseQas[bIdx];
        const k = bIdx + 1;
        const baseId = baseIdFor(k);
        const seqBase = (k - 1) * 5;
        const rowCommon = { ...common, baseQuestionId: baseId, baseIndex: k, baseCount };
        // ---------- base QA ----------
        questionRows.push({
          ...rowCommon, questionId: baseId, id: baseId, sequence: seqBase + 1, variant: "base_qa", kind: "qa", assessmentKind: "qa", questionType: "single",
          question: base.baseQa.question, referenceAnswer: base.baseQa.referenceAnswer, ...(DEFER_QA_ANSWER_THINKING ? {} : { answer: base.baseQa.referenceAnswer }), assumptions: base.baseQa.assumptions,
          chainStepIds: base.baseQa.chainStepIds, focusPoint: base.baseQa.focusPoint, evidenceQuotes: base.baseQa.evidenceQuotes,
          assessmentMeta: { stem: base.baseQa.question }, answerStatus: DEFER_QA_ANSWER_THINKING ? "deferred" : "reference-answer", thinkingStatus: DEFER_QA_ANSWER_THINKING ? "deferred" : "not-generated",
        });
        const mkDerived = (suffix, variant, kind, extra) => ({
          ...rowCommon, questionId: derivedIdFor(k, suffix), id: derivedIdFor(k, suffix), sequence: seqBase + extra.sequence,
          variant, kind, assessmentKind: kind, ...extra.fields,
        });
        // ---------- trap QA ----------
        questionRows.push(mkDerived("trap", "trap_qa", "counterexample", {
          sequence: 2, fields: {
            question: base.trapQa.question, trapForm: base.trapQa.trapForm, counterexample: { flawType: "false_premise", falsePremise: base.trapQa.falsePremise, whyFalse: base.trapQa.whyFalse, expectedCorrection: base.trapQa.expectedCorrection },
            referenceAnswer: base.trapQa.referenceAnswer, ...(DEFER_QA_ANSWER_THINKING ? {} : { answer: base.trapQa.referenceAnswer, thinking: base.trapQa.thinking }), assumptions: base.trapQa.assumptions,
            chainStepIds: base.trapQa.chainStepIds, focusPoint: base.trapQa.focusPoint, evidenceQuotes: base.trapQa.evidenceQuotes,
            assessmentMeta: { stem: base.trapQa.question, options: [], form: base.trapQa.trapForm },
            answerStatus: DEFER_QA_ANSWER_THINKING ? "deferred" : "generated", thinkingStatus: DEFER_QA_ANSWER_THINKING ? "deferred" : "generated",
          },
        }));
        // ---------- true / false ----------
        questionRows.push(mkDerived("tf", "true_false", "trueFalse", {
          sequence: 3, fields: {
            question: `Determine whether the following statement is true or false: ${base.trueFalse.statement}`, statement: base.trueFalse.statement, expectedAnswer: base.trueFalse.expectedAnswer,
            rationale: base.trueFalse.rationale, assumptions: base.trueFalse.assumptions, chainStepIds: base.trueFalse.chainStepIds, focusPoint: base.trueFalse.focusPoint, evidenceQuotes: base.trueFalse.evidenceQuotes,
            assessmentMeta: { statement: base.trueFalse.statement, expectedAnswer: base.trueFalse.expectedAnswer },
          },
        }));
        // ---------- single choice ----------
        questionRows.push(mkDerived("sc", "single_choice", "singleChoice", {
          sequence: 4, fields: {
            question: base.singleChoice.question, stem: base.singleChoice.question, options: base.singleChoice.options, optionTruth: base.singleChoice.optionTruth, correctOption: base.singleChoice.correctOption, rationale: base.singleChoice.rationale,
            assumptions: base.singleChoice.assumptions, chainStepIds: base.singleChoice.chainStepIds, focusPoint: base.singleChoice.focusPoint, evidenceQuotes: base.singleChoice.evidenceQuotes,
            assessmentMeta: { stem: base.singleChoice.question, options: base.singleChoice.options, optionTruth: base.singleChoice.optionTruth, correctOption: base.singleChoice.correctOption },
          },
        }));
        // ---------- multiple choice ----------
        questionRows.push(mkDerived("mc", "multi_choice", "multiChoice", {
          sequence: 5, fields: {
            question: base.multiChoice.question, stem: base.multiChoice.question, options: base.multiChoice.options, optionTruth: base.multiChoice.optionTruth, correctOptions: base.multiChoice.correctOptions, rationale: base.multiChoice.rationale,
            assumptions: base.multiChoice.assumptions, chainStepIds: base.multiChoice.chainStepIds, focusPoint: base.multiChoice.focusPoint, evidenceQuotes: base.multiChoice.evidenceQuotes,
            assessmentMeta: { stem: base.multiChoice.question, options: base.multiChoice.options, optionTruth: base.multiChoice.optionTruth, correctOptions: base.multiChoice.correctOptions },
          },
        }));
        if (!DEFER_QA_ANSWER_THINKING) answersRows.push({ ...rowCommon, questionId: derivedIdFor(k, "trap"), id: derivedIdFor(k, "trap"), question: base.trapQa.question, assessmentKind: "counterexample", kind: "counterexample", trapForm: base.trapQa.trapForm, baseQuestionId: baseId, answer: base.trapQa.referenceAnswer, thinking: base.trapQa.thinking, answerOrigin: "block-round-reference", model: modelKey, chunkId: cd.chunk.chunkId, sectionKey: cd.chunk.sectionKey, status: "accepted" });
        if (!DEFER_QA_ANSWER_THINKING) thinkingRows.push({ ...rowCommon, questionId: derivedIdFor(k, "trap"), id: derivedIdFor(k, "trap"), question: base.trapQa.question, assessmentKind: "counterexample", kind: "counterexample", trapForm: base.trapQa.trapForm, baseQuestionId: baseId, thinking: base.trapQa.thinking, model: modelKey, chunkId: cd.chunk.chunkId, sectionKey: cd.chunk.sectionKey, status: "accepted" });
      }
    }
    log(`questions ${cd.chunk.sectionKey}: ${results.filter((x) => x && !x.__error).length}/${rows.length} blocks`);
  }

  if (onlyBlocks) { console.log("only-blocks mode; not writing question rows"); }
  if (!questionRows.length) throw new Error("no question rows generated");
  const expectedBlocks = chunkData.reduce((n, cd) => n + cd.segs.length, 0);
  const gotBlocks = new Set(questionRows.filter((q) => q.variant === "base_qa").map((q) => `${q.chunkId}#${q.blockIndex}`)).size;
  if (gotBlocks !== expectedBlocks) console.error(`WARNING: generated base QA for ${gotBlocks}/${expectedBlocks} blocks; missing blocks must be rerun`);

  // ---- merge artifacts ----
  const targetIds = new Set(targets.map((c) => String(c.chunkId)));
  const finalQuestions = [];
  for (const c of chunks.slice().sort((a, b) => Number(a.order) - Number(b.order))) {
    if (targetIds.has(String(c.chunkId))) {
      finalQuestions.push(...questionRows.filter((q) => q.chunkId === c.chunkId).sort((a, b) => Number(a.blockIndex) - Number(b.blockIndex) || Number(a.sequence) - Number(b.sequence)));
    } else {
      finalQuestions.push(...oldQuestions.filter((q) => q.chunkId === c.chunkId));
    }
  }
  writeJsonlAtomic(questionsFile, finalQuestions);
  // block logic: replace all rows for target chunks
  let existingBlock = readJsonl(blockLogicFile);
  existingBlock = existingBlock.filter((r) => !targetIds.has(String(r.chunkId)));
  const newBlockRows = blockRows.map((b) => ({
    runId: RUN, bookId: BOOK, chunkId: b.chunkId, sectionKey: b.sectionKey, sectionTitle: b.sectionTitle, order: Number(chunks.find((c) => c.chunkId === b.chunkId)?.order || 0),
    blockIndex: b.blockIndex, blockId: `${b.chunkId}::block:${b.blockIndex}`, heading: b.heading, stepIndices: b.stepIndices,
    stepIndicesFallback: b.stepIndicesFallback || [], role: b.role, smallChain: b.smallChain, evidenceQuotes: b.evidenceQuotes,
    ...(b.leanRequirements ? { leanRequirements: b.leanRequirements } : {}),
    ...(b.leanCoverageWarnings ? { leanCoverageWarnings: b.leanCoverageWarnings } : {}),
  }));
  writeJsonlAtomic(blockLogicFile, [...existingBlock, ...newBlockRows].sort((a, b) => Number(a.order) - Number(b.order) || a.blockIndex - b.blockIndex));
  // logic rows: update chain where repaired; write
  const finalLogic = logicRows.map((r) => targetIds.has(String(r.chunkId)) ? (chunkData.find((cd) => cd.chunk.chunkId === r.chunkId)?.logicRow || r) : r);
  writeJsonlAtomic(logicFile, finalLogic);
  for (const cd of chunkData) {
    const secItems = questionRows.filter((q) => q.chunkId === cd.chunk.chunkId);
    const secBases = secItems.filter((q) => q.variant === "base_qa");
    const countsByBlock = {};
    for (const q of secBases) countsByBlock[q.blockIndex] = (countsByBlock[q.blockIndex] || 0) + 1;
    writeJson(path.join(step4, "section-questions", `${safeFilename(cd.chunk.chunkId)}.json`), {
      chunkId: cd.chunk.chunkId, sectionKey: cd.chunk.sectionKey || "", sectionTitle: (cd.chunk.sectionPath || [])[0] || cd.chunk.title || "",
      questionSetVersion: VERSION, generationType: ROUND, baseQaMinPerBlock: BASE_QA_MIN, baseQaMaxPerBlock: Math.max(BASE_QA_MIN, ...Object.values(countsByBlock)), blockCount: cd.segs.length,
      baseQaCountsByBlock: countsByBlock,
      counts: { blocks: cd.segs.length, baseQa: secBases.length, derivedPerBase: 4, total: secItems.length },
      answersGenerated: DEFER_QA_ANSWER_THINKING ? 0 : secItems.filter((q) => q.variant === "trap_qa").length, thinkingGenerated: DEFER_QA_ANSWER_THINKING ? 0 : secItems.filter((q) => q.variant === "trap_qa").length, items: secItems,
    });
  }
  const answers = [...oldAnswers, ...answersRows];
  const thinking = [...oldThinking, ...thinkingRows];
  fs.mkdirSync(path.dirname(path.join(out, "step 07-answer", RUN, "answers.jsonl")), { recursive: true });
  fs.mkdirSync(path.dirname(path.join(out, "step 08-thinking", RUN, "thinking.jsonl")), { recursive: true });
  writeJsonlAtomic(path.join(out, "step 07-answer", RUN, "answers.jsonl"), answers);
  writeJsonlAtomic(path.join(out, "step 08-thinking", RUN, "thinking.jsonl"), thinking);

  // ---- summaries ----
  // Aggregate ALL current block-round rows (not only the sections touched by this invocation):
  // partial section reruns must never shrink the round ledger or hide already-generated chapters.
  const byKind = {};
  for (const q of finalQuestions) byKind[q.kind] = (byKind[q.kind] || 0) + 1;
  const allBlockQs = finalQuestions.filter((q) => q.generationType === ROUND);
  const blockCredits = [...new Set(allBlockQs.map((q) => `${q.chunkId}#${q.blockIndex}`))];
  const baseByBlock = {};
  for (const q of allBlockQs.filter((q) => q.variant === "base_qa")) { const k = `${q.chunkId}#${q.blockIndex}`; baseByBlock[k] = (baseByBlock[k] || 0) + 1; }
  const baseCounts = Object.values(baseByBlock);
  const summary = {
    round: ROUND, version: VERSION, generatedAt: new Date().toISOString(),
    targetSections: targets.map((c) => c.sectionKey),
    chapters: unique(allBlockQs.map((q) => String(q.sectionKey || "").split(".")[0])).filter(Boolean).sort((a, b) => Number(a) - Number(b)),
    sections: unique(allBlockQs.map((q) => q.sectionKey)),
    chunks: unique(allBlockQs.map((q) => q.chunkId)).length,
    innerBlocks: blockCredits.length,
    baseQaMinPerBlock: BASE_QA_MIN, baseQaMaxPerBlock: baseCounts.length ? Math.max(...baseCounts) : 0,
    baseQaPerBlockPolicy: "at least 1 per inner block; N chosen by model (N <= small_chain.steps.length); union of base chain_step_ids must cover every small-chain step",
    baseQaCountsByBlock: baseByBlock, blocksWithMultipleBase: baseCounts.filter((n) => n > 1).length,
    baseQaTotal: allBlockQs.filter((q) => q.variant === "base_qa").length,
    derivedPerBase: 4, trapQaTotal: allBlockQs.filter((q) => q.variant === "trap_qa").length,
    trueFalseTotal: allBlockQs.filter((q) => q.kind === "trueFalse").length, singleChoiceTotal: allBlockQs.filter((q) => q.kind === "singleChoice").length, multipleChoiceTotal: allBlockQs.filter((q) => q.kind === "multiChoice").length,
    chapter1415Questions: allBlockQs.length, runQuestions: finalQuestions.length, questionsByKind: byKind,
    versions: [...new Set(allBlockQs.map((q) => q.questionSetVersion || "unknown"))],
    trapForms: { statement: allBlockQs.filter((q) => q.variant === "trap_qa" && q.trapForm === "statement").length, question: allBlockQs.filter((q) => q.variant === "trap_qa" && q.trapForm === "question").length },
    chainAudits: [...chainAuditResults.values()].map((r) => ({ verdict: r?.verdict, issues: r?.issues || [] })), repairedChains: chunkData.filter((cd) => cd.logicRow.chainAudit?.verdict === "repaired").map((cd) => cd.chunk.sectionKey),
    coverage: Object.fromEntries(chunkData.map((cd) => [cd.chunk.sectionKey, { steps: cd.chain.reasoningSteps.length, assigned: unique(blockRows.filter((b) => b.chunkId === cd.chunk.chunkId).flatMap((b) => b.stepIndices)).length }])),
    leanCalibration: useLeanRefs ? {
      enabled: true, snapshotPath: leanSnapshotPath, snapshotHash: leanSnapshot.sha256,
      targetPrefixes: TARGET_PREFIXES,
      blocksWithLeanReference: blockRows.filter((b) => b.leanRequirements).length,
      requiredHypotheses: blockRows.reduce((n, b) => n + (b.leanRequirements?.required_hypotheses?.length || 0), 0),
      sourceUnclearHypotheses: blockRows.reduce((n, b) => n + (b.leanRequirements?.source_unclear_hypotheses?.length || 0), 0),
      blocksWithCoverageWarnings: blockRows.filter((b) => (b.leanCoverageWarnings || []).length).length,
      leanCoverageWarnings: blockRows.reduce((n, b) => n + (b.leanCoverageWarnings?.length || 0), 0),
      note: "Lean reference is injected into block-logic and block-QA prompts; block rows carry leanRequirements and deterministic leanCoverageWarnings; public stems must state source-unclear required hypotheses (see block-qa-set.md / lean-math-audit.md).",
    } : { enabled: false },
  };
  writeJson(path.join(step4, "chapter14-15-block-qa-summary.json"), summary);
  const oldGen = manifest.logicQuestionsGeneration || {};
  const gen = { ...oldGen, questions: finalQuestions.length, questionsByKind: byKind, answersGenerated: answers.length, thinkingGenerated: thinking.length, chapter1415BlockRound: summary, note: "Block-based QA round (block-qa-v2): ≥1 base QA per inner block (N chosen to cover every step of the block small chain), each base anchors 4 derived items (statement trap QA / TF / SC / MC); block logic + per-block section-chain roles in block-logic.jsonl; legacy 143 sections unchanged." };
  manifest.logicQuestionsGeneration = gen; manifest.sectionLogicQuestions = gen; manifest.chapter1415BlockRound = summary;
  manifest.reviewStatus = "chapter14-15-block-qa-generated-awaiting-eval";
  writeJson(path.join(runDir, "manifest.json"), manifest);
  const st = readJson(path.join(runDir, "run-state.json"), {}) || {};
  writeJson(path.join(runDir, "run-state.json"), { ...st, status: "chapter14-15-block-qa-generated", phase: "awaiting-model-eval", updatedAt: new Date().toISOString(), chapter1415BlockRound: summary, logicQuestionsGeneration: gen });
  let previews = [];
  if (arg("no-previews", "") !== "1") {
    try { previews = writeChunkPreviews({ book: { bookId: BOOK, outputDir: out }, runId: RUN }); }
    catch (e) { console.error("preview rebuild failed:", e.message); }
  }
  // Error-ledger collective recheck: after each chapter's questions are written,
  // scan it for all previously recorded (non-whitelisted) project errors.
  if (arg("error-ledger-check", "1") !== "0") {
    try {
      const { execFileSync } = require("child_process");
      const ledgerScript = path.join(__dirname, "error-ledger.js");
      const chapters = [...new Set(chunkData.map((cd) => String(cd.chunk.sectionKey || "").split(".")[0]).filter((x) => /^\d+$/.test(x)))].sort((a, b) => Number(a) - Number(b));
      for (const ch of chapters) {
        const ledgerOut = execFileSync(process.execPath, [ledgerScript, "check", "--run-id=" + RUN, "--chapter=" + ch, "--output-root=" + outputRoot], { encoding: "utf8", timeout: 120000 });
        console.log(`[error-ledger] chapter ${ch}: ${String(ledgerOut).trim().split("\n").slice(-1)[0]}`);
      }
    } catch (e) { console.warn("[error-ledger] check skipped/failed:", String(e.message || e).slice(0, 240)); }
  }
  console.log(JSON.stringify({ summary: { sections: summary.sections, blocks: summary.innerBlocks, questions1415: summary.chapter1415Questions, runQuestions: summary.runQuestions, byKind, trapForms: summary.trapForms, chainAudits: summary.chainAudits.map((x) => x.verdict), repaired: summary.repairedChains, coverage: summary.coverage }, previews: previews.length }, null, 2));
}

main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

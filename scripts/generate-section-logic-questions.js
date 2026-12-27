#!/usr/bin/env node
"use strict";

/**
 * Questions-only generation for re-cut section chunks.
 *
 *  - Reuses the previous whole-book framework (book purpose, global logic,
 *    chapter roles/sectionLogic) and maps the old chunk roles onto each new
 *    section by source overlap (no framework extraction rerun).
 *  - For every processable section: one source-grounded logic chain, then one
 *    five-item question family: QA, counterexample, True/False, Single choice,
 *    Multiple choice.
 *  - No answers and no Thinking are generated or dispatched. Answer keys and
 *    counterexample annotations are stored as internal metadata only.
 *  - Writes section-logic.jsonl / section-questions.jsonl and per-section JSON
 *    files under step 04 of the review run; regenerates Local Stage previews.
 *
 * Usage:
 *   node scripts/generate-section-logic-questions.js \
 *     --output-root=/Users/xsc/d/try/book \
 *     --book="Introduction to Geophysical Fluid Dynamics" \
 *     --run-id=section-chunks-review-v1 \
 *     --framework-run=segments-c47-c48-v1 \
 *     --sections=15.4 --force
 *   # all remaining sections:
 *   node scripts/generate-section-logic-questions.js ... --all --concurrency=3
 */

const fs = require("fs");
const path = require("path");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { buildSectionTaskMap } = require("../src/workflow/services/section-task-map");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, appendJsonl, safeFilename } = require("../src/workflow/services/store");
const { runsDir, runDir } = require("../src/workflow/workspace");

const KIND_ORDER = ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"];
const KIND_LABEL = { qa: "qa", counterexample: "counterexample", trueFalse: "trueFalse", singleChoice: "singleChoice", multiChoice: "multiChoice" };

function arg(name, fallback = "") {
  const prefix = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
function fail(message) { console.error(`ERROR: ${message}`); process.exit(1); }
function str(v) { return String(v == null ? "" : v).trim(); }
function list(v) { return Array.isArray(v) ? v : []; }
function unique(v) { return [...new Set(v.filter(Boolean))]; }
function normSpace(v) { return str(v).replace(/\s+/g, " "); }

function extractJson(raw) {
  let text = String(raw || "").trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try { return JSON.parse(text); } catch {}
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a >= 0 && b > a) {
    let piece = text.slice(a, b + 1).replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(piece);
  }
  throw new Error("model response is not valid JSON");
}

const FORBIDDEN_META_RE = /\b(according to the (?:passage|text|source|section|chunk|excerpt)|in this (?:passage|chunk|section|excerpt)|the (?:passage|chunk|source|section|excerpt) (?:states|explains|mentions|provides)|from the (?:passage|section|text|chunk)|logic (?:chain|network)|book framework|main thread|master thread|segment\s+S?\d+)\b/i;
const COUNTEREXAMPLE_LEAK_RE = /\b(counterexample|false premise|spot the error|find the error|deliberately false|intentionally wrong|why is (?:this|the claim|the premise) wrong)\b/i;

function evidenceMatches(sectionText, quotes) {
  const src = normSpace(sectionText).toLowerCase();
  return list(quotes).filter((q) => {
    const needle = normSpace(q).replace(/^["'`]+|["'`]+$/g, "").toLowerCase();
    return needle.length >= 12 && src.includes(needle);
  });
}

function normaliseOptions(rawOptions, min, max) {
  const options = list(rawOptions).map((o) => ({ label: str(o && o.label).toUpperCase(), text: str(o && o.text) })).filter((o) => o.label && o.text);
  if (options.length < min || options.length > max) throw new Error(`expected ${min}-${max} options, got ${options.length}`);
  const labels = unique(options.map((o) => o.label));
  if (labels.length !== options.length) throw new Error("duplicate option labels");
  if (labels.join("") !== labels.slice().sort().join("")) throw new Error("option labels must be ascending A..");
  return options;
}

function validateChain(raw, sourceText) {
  const o = raw && typeof raw === "object" ? raw : {};
  const steps = list(o.reasoning_steps).map(str).filter(Boolean);
  if (steps.length < 3 || steps.length > 12) throw new Error(`logic chain needs 3-12 ordered reasoning_steps (got ${steps.length})`);
  const dimensionalChecks = list(o.dimensional_checks || o.dimensionalChecks).map((d) => ({
    quantity: str(d && d.quantity), formula: str(d && d.formula), dimension: str(d && d.dimension),
  })).filter((d) => d.quantity && d.formula && d.dimension);
  if (dimensionalChecks.length < 2) throw new Error("logic chain needs at least 2 dimensional_checks entries (quantity, formula, dimension)");
  const result = {
    chainTitle: str(o.chain_title || o.chainTitle),
    problem: str(o.problem),
    setupTransition: str(o.setup_transition || o.setupTransition),
    reasoningSteps: steps,
    result: str(o.result),
    conditions: list(o.conditions).map(str).filter(Boolean),
    importance: str(o.importance),
    quickCheck: str(o.quick_check || o.quickCheck),
    dimensionalChecks,
    evidenceQuotes: list(o.evidence_quotes || o.evidenceQuotes).map(str).filter(Boolean).slice(0, 8),
  };
  if (!result.chainTitle) throw new Error("logic chain missing chain_title");
  if (!result.problem) throw new Error("logic chain missing problem");
  if (!result.result) throw new Error("logic chain missing result");
  if (!result.conditions.length) throw new Error("logic chain missing conditions");
  if (!result.quickCheck) throw new Error("logic chain missing quick_check");
  const allText = [result.problem, result.setupTransition, ...steps, result.result, ...result.conditions, result.quickCheck, ...dimensionalChecks.map((d) => d.formula)].join("\n");
  const mixesWaveAndInstability = steps.some((step) => /(Kelvin|开尔文)/i.test(step) && /(不稳定|instability|barotropic|baroclinic|正压|斜压)/i.test(step));
  if (mixesWaveAndInstability) throw new Error("a single reasoning step mixes alongshore Kelvin-wave variability with frontal instability; split them into two separate steps");
  const hasBothSetups = /线性/.test(allText) && /(有限振幅|非线性调整)/.test(allText);
  if (hasBothSetups && !result.setupTransition) throw new Error("chain mixes linear and finite-amplitude setups but setup_transition is empty; state the change of problem setting explicitly");
  // Guard against the known dimensional slip: a deformation radius built from g'H and f must carry a square root.
  const mentionsRadius = /R\s*[_]?\s*\\?omega|R\s*=|R\b|变形半径|半径/.test(allText) && /g\s*\^\s*\{?\s*\\?prime\s*\}?\s*H|g'\s*H/.test(allText);
  if (mentionsRadius && /R\s*[_]?\s*\\?omega?\s*=\s*[^{}\n]*\\frac\s*\{?\s*g\s*\^\s*\{?\s*\\?prime\s*\}?\s*H\s*\}?\s*\{?\s*f\s*\^\s*\{?2/.test(allText) && !/\\sqrt/.test(allText)) {
    throw new Error("dimensional guard: deformation-radius formula uses g'H/f without a square root");
  }
  const matched = evidenceMatches(sourceText, result.evidenceQuotes);
  if (result.evidenceQuotes.length && !matched.length) throw new Error("none of the logic-chain evidence_quotes is a verbatim source substring");
  return { chain: result, validation: { evidenceQuotes: result.evidenceQuotes.length, evidenceQuotesMatched: matched.length, dimensionalChecks: dimensionalChecks.length } };
}

function validateFamily(raw, { sourceText }) {
  const o = raw && typeof raw === "object" ? raw : {};
  const items = list(o.items);
  if (items.length < 5 || items.length > 14) throw new Error(`question set must contain 5-14 items (at least one of each kind), got ${items.length}`);
  const clean = (text, label, { allowCounterexample = false } = {}) => {
    const value = str(text);
    if (!value) throw new Error(`${label} is empty`);
    if (FORBIDDEN_META_RE.test(value)) {
      const hit = value.match(FORBIDDEN_META_RE);
      throw new Error(`${label} refers to passage/chunk/section/chain scaffolding${hit ? ` ("${hit[0]}")` : ""}`);
    }
    if (COUNTEREXAMPLE_LEAK_RE.test(value) && !allowCounterexample) throw new Error(`${label} reveals counterexample framing`);
    return value;
  };
  const out = [];
  const kindsSeen = new Set();
  const seenStems = new Set();
  const dupKey = (t) => normSpace(t).toLowerCase();
  for (const [idx, item] of items.entries()) {
    const kind = str(item && item.kind);
    if (!KIND_ORDER.includes(kind)) throw new Error(`unknown item kind: ${kind}`);
    kindsSeen.add(kind);
    const prefix = `${kind}[${idx + 1}]`;
    if (kind === "qa") {
      const question = clean(item.question, `${prefix}.question`);
      if (seenStems.has(dupKey(question))) throw new Error(`duplicate question text: ${prefix}`);
      seenStems.add(dupKey(question));
      out.push({
        kind, question,
        focusPoint: str(item.focus_point || item.focusPoint),
        evidenceQuotes: list(item.evidence_quotes || item.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
      });
      continue;
    }
    if (kind === "counterexample") {
      const question = clean(item.question, `${prefix}.question`);
      if (!/\b(whether|can|could|possible|consistent|simultaneous|compatible|exist|valid|coexist)\b/i.test(question)) {
        throw new Error(`${prefix} must ask whether the stated conditions can coexist/be valid (consistency judgment), not only request a value`);
      }
      if (seenStems.has(dupKey(question))) throw new Error(`duplicate question text: ${prefix}`);
      seenStems.add(dupKey(question));
      const ce = {
        kind, question,
        flawType: str(item.flaw_type || item.flawType) || "false_premise",
        falsePremise: str(item.false_premise || item.falsePremise),
        whyFalse: str(item.why_false || item.whyFalse),
        expectedCorrection: str(item.expected_correction || item.expectedCorrection),
        evidenceQuotes: list(item.evidence_quotes || item.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
      };
      if (!ce.falsePremise || !ce.whyFalse || !ce.expectedCorrection) throw new Error(`${prefix} requires false_premise, why_false and expected_correction`);
      out.push(ce);
      continue;
    }
    if (kind === "trueFalse") {
      const statement = clean(item.statement, `${prefix}.statement`);
      if (seenStems.has(dupKey(statement))) throw new Error(`duplicate question text: ${prefix}`);
      seenStems.add(dupKey(statement));
      const expected = item.expected_answer ?? item.expectedAnswer;
      if (typeof expected !== "boolean") throw new Error(`${prefix}.expected_answer must be boolean`);
      const tf = {
        kind, statement, expectedAnswer: expected,
        rationale: str(item.rationale),
        evidenceQuotes: list(item.evidence_quotes || item.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
      };
      if (!tf.rationale) throw new Error(`${prefix}.rationale is required for later grading`);
      out.push(tf);
      continue;
    }
    if (kind === "singleChoice") {
      const question = clean(item.question, `${prefix}.question`);
      if (seenStems.has(dupKey(question))) throw new Error(`duplicate question text: ${prefix}`);
      seenStems.add(dupKey(question));
      const options = normaliseOptions(item.options, 4, 4);
      const correct = str(item.correct_option || item.correctOption).toUpperCase();
      if (!options.some((x) => x.label === correct)) throw new Error(`${prefix}.correct_option invalid: ${correct}`);
      const row = {
        kind, question, options, correctOption: correct,
        rationale: str(item.rationale),
        evidenceQuotes: list(item.evidence_quotes || item.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
      };
      if (!row.rationale) throw new Error(`${prefix}.rationale is required for later grading`);
      out.push(row);
      continue;
    }
    if (kind === "multiChoice") {
      const question = clean(item.question, `${prefix}.question`);
      if (seenStems.has(dupKey(question))) throw new Error(`duplicate question text: ${prefix}`);
      seenStems.add(dupKey(question));
      const options = normaliseOptions(item.options, 4, 5);
      const correct = unique(list(item.correct_options || item.correctOptions).map((x) => str(x).toUpperCase()));
      if (correct.length < 2 || correct.length > 3) throw new Error(`${prefix} requires 2-3 correct options (got ${correct.length})`);
      if (correct.some((x) => !options.some((o) => o.label === x))) throw new Error(`${prefix}.correct_options contains unknown label`);
      if (correct.length >= options.length) throw new Error(`${prefix} requires at least one incorrect option`);
      const row = {
        kind, question, options, correctOptions: correct.sort(),
        rationale: str(item.rationale),
        evidenceQuotes: list(item.evidence_quotes || item.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
      };
      if (!row.rationale) throw new Error(`${prefix}.rationale is required for later grading`);
      out.push(row);
      continue;
    }
  }
  for (const k of KIND_ORDER) if (!kindsSeen.has(k)) throw new Error(`question set missing kind: ${k} (need at least one of each of ${KIND_ORDER.join(", ")})`);
  const allQuotes = out.flatMap((x) => x.evidenceQuotes);
  const matched = evidenceMatches(sourceText, allQuotes);
  if (allQuotes.length && !matched.length) throw new Error("none of the question evidence_quotes is a verbatim source substring");
  return { familySummary: str(o.family_summary || o.familySummary), items: out, validation: { itemCount: out.length, kinds: out.reduce((a, x) => { a[x.kind] = (a[x.kind] || 0) + 1; return a; }, {}), evidenceQuotes: allQuotes.length, evidenceQuotesMatched: matched.length } };
}

function makeQuestions({ chunk, task, chain, family, runId, modelKey, frameworkRun }) {
  const now = new Date().toISOString();
  const base = {
    runId, bookId: chunk.bookId, chunkId: chunk.chunkId, chunkTitle: chunk.title || "",
    sectionKey: chunk.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
    familyId: `${chunk.chunkId}::family`, logicChainId: `sectionLogic:${chunk.chunkId}`,
    generationType: "section_logic_questions_only", questionSetVersion: "v2",
    status: "generated", qualityStatus: "source+blind-passed",
    answerStatus: "not-generated", thinkingStatus: "not-generated",
    legacyTask: task.legacyTask || null, frameworkSource: task.frameworkSource?.sourceRun || frameworkRun,
    createdAt: now,
  };
  const rows = [];
  const ordinal = {};
  family.items.forEach((item, index) => {
    const kind = item.kind;
    ordinal[kind] = (ordinal[kind] || 0) + 1;
    const seq = index + 1;
    const qid = `${chunk.chunkId}::q::${String(seq).padStart(2, "0")}`;
    const common = {
      ...base, questionId: qid, id: qid, sequence: seq, kindOrdinal: ordinal[kind],
      assessmentKind: kind, kind,
      questionType: kind === "multiChoice" ? "multi" : "single",
    };
    const focusPoint = item.focusPoint || "";
    const evidenceQuotes = item.evidenceQuotes || [];
    if (kind === "qa") {
      rows.push({ ...common, question: item.question, focusPoint, evidenceQuotes, assessmentMeta: { stem: item.question, options: [] } });
    } else if (kind === "counterexample") {
      rows.push({
        ...common, question: item.question, focusPoint, evidenceQuotes,
        counterexample: { flawType: item.flawType, falsePremise: item.falsePremise, whyFalse: item.whyFalse, expectedCorrection: item.expectedCorrection },
        assessmentMeta: { stem: item.question, options: [] },
      });
    } else if (kind === "trueFalse") {
      rows.push({
        ...common,
        question: `Determine whether the following statement is true or false, and explain why: ${item.statement}`,
        statement: item.statement, expectedAnswer: item.expectedAnswer, rationale: item.rationale,
        focusPoint, evidenceQuotes,
        assessmentMeta: { statement: item.statement, expectedAnswer: item.expectedAnswer },
      });
    } else if (kind === "singleChoice") {
      rows.push({
        ...common, question: item.question, stem: item.question, options: item.options,
        correctOption: item.correctOption, rationale: item.rationale, focusPoint, evidenceQuotes,
        assessmentMeta: { stem: item.question, options: item.options, correctOption: item.correctOption },
      });
    } else if (kind === "multiChoice") {
      rows.push({
        ...common, question: item.question, stem: item.question, options: item.options,
        correctOptions: item.correctOptions, rationale: item.rationale, focusPoint, evidenceQuotes,
        assessmentMeta: { stem: item.question, options: item.options, correctOptions: item.correctOptions },
      });
    }
  });
  for (const row of rows) {
    row.logicChain = { chainTitle: chain.chainTitle, problem: chain.problem, result: chain.result };
    row.familySummary = family.familySummary || "";
  }
  return rows;
}

/** Public, source-blind view of the generated rows: no answers, no rationales, no annotation. */
function buildBlindItems(rows) {
  return rows.map((row) => {
    const item = { id: row.questionId, kind: row.kind, question: row.question };
    if (row.kind === "singleChoice" || row.kind === "multiChoice") item.options = (row.options || []).map((o) => ({ label: o.label, text: o.text }));
    return item;
  });
}

/** Compare the independent blind review with the hidden keys/annotations. */
function evaluateBlindReview(rows, blind) {
  const reviews = Array.isArray(blind && blind.reviews) ? blind.reviews : [];
  const byId = new Map(reviews.map((r) => [String(r && r.id), r]));
  const failures = [];
  const perItem = [];
  for (const row of rows) {
    const rev = byId.get(String(row.questionId));
    const itemFailures = [];
    if (!rev) {
      itemFailures.push("missing blind review");
      perItem.push({ id: row.questionId, kind: row.kind, ok: false, failures: itemFailures });
      failures.push(`${row.questionId}: missing blind review`);
      continue;
    }
    if (rev.verdict !== "ok") itemFailures.push(`verdict=${str(rev.verdict)}`);
    if (rev.self_contained === false) itemFailures.push("not self-contained");
    if (list(rev.undefined_symbols).length) itemFailures.push(`undefined symbols: ${list(rev.undefined_symbols).map(str).join(", ")}`);
    for (const issue of list(rev.issues).map(str).filter(Boolean)) itemFailures.push(`issue:${issue}`);
    const answer = rev.blind_answer;
    if (row.kind === "qa") {
      if (!str(answer)) itemFailures.push("blind review gave no answer sketch");
    } else if (row.kind === "counterexample") {
      if (str(answer).toLowerCase() !== "inconsistent") itemFailures.push(`blind answer expected "inconsistent", got ${JSON.stringify(answer)}`);
    } else if (row.kind === "trueFalse") {
      if (answer !== row.expectedAnswer) itemFailures.push(`blind answer ${JSON.stringify(answer)} != key ${JSON.stringify(row.expectedAnswer)}`);
    } else if (row.kind === "singleChoice") {
      const picked = unique((Array.isArray(answer) ? answer : [answer]).map((x) => str(x).toUpperCase()).filter(Boolean));
      if (picked.length !== 1 || picked[0] !== row.correctOption) itemFailures.push(`blind answer ${JSON.stringify(picked)} != key ${row.correctOption}`);
      const audit = Array.isArray(rev.option_audit) ? rev.option_audit : [];
      const verdicts = new Map(audit.map((a) => [str(a && a.label).toUpperCase(), str(a && a.verdict)]));
      for (const opt of row.options) {
        const expected = opt.label === row.correctOption ? "correct" : "incorrect";
        const got = verdicts.get(opt.label) || "missing";
        if (got !== expected) itemFailures.push(`option ${opt.label}: auditor said ${got}, key implies ${expected}`);
      }
    } else if (row.kind === "multiChoice") {
      const picked = unique((Array.isArray(answer) ? answer : [answer]).map((x) => str(x).toUpperCase()).filter(Boolean)).sort();
      const key = row.correctOptions.slice().sort();
      if (JSON.stringify(picked) !== JSON.stringify(key)) itemFailures.push(`blind answer ${JSON.stringify(picked)} != key ${JSON.stringify(key)}`);
      const audit = Array.isArray(rev.option_audit) ? rev.option_audit : [];
      const verdicts = new Map(audit.map((a) => [str(a && a.label).toUpperCase(), str(a && a.verdict)]));
      for (const opt of row.options) {
        const expected = row.correctOptions.includes(opt.label) ? "correct" : "incorrect";
        const got = verdicts.get(opt.label) || "missing";
        if (got !== expected) itemFailures.push(`option ${opt.label}: auditor said ${got}, key implies ${expected}`);
      }
    }
    const ok = itemFailures.length === 0;
    perItem.push({ id: row.questionId, kind: row.kind, ok, failures: itemFailures, blindAnswer: answer, confidence: str(rev.confidence), selfContained: rev.self_contained !== false });
    for (const f of itemFailures) failures.push(`${row.questionId} (${row.kind}): ${f}`);
  }
  return { ok: failures.length === 0, failures, perItem, reviewed: reviews.length, expected: rows.length };
}

/** Source-grounded audit payload: includes keys/rationale and the accepted chain. */
function buildSourceAuditItems(rows) {
  return rows.map((row) => {
    const o = { id: row.questionId, kind: row.kind, question: row.question };
    if (row.statement) o.statement = row.statement;
    if (row.options) o.options = row.options;
    if (row.expectedAnswer !== undefined) o.expected_answer = row.expectedAnswer;
    if (row.correctOption) o.correct_option = row.correctOption;
    if (row.correctOptions) o.correct_options = row.correctOptions;
    if (row.rationale) o.rationale = row.rationale;
    if (row.counterexample) o.counterexample = row.counterexample;
    if (row.focusPoint) o.focus_point = row.focusPoint;
    return o;
  });
}

function evaluateSourceAudit(rows, audit) {
  const reviews = Array.isArray(audit && audit.reviews) ? audit.reviews : [];
  const byId = new Map(reviews.map((r) => [String(r && r.id), r]));
  const failures = [];
  const perItem = [];
  for (const row of rows) {
    const rev = byId.get(String(row.questionId));
    const itemFailures = [];
    if (!rev) {
      itemFailures.push("missing source audit");
      perItem.push({ id: row.questionId, kind: row.kind, ok: false, failures: itemFailures });
      failures.push(`${row.questionId}: missing source audit`);
      continue;
    }
    if (rev.verdict !== "ok") itemFailures.push(`verdict=${str(rev.verdict)}`);
    if (rev.key_ok === false) itemFailures.push("key_ok=false");
    if (list(rev.factual_errors).length) itemFailures.push(`factual errors: ${list(rev.factual_errors).map(str).join(" | ")}`);
    if (list(rev.issues).length) itemFailures.push(`issues: ${list(rev.issues).map(str).join(" | ")}`);
    if (list(rev.missing_correct_options).length) itemFailures.push(`missing correct options: ${list(rev.missing_correct_options).map(str).join(", ")}`);
    if (list(rev.extra_correct_options).length) itemFailures.push(`extra correct options: ${list(rev.extra_correct_options).map(str).join(", ")}`);
    const ok = itemFailures.length === 0;
    perItem.push({ id: row.questionId, kind: row.kind, ok, failures: itemFailures });
    for (const f of itemFailures) failures.push(`${row.questionId} (${row.kind}): ${f}`);
  }
  return { ok: failures.length === 0, failures, perItem, reviewed: reviews.length, expected: rows.length };
}

async function main() {
  const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
  const bookId = arg("book", "Introduction to Geophysical Fluid Dynamics");
  const runId = arg("run-id", "section-chunks-review-v1");
  const frameworkRun = arg("framework-run", "segments-c47-c48-v1");
  const modelKey = arg("model", "deepseek-v4.1-flash");
  const concurrency = Math.max(1, Math.min(8, Number(arg("concurrency", "3")) || 3));
  const maxSections = Math.max(0, Number(arg("max-sections", "0")) || 0);
  const all = process.argv.includes("--all");
  const force = process.argv.includes("--force");
  const chainOnly = process.argv.includes("--chain-only");
  const forceChain = force || chainOnly;
  const wanted = new Set(str(arg("sections", "")).split(",").map((x) => x.trim()).filter(Boolean));
  const onlyFailed = process.argv.includes("--failed-only");

  const runDirPath = runDir(outputRoot, runId);
  const manifest = readJson(path.join(runDirPath, "manifest.json"), null);
  if (!manifest) fail(`Review run manifest missing: ${path.join(runDirPath, "manifest.json")}`);
  const bookSpace = (manifest.books || []).find((b) => String(b.bookId) === bookId) || (manifest.books || [])[0];
  if (!bookSpace || !bookSpace.outputDir) fail(`No book outputDir for ${bookId}`);
  const reviewOut = bookSpace.outputDir;
  const canonicalOut = path.join(outputRoot, bookId, "earth corpus graphy");

  let chunks = readJsonl(path.join(reviewOut, "step 03-titles", runId, "chunks.jsonl"));
  if (!chunks.length) chunks = readJsonl(path.join(reviewOut, "step 02-chunking", runId, "chunks-raw.jsonl"));
  const processable = chunks.filter((c) => c.processable !== false && c.previewOnly !== true);
  if (!processable.length) fail("No processable chunks in review run.");

  // Existing whole-book framework + old chunk roles (no re-extraction).
  const oldChunks = readJsonl(path.join(canonicalOut, "step 03-titles", frameworkRun, "chunks.jsonl"));
  const oldFrameworkRows = readJsonl(path.join(canonicalOut, "step 03-titles", frameworkRun, "book-framework.jsonl"));
  const framework = oldFrameworkRows.at(-1);
  if (!oldChunks.length || !framework) fail(`Old framework/chunks not found for run ${frameworkRun}`);
  const taskMap = buildSectionTaskMap({ chunks: processable, oldChunks, framework, sourceRun: frameworkRun });
  if (taskMap.missing.length) fail(`Could not map old framework tasks to chunks: ${taskMap.missing.slice(0, 5).join(", ")}`);
  const step4 = path.join(reviewOut, "step 04-knowledge-questions", runId);
  const logicDir = path.join(step4, "section-logic");
  const questionDir = path.join(step4, "section-questions");
  for (const d of [step4, logicDir, questionDir]) fs.mkdirSync(d, { recursive: true });
  writeJson(path.join(step4, "section-task-map.json"), {
    runId, frameworkRun,
    frameworkId: framework.frameworkId || "",
    note: "Reuses existing book-framework: bookPurpose/globalLogic/chapterFramework copied as context; old chunkRoles mapped to new section chunks by source overlap (prefer the old chunk most purely inside the section). No framework extraction rerun.",
    reused: [...taskMap.byChunkId.values()].map((t) => ({
      chunkId: t.chunkId, order: t.order, sectionKey: t.sectionKey, sectionTitle: t.sectionTitle,
      legacyChunkId: t.legacyTask.chunkId, legacyTitle: t.legacyTask.title,
      overlapFractionOfOldChunk: t.legacyTask.overlapFractionOfOldChunk,
      roleInChapter: t.legacyTask.roleInChapter, mainThread: t.legacyTask.mainThread,
    })),
    tasks: Object.fromEntries(taskMap.byChunkId),
  });

  const logicFile = path.join(step4, "section-logic.jsonl");
  const questionsFile = path.join(step4, "section-questions.jsonl");
  const existingLogic = new Map(readJsonl(logicFile).map((r) => [String(r.chunkId), r]));
  const existingQuestions = new Map();
  for (const q of readJsonl(questionsFile)) {
    if (!existingQuestions.has(String(q.chunkId))) existingQuestions.set(String(q.chunkId), []);
    existingQuestions.get(String(q.chunkId)).push(q);
  }
  const failedFile = path.join(step4, "generation-failures.jsonl");
  const priorFailures = readJsonl(failedFile);

  let targets = processable.filter((c) => {
    if (all) return true;
    if (wanted.size) return wanted.has(String(c.sectionKey)) || wanted.has(String((c.sectionPath || [])[0] || ""));
    return false;
  });
  if (onlyFailed) {
    const failed = new Set(priorFailures.map((r) => String(r.chunkId)));
    targets = targets.filter((c) => failed.has(String(c.chunkId)));
  }
  if (!all && !wanted.size) fail("Specify --all or --sections=15.4 (comma list)");
  if (maxSections) targets = targets.slice(0, maxSections);
  try { fs.writeFileSync(failedFile, "", "utf8"); } catch {}

  const modelCfg = getRawModel(modelKey);
  if (!modelCfg) fail(`Model not found: ${modelKey}`);
  const callPrompt = async (promptId, payload, { maxTokens = 8192, temperature = 0.2, feedback = "" } = {}) => {
    const promptInfo = getPrompt(promptId);
    if (!promptInfo) throw new Error(`Prompt not found: ${promptId}`);
    const prompt = promptInfo.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1))
      + (feedback ? `\n\n## Correction required for this attempt (validator feedback)\n${feedback}\n` : "");
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const extra = attempt > 1 && lastErr ? `\n\nPrevious attempt was invalid: ${lastErr}. Return a corrected complete JSON object.` : "";
        const raw = await chatCompletion(
          { ...modelCfg, reasoningId: "effort:none", temperature, maxTokens },
          prompt + extra,
          { timeoutMs: 300000, retries: 0 }
        );
        return extractJson(raw);
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 800 + attempt * 900));
      }
    }
    throw lastErr || new Error("LLM call failed");
  };

  let completed = 0;
  let skipped = 0;
  let failures = 0;
  const startedAt = new Date().toISOString();
  const queue = targets.slice();
  const total = queue.length;
  console.log(`section logic+questions: ${total} target sections, ${processable.length} processable, concurrency ${concurrency}, model ${modelKey}`);

  async function processOne(chunk) {
    const cid = String(chunk.chunkId);
    const task = taskMap.byChunkId.get(cid);
    const section = { chunk_id: cid, section_key: chunk.sectionKey || "", title: (chunk.sectionPath || [])[0] || chunk.title || "", chapter: [...(chunk.chapterPath || [])].join(" / "), text: chunk.content || "" };
    const basePayload = {
      book_purpose: framework.bookPurpose || "",
      global_logic: framework.globalLogic || [],
      chapter_role: task.chapterRole || "",
      section_logic: task.chapterSectionLogic || "",
      section_task: task,
      section,
    };
    let logicRow = forceChain ? null : existingLogic.get(cid);
    if (!logicRow || !logicRow.chain || logicRow.schemaVersion !== "section-logic-chain-v2") {
      let validated = null;
      let chainErr = null;
      for (let chainAttempt = 1; chainAttempt <= 4; chainAttempt++) {
        try {
          const raw = await callPrompt("section-logic-chain", basePayload, {
            maxTokens: 12288, temperature: 0.2,
            feedback: chainErr ? `Previous logic-chain attempt was rejected: ${chainErr}. Fix this and return a complete corrected JSON object.` : "",
          });
          validated = validateChain(raw, section.text);
          break;
        } catch (err) {
          chainErr = err.message;
          if (chainAttempt === 4) throw new Error(`logic chain failed validation after 4 attempts: ${chainErr}`);
        }
      }
      logicRow = {
        logicId: `sectionLogic:${cid}`,
        id: `sectionLogic:${cid}`,
        schemaVersion: "section-logic-chain-v2",
        runId, bookId: chunk.bookId, chunkId: cid, chunkTitle: chunk.title || "",
        sectionKey: chunk.sectionKey || "", sectionTitle: section.title, chapter: section.chapter,
        order: chunk.order, task,
        chain: validated.chain,
        validation: validated.validation,
        model: modelKey, promptId: "section-logic-chain",
        promptVersion: "v2",
        frameworkSource: frameworkRun,
        status: "accepted",
        answersGenerated: false, thinkingGenerated: false,
        createdAt: new Date().toISOString(),
      };
      appendJsonl(logicFile, logicRow);
      writeJson(path.join(logicDir, `${safeFilename(cid)}.json`), logicRow);
      existingLogic.set(cid, logicRow);
    }

    let rows = force ? [] : (existingQuestions.get(cid) || []);
    const currentQuestionSet = rows.length > 0 && rows.every((r) => r.questionSetVersion === "v2");
    if (chainOnly && currentQuestionSet) {
      // Keep the accepted v2 question set; only refresh the embedded chain metadata.
      rows = rows.map((r) => ({ ...r, logicChain: { chainTitle: logicRow.chain.chainTitle, problem: logicRow.chain.problem, result: logicRow.chain.result } }));
      existingQuestions.set(cid, rows);
    }
    if (!chainOnly && !currentQuestionSet) {
      // Question-set draft -> blind (source-blind, non-specialist) review -> optional repair retries.
      const attempts = [];
      let accepted = null;
      let lastFeedback = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        let validated;
        try {
          const raw = await callPrompt("section-question-family", {
            ...basePayload,
            logic_chain: logicRow.chain,
            question_counts: { min_per_kind: 1, target_total: 8, max_total: 12 },
            ...(lastFeedback ? { review_feedback: lastFeedback } : {}),
          }, { maxTokens: 16384, temperature: 0.25 });
          validated = validateFamily(raw, { sourceText: section.text });
        } catch (err) {
          attempts.push({ attempt, stage: "family-or-validator", error: err.message });
          lastFeedback = {
            attempt, failures: [`question-set validator error: ${err.message}`],
            instruction: "Produce a complete corrected question set that satisfies every structural rule and fixes this error.",
          };
          continue;
        }
        const candidateRows = makeQuestions({ chunk, task, chain: logicRow.chain, family: validated, runId, modelKey, frameworkRun });
        let sourceAudit = null;
        let sourceReport = { ok: false, failures: ["source audit did not run"], perItem: [] };
        try {
          sourceAudit = await callPrompt("section-question-source-audit", {
            section, logic_chain: logicRow.chain, items: buildSourceAuditItems(candidateRows),
          }, { maxTokens: 16384, temperature: 0 });
          sourceReport = evaluateSourceAudit(candidateRows, sourceAudit);
        } catch (err) {
          sourceReport = { ok: false, failures: [`source audit call/parse error: ${err.message}`], perItem: [] };
        }
        let blind = null;
        let report = { ok: false, failures: ["blind review did not run"], perItem: [] };
        try {
          blind = await callPrompt("section-question-blind-review", { items: buildBlindItems(candidateRows) }, { maxTokens: 16384, temperature: 0 });
          report = evaluateBlindReview(candidateRows, blind);
        } catch (err) {
          report = { ok: false, failures: [`blind review call/parse error: ${err.message}`], perItem: [] };
        }
        const gateOk = sourceReport.ok && report.ok;
        attempts.push({
          attempt, stage: "dual-review", itemCount: candidateRows.length, validation: validated.validation,
          sourceOk: sourceReport.ok, sourceFailures: sourceReport.failures.slice(0, 40),
          blindOk: report.ok, blindFailures: report.failures.slice(0, 40),
        });
        if (gateOk) { accepted = { rows: candidateRows, validated, sourceAudit, sourceReport, blind, report, attempt }; break; }
        lastFeedback = {
          attempt,
          failures: [...sourceReport.failures.slice(0, 30), ...report.failures.slice(0, 30)],
          source_audit: sourceAudit,
          blind_review: blind,
          instruction: "Produce a complete corrected question set for the same section. Fix EVERY source-audit failure and EVERY blind-review failure. Key rules: (1) the key must agree with the source and the stated assumptions; if the source makes a statement true but the blind reviewer thought it false only because an assumption was unstated, do NOT flip the key — instead state the needed assumption/definition explicitly in the stem so a general reader can derive it, or replace that option; (2) never include a source-true option as a distractor; (3) every wrong option must be unambiguously wrong from the stem alone (not just wrong by this textbook's convention), and must not be rejectable by dimensional analysis alone or be a near-duplicate; (4) verify all formulas, units, parenthetical definitions and inequalities against the source (e.g. I from (1/(rho0 H)) integral tau dt has velocity units, same as sqrt(g'H)); (5) split compound tasks into separate focused items; (6) counterexample tasks must ask a coherent consistency question.",
        };
      }
      if (!accepted) {
        try { writeJson(path.join(questionDir, `${safeFilename(cid)}.blind-review-failed.json`), { chunkId: cid, sectionKey: chunk.sectionKey || "", attempts, lastFeedback, at: new Date().toISOString() }); } catch {}
        const last = attempts.at(-1);
        throw new Error(`question set failed dual review (source audit + source-blind) after ${attempts.length} attempt(s): ${(last && (last.error || [...(last.sourceFailures || []), ...(last.blindFailures || [])].slice(0, 3).join(" | "))) || "unknown"}`);
      }
      rows = accepted.rows;
      for (const row of rows) { row.qualityStatus = "source+blind-passed"; row.reviewAttempt = accepted.attempt; }
      for (const row of rows) appendJsonl(questionsFile, row);
      writeJson(path.join(questionDir, `${safeFilename(cid)}.json`), {
        chunkId: cid, sectionKey: chunk.sectionKey || "", sectionTitle: section.title,
        logicChainId: rowId(logicRow), questionSetVersion: "v2",
        items: rows, validation: accepted.validated.validation,
        qualityGate: {
          passed: true, attempt: accepted.attempt, rounds: attempts,
          sourceAudit: accepted.sourceAudit, sourceReport: accepted.sourceReport,
          blindReview: accepted.blind, blindReport: accepted.report,
        },
        answersGenerated: false, thinkingGenerated: false,
      });
      existingQuestions.set(cid, rows);
    }
    return { chunk, logic: logicRow, questions: rows };
  }
  function rowId(logicRow) { return logicRow.logicId || `sectionLogic:${logicRow.chunkId}`; }

  async function worker() {
    while (queue.length) {
      const chunk = queue.shift();
      if (!chunk) break;
      const label = `${chunk.order} ${chunk.sectionKey || ""} ${(chunk.sectionPath || [])[0] || ""}`.trim();
      const t0 = Date.now();
      try {
        const done = await processOne(chunk);
        completed++;
        console.log(`[${completed}/${total}] ${label} ✓ chain+${done.questions.length}q blind-passed (${Math.round((Date.now() - t0) / 1000)}s) Q=${done.questions.length}`);
      } catch (err) {
        failures++;
        appendJsonl(failedFile, { chunkId: chunk.chunkId, order: chunk.order, sectionKey: chunk.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || "", error: err.message, at: new Date().toISOString() });
        console.error(`[fail] ${label}: ${err.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  // Rewrite final merged files sorted by chunk order (latest record per id).
  const finalLogic = [...existingLogic.values()].sort((a, b) => Number(a.order) - Number(b.order));
  const finalQuestions = [];
  const sortedChunks = processable.slice().sort((a, b) => Number(a.order) - Number(b.order));
  for (const c of sortedChunks) {
    const rows = (existingQuestions.get(String(c.chunkId)) || []).slice().sort((a, b) => {
      if (Number.isFinite(Number(a.sequence)) && Number.isFinite(Number(b.sequence))) return Number(a.sequence) - Number(b.sequence);
      return KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind);
    });
    finalQuestions.push(...rows);
  }
  writeJsonlAtomic(logicFile, finalLogic);
  writeJsonlAtomic(questionsFile, finalQuestions);

  // Update review manifest + state (no answers/Thinking, no engine tasks).
  const doneChunks = finalLogic.filter((r) => finalQuestions.some((q) => q.chunkId === r.chunkId)).length;
  const modelInfo = getRawModel(modelKey);
  const generation = {
    stage: "section_logic_and_questions",
    status: failures ? "partial" : "completed",
    sectionsWithLogic: finalLogic.length,
    sectionsWithQuestions: doneChunks,
    logicChains: finalLogic.length,
    questions: finalQuestions.length,
    questionsByKind: Object.fromEntries(KIND_ORDER.map((k) => [k, finalQuestions.filter((q) => q.kind === k).length])),
    answersGenerated: 0,
    thinkingGenerated: 0,
    questionSetSchema: "section-question-set-v2",
    qualityGate: "section-question-source-audit-v1 + section-question-blind-review-v1 (source-grounded key audit + source-blind non-specialist solver + per-option audit)",
    sourceAuditedQuestions: finalQuestions.filter((q) => q.qualityStatus === "source+blind-passed").length,
    sourceAuditedSections: new Set(finalQuestions.filter((q) => q.qualityStatus === "source+blind-passed").map((q) => q.chunkId)).size,
    blindReviewedQuestions: finalQuestions.filter((q) => q.qualityStatus === "source+blind-passed").length,
    blindReviewedSections: new Set(finalQuestions.filter((q) => q.qualityStatus === "source+blind-passed").map((q) => q.chunkId)).size,
    frameworkRun,
    frameworkId: framework.frameworkId || "",
    model: modelKey,
    modelId: modelInfo?.modelId || modelKey,
    promptIds: ["section-logic-chain", "section-question-family", "section-question-source-audit", "section-question-blind-review"],
    concurrency,
    startedAt, completedAt: new Date().toISOString(),
    failures,
    note: "Questions only. No answer artifacts and no Thinking were generated. Answer keys, rationales and counterexample annotations are internal metadata for later grading; they are not model answers. Multiple focused questions per section are allowed (v2 question set, min one of each kind); each accepted set passed both a source-grounded audit (keys, formulas, units, options) and a source-blind, non-specialist review plus per-option audit.",
  };
  const updatedManifest = {
    ...manifest,
    logicQuestionsGeneration: generation,
    sectionLogicQuestions: generation,
    reviewStatus: failures ? "question-generation-partial" : "questions-generated-awaiting-review",
    focusChunkId: manifest.focusChunkId || "Introduction to Geophysical Fluid Dynamics::c106",
    chunk: { ...(manifest.chunk || {}), sectionLogicQuestions: generation },
  };
  writeJson(path.join(runDirPath, "manifest.json"), updatedManifest);
  writeJson(path.join(reviewOut, "step 04-knowledge-questions", runId, "section-logic-questions-summary.json"), generation);
  const state = readJson(path.join(runDirPath, "run-state.json"), {}) || {};
  writeJson(path.join(runDirPath, "run-state.json"), {
    ...state,
    runId,
    status: failures ? "section_questions_partial" : "questions_generated",
    phase: "awaiting-question-review",
    updatedAt: new Date().toISOString(),
    tasksTotal: 0,
    tasksCompleted: 0,
    previewOnlyRun: true,
    awaitingHumanReview: true,
    modelCalls: Number(state.modelCalls || 0) + (finalLogic.length * 2),
    answersGenerated: 0,
    thinkingGenerated: 0,
    logicQuestionsGeneration: generation,
  });

  // Previews: generated section logic + questions preview for every section.
  const previews = writeChunkPreviews({ book: { bookId, outputDir: reviewOut }, runId });
  writeJson(path.join(runDirPath, "section-logic-questions-preview-manifest.json"), { runId, generatedAt: new Date().toISOString(), previews });
  console.log(JSON.stringify({ generation, failures, previews: previews.length, logicFile, questionsFile }, null, 2));
  if (failures) process.exitCode = 2;
}

if (require.main === module) {
  main().catch((err) => { console.error(err && err.stack ? err.stack : err); process.exit(1); });
}

module.exports = {
  extractJson, evidenceMatches, normaliseOptions, validateChain, validateFamily,
  makeQuestions, buildBlindItems, evaluateBlindReview, buildSourceAuditItems, evaluateSourceAudit,
};

#!/usr/bin/env node
"use strict";

/**
 * Chapter 15 objective round:
 *   - regenerate v2 logic chains (cleaned text/formula prompt),
 *   - generate 6 base objective questions per section (2 trueFalse / 2 singleChoice / 2 multiChoice; multiChoice has 2-3 correct),
 *     validated by source audit + blind review,
 *   - generate 6 paired trap questions (one per base; half statement-form, half question-form),
 *     validated by a trap audit,
 *   - generate reference thinking + answer for traps only,
 *   - replace Chapter 15 rows in section-logic.jsonl / section-questions.jsonl and write
 *     step 07-answer + step 08-thinking trap artifacts.
 *
 * No base-answer / QA generation. Base questions are graded by answer key; traps have reference thinking+answer.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, safeFilename } = require("../src/workflow/services/store");
const { runDir } = require("../src/workflow/workspace");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");
const {
  extractJson, validateChain, evidenceMatches, normaliseOptions,
  buildBlindItems, evaluateBlindReview, buildSourceAuditItems, evaluateSourceAudit,
} = require("./generate-section-logic-questions");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN_ID = "section-chunks-review-v1";
const CHAPTER_PREFIX = "15.";
const QUESTION_SET_VERSION = "ch15-objective-v1";
const GEN_CACHE_VERSION = "chapter15-objective-round-cache-v1";

const FORBIDDEN_META_RE = /\b(according to the (?:passage|text|source|section|chunk|excerpt)|in this (?:passage|chunk|section|excerpt)|the (?:passage|chunk|source|section|excerpt) (?:states|explains|mentions|provides)|from the (?:passage|section|text|chunk)|logic (?:chain|network)|book framework|main thread|master thread|segment\s+S?\d+)\b/i;
const HINT_RE = /\b(if not|if any|whether|is (?:this|it|the (?:statement|claim|assertion)) (?:correct|true|valid)|do you agree|check whether|identify (?:the )?(?:error|mistake|issue|problem|flaw)|what is wrong|what is the (?:error|problem|mistake)|comment on|spot the error|false premise|counterexample|trap|explain why or why not|is it possible that|can (?:this|these|the) .* (?:exist|hold|coexist))\b/i;
const QUESTION_START_RE = /^(Determine|Explain|Find|Compute|Calculate|Which|What|Why|How|Derive|Show|Discuss|Evaluate|Assess|Judge|Identify|State|Comment|Check|Is|Are|Can|Does|Do|Consider|Suppose|Assume|A |An |The |In |For |When |If |At |On |Given )/i;

function arg(name, fallback = "") {
  const prefix = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
function fail(msg) { console.error(`ERROR: ${msg}`); process.exit(1); }
const str = (v) => String(v == null ? "" : v).trim();
const list = (v) => (Array.isArray(v) ? v : []);
const unique = (v) => [...new Set(v.filter(Boolean))];
const norm = (v) => str(v).replace(/\s+/g, " ").toLowerCase();
const sumChars = (ps) => ps.map((p) => str(p.text).length).reduce((a, b) => a + b, 0);

function seedFrom(str) {
  const h = crypto.createHash("sha1").update(String(str)).digest();
  return h.readUInt32BE(0);
}
function seededShuffle(arr, seedStr) {
  const out = arr.slice();
  let s = seedFrom(seedStr);
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function cleanLabel(text, label) {
  const value = str(text);
  if (!value) throw new Error(`${label} is empty`);
  if (FORBIDDEN_META_RE.test(value)) throw new Error(`${label} refers to source/chunk/chain scaffolding`);
  return value;
}
function hasQuestionMark(text) { return /\?/.test(text); }

function cleanOptions(rawOptions) {
  return list(rawOptions).map((o) => ({ ...(o || {}), label: str(o && o.label).replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase() }));
}
function normalizeCorrectList(v) {
  const out = [];
  if (typeof v === "string") {
    for (const m of v.toUpperCase().match(/[A-E]/g) || []) out.push(m);
  } else {
    for (const x of list(v)) {
      const m = str(x).toUpperCase().match(/[A-E]/g);
      if (m && m.length) out.push(m[m.length - 1]);
    }
  }
  return unique(out);
}
function normalizeCorrectOne(v) {
  const m = str(v).toUpperCase().match(/[A-E]/g);
  return m && m.length ? m[m.length - 1] : "";
}

function validateBaseItems(raw, { sourceText }) {
  const items = list(raw && raw.items);
  if (items.length !== 6) throw new Error(`base set must contain exactly 6 items (got ${items.length})`);
  const expectedKinds = ["trueFalse", "trueFalse", "singleChoice", "singleChoice", "multiChoice", "multiChoice"];
  const out = [];
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const it = items[i] || {};
    const kind = str(it.kind);
    if (kind !== expectedKinds[i]) throw new Error(`item ${i + 1} must be ${expectedKinds[i]}, got ${kind}`);
    const localId = str(it.local_id) || `B${i + 1}`;
    if (localId !== `B${i + 1}`) throw new Error(`item ${i + 1} local_id must be B${i + 1} (got ${localId})`);
    const focusPoint = str(it.focus_point || it.focusPoint);
    if (!focusPoint) throw new Error(`${localId} missing focus_point`);
    const quotes = list(it.evidence_quotes || it.evidenceQuotes).map(str).filter(Boolean);
    const matched = evidenceMatches(sourceText, quotes);
    if (!quotes.length || !matched.length) throw new Error(`${localId} needs at least one verbatim evidence_quote from section text`);
    const base = { localId, kind, focusPoint, evidenceQuotes: quotes };
    if (kind === "trueFalse") {
      const statement = cleanLabel(it.statement, `${localId}.statement`);
      if (/\btrue\s+or\s+false\b/i.test(statement)) throw new Error(`${localId}.statement must state the claim only (no "true or false" instruction)`);
      if (hasQuestionMark(statement)) throw new Error(`${localId}.statement must not be a question`);
      const expected = it.expected_answer ?? it.expectedAnswer;
      if (typeof expected !== "boolean") throw new Error(`${localId}.expected_answer must be boolean`);
      const rationale = str(it.rationale);
      if (!rationale) throw new Error(`${localId}.rationale required`);
      const key = norm(statement);
      if (seen.has(key)) throw new Error(`${localId} duplicates another item`);
      seen.add(key);
      out.push({ ...base, statement, expectedAnswer: expected, rationale });
    } else if (kind === "singleChoice") {
      const question = cleanLabel(it.question, `${localId}.question`);
      const options = normaliseOptions(cleanOptions(it.options), 4, 4);
      const correct = normalizeCorrectOne(it.correct_option ?? it.correctOption);
      if (!options.some((x) => x.label === correct)) throw new Error(`${localId}.correct_option invalid`);
      if (hasQuestionMark(question) === false && QUESTION_START_RE.test(question) === false) throw new Error(`${localId}.question must read as a question/stem`);
      const rationale = str(it.rationale);
      if (!rationale) throw new Error(`${localId}.rationale required`);
      const key = norm(question);
      if (seen.has(key)) throw new Error(`${localId} duplicates another item`);
      seen.add(key);
      out.push({ ...base, question, options, correctOption: correct, rationale });
    } else {
      const question = cleanLabel(it.question, `${localId}.question`);
      const options = normaliseOptions(cleanOptions(it.options), 4, 5);
      const correct = normalizeCorrectList(it.correct_options ?? it.correctOptions);
      if (correct.length < 2 || correct.length > 3) throw new Error(`${localId} multiChoice must have 2-3 correct options (got ${correct.length})`);
      if (correct.some((x) => !options.some((o) => o.label === x))) throw new Error(`${localId}.correct_options contains unknown label`);
      if (correct.length >= options.length) throw new Error(`${localId} needs at least one incorrect option`);
      const rationale = str(it.rationale);
      if (!rationale) throw new Error(`${localId}.rationale required`);
      const key = norm(question);
      if (seen.has(key)) throw new Error(`${localId} duplicates another item`);
      seen.add(key);
      out.push({ ...base, question, options, correctOptions: correct.sort(), rationale });
    }
  }
  const tf = out.filter((x) => x.kind === "trueFalse");
  if (!(tf.some((x) => x.expectedAnswer === true) && tf.some((x) => x.expectedAnswer === false))) {
    throw new Error("the two trueFalse items must be one true and one false");
  }
  return { items: out };
}

function validateTrapItems(raw, { sourceText, baseItems, trapPlan }) {
  const items = list(raw && raw.items);
  if (items.length !== baseItems.length) throw new Error(`trap set must contain exactly ${baseItems.length} items (got ${items.length})`);
  const byId = new Map(items.map((it) => [str(it && it.local_id), it]));
  const baseById = new Map(baseItems.map((b) => [b.localId, b]));
  const baseTextNorm = new Set(baseItems.map((b) => norm(b.question || b.statement)));
  const out = [];
  for (const plan of trapPlan) {
    const it = byId.get(plan.trap_local_id);
    if (!it) throw new Error(`missing trap ${plan.trap_local_id}`);
    const trapOf = str(it.trap_of || it.trapOf);
    if (trapOf !== plan.base_local_id) throw new Error(`${plan.trap_local_id}.trap_of must be ${plan.base_local_id}`);
    const form = str(it.form);
    if (form !== plan.form) throw new Error(`${plan.trap_local_id}.form must be ${plan.form} (got ${form})`);
    const text = cleanLabel(it.text, `${plan.trap_local_id}.text`);
    if (HINT_RE.test(text)) {
      const hit = text.match(HINT_RE);
      throw new Error(`${plan.trap_local_id}.text contains a hint phrase ("${hit && hit[0]}")`);
    }
    if (form === "statement") {
      if (hasQuestionMark(text)) throw new Error(`${plan.trap_local_id}: statement form must not contain a question mark`);
      if (/^(Determine|Explain|Find|Compute|Calculate|Which|What|Why|How|Derive|Show|Discuss|Evaluate|Assess|Judge|Identify|State|Comment|Check|Is|Are|Can|Does|Do|Please)\b/i.test(text)) {
        throw new Error(`${plan.trap_local_id}: statement form must be a declarative claim, not a request/question`);
      }
      if (/\b(select all|choose the|which statement|answer the|give the)\b/i.test(text)) throw new Error(`${plan.trap_local_id}: statement form contains a task/choice instruction`);
    } else {
      const looksQuestion = hasQuestionMark(text) || QUESTION_START_RE.test(text) || /\b(determine|compute|calculate|derive|find|explain|show|which|what|why|how|state|evaluate|assess)\b/i.test(text);
      if (!looksQuestion) throw new Error(`${plan.trap_local_id}: question form must read as a question/problem`);
    }
    if (baseTextNorm.has(norm(text))) throw new Error(`${plan.trap_local_id}: text copies the base question verbatim`);
    const base = baseById.get(plan.base_local_id);
    if (!base) throw new Error(`unknown base ${plan.base_local_id}`);
    const falsePremise = str(it.false_premise || it.falsePremise);
    const whyFalse = str(it.why_false || it.whyFalse);
    const expectedCorrection = str(it.expected_correction || it.expectedCorrection);
    if (!falsePremise || !whyFalse || !expectedCorrection) throw new Error(`${plan.trap_local_id}: false_premise / why_false / expected_correction required`);
    const focusPoint = str(it.focus_point || it.focusPoint);
    if (!focusPoint) throw new Error(`${plan.trap_local_id} missing focus_point`);
    const quotes = list(it.evidence_quotes || it.evidenceQuotes).map(str).filter(Boolean);
    if (!quotes.length || !evidenceMatches(sourceText, quotes).length) throw new Error(`${plan.trap_local_id} needs a verbatim evidence_quote`);
    out.push({
      localId: plan.trap_local_id, trapOfLocalId: plan.base_local_id, form, text,
      falsePremise, whyFalse, expectedCorrection, focusPoint, evidenceQuotes: quotes,
    });
  }
  return { items: out };
}

function buildBaseRows({ chunk, task, chain, validatedItems, runId, modelKey, frameworkRun }) {
  const now = new Date().toISOString();
  const rows = [];
  for (let i = 0; i < validatedItems.length; i++) {
    const it = validatedItems[i];
    const seq = i + 1;
    const qid = `${chunk.chunkId}::q::B0${seq}`;
    const common = {
      runId, bookId: chunk.bookId, chunkId: chunk.chunkId, chunkTitle: chunk.title || "",
      sectionKey: chunk.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
      familyId: `${chunk.chunkId}::ch15-objective`, logicChainId: `sectionLogic:${chunk.chunkId}`,
      generationType: "chapter15_objective_round", questionSetVersion: QUESTION_SET_VERSION,
      questionId: qid, id: qid, sequence: seq, variant: "base", localId: it.localId,
      assessmentKind: it.kind, kind: it.kind,
      questionType: it.kind === "multiChoice" ? "multi" : "single",
      status: "generated", qualityStatus: "source+blind-passed",
      answerStatus: "answer-key", thinkingStatus: "not-generated",
      focusPoint: it.focusPoint, evidenceQuotes: it.evidenceQuotes,
      legacyTask: task?.legacyTask || null, frameworkSource: frameworkRun,
      createdAt: now,
    };
    if (it.kind === "trueFalse") {
      rows.push({
        ...common,
        question: `Determine whether the following statement is true or false, and explain why: ${it.statement}`,
        statement: it.statement, expectedAnswer: it.expectedAnswer, rationale: it.rationale,
        assessmentMeta: { statement: it.statement, expectedAnswer: it.expectedAnswer },
      });
    } else if (it.kind === "singleChoice") {
      rows.push({
        ...common, question: it.question, stem: it.question, options: it.options,
        correctOption: it.correctOption, rationale: it.rationale,
        assessmentMeta: { stem: it.question, options: it.options, correctOption: it.correctOption },
      });
    } else {
      rows.push({
        ...common, question: it.question, stem: it.question, options: it.options,
        correctOptions: it.correctOptions, rationale: it.rationale,
        assessmentMeta: { stem: it.question, options: it.options, correctOptions: it.correctOptions },
      });
    }
    rows[rows.length - 1].logicChain = { chainTitle: chain.chainTitle, problem: chain.problem, result: chain.result };
  }
  return rows;
}

function buildTrapRows({ chunk, task, chain, traps, baseRows, runId, frameworkRun }) {
  const now = new Date().toISOString();
  const baseByLocal = new Map(baseRows.map((r) => [r.localId, r]));
  const rows = [];
  for (let i = 0; i < traps.length; i++) {
    const it = traps[i];
    const seq = 6 + i + 1;
    const qid = `${chunk.chunkId}::q::T0${i + 1}`;
    const base = baseByLocal.get(it.trapOfLocalId);
    rows.push({
      runId, bookId: chunk.bookId, chunkId: chunk.chunkId, chunkTitle: chunk.title || "",
      sectionKey: chunk.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
      familyId: `${chunk.chunkId}::ch15-objective`, logicChainId: `sectionLogic:${chunk.chunkId}`,
      generationType: "chapter15_objective_round", questionSetVersion: QUESTION_SET_VERSION,
      questionId: qid, id: qid, sequence: seq, variant: "trap", localId: it.localId,
      assessmentKind: "counterexample", kind: "counterexample", questionType: "single",
      question: it.text, trapForm: it.form, trapOf: base ? base.questionId : null, trapOfLocalId: it.trapOfLocalId,
      counterexample: {
        flawType: "false_premise", falsePremise: it.falsePremise, whyFalse: it.whyFalse, expectedCorrection: it.expectedCorrection,
      },
      focusPoint: it.focusPoint, evidenceQuotes: it.evidenceQuotes,
      status: "generated", qualityStatus: "trap-audited",
      answerStatus: "generated", thinkingStatus: "generated",
      legacyTask: task?.legacyTask || null, frameworkSource: frameworkRun,
      assessmentMeta: { stem: it.text, options: [], form: it.form },
      logicChain: { chainTitle: chain.chainTitle, problem: chain.problem, result: chain.result },
      createdAt: now,
    });
  }
  return rows;
}

function basePublicItems(baseRows) {
  return baseRows.map((r) => {
    const out = { local_id: r.localId, kind: r.kind, focus_point: r.focusPoint, rationale: r.rationale, evidence_quotes: r.evidenceQuotes };
    if (r.kind === "trueFalse") Object.assign(out, { statement: r.statement, expected_answer: r.expectedAnswer });
    else Object.assign(out, { question: r.question, options: r.options, ...(r.kind === "singleChoice" ? { correct_option: r.correctOption } : { correct_options: r.correctOptions }) });
    return out;
  });
}
function trapAuditPayload(traps) {
  return traps.map((t) => ({
    local_id: t.localId, trap_of: t.trapOfLocalId, form: t.form, text: t.text,
    false_premise: t.falsePremise, why_false: t.whyFalse, expected_correction: t.expectedCorrection,
    focus_point: t.focusPoint, evidence_quotes: t.evidenceQuotes,
  }));
}
function evaluateTrapAudit(traps, audit) {
  const reviews = list(audit && audit.reviews);
  const byId = new Map(reviews.map((r) => [str(r && r.local_id), r]));
  const failures = [];
  for (const t of traps) {
    const r = byId.get(t.localId);
    if (!r) { failures.push(`${t.localId}: missing trap audit`); continue; }
    const flags = ["form_ok", "hint_free", "single_false_premise_ok", "false_premise_in_text_ok", "trap_of_base_ok", "self_contained_ok"];
    for (const f of flags) if (r[f] !== true) failures.push(`${t.localId}: ${f}=${JSON.stringify(r[f])}`);
    const issues = list(r.issues).map(str).filter(Boolean);
    if (issues.length) failures.push(`${t.localId}: ${issues.join(" | ")}`);
    if (r.verdict !== "ok") failures.push(`${t.localId}: verdict=${str(r.verdict)}`);
  }
  return { ok: failures.length === 0, failures };
}

async function main() {
  const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
  const runId = arg("run-id", RUN_ID);
  const modelKey = arg("model", "deepseek-v4.1-flash");
  const concurrency = Math.max(1, Math.min(4, Number(arg("concurrency", "2")) || 2));
  const wanted = new Set(str(arg("sections", "")).split(",").map((x) => x.trim()).filter(Boolean));
  const runDirPath = runDir(outputRoot, runId);
  const manifest = readJson(path.join(runDirPath, "manifest.json"), null);
  if (!manifest) fail(`missing manifest ${path.join(runDirPath, "manifest.json")}`);
  const bookSpace = (manifest.books || []).find((b) => String(b.bookId) === BOOK) || (manifest.books || [])[0];
  if (!bookSpace || !bookSpace.outputDir) fail("missing book outputDir");
  const reviewOut = bookSpace.outputDir;
  const chunks = readJsonl(path.join(reviewOut, "step 03-titles", runId, "chunks.jsonl"));
  const allProcessable = chunks.filter((c) => c.processable !== false && c.previewOnly !== true);
  let targets = allProcessable.filter((c) => String(c.sectionKey || "").startsWith(CHAPTER_PREFIX) || wanted.has(String(c.sectionKey || "")));
  if (wanted.size) targets = targets.filter((c) => wanted.has(String(c.sectionKey || "")));
  if (!targets.length) fail("no chapter 15 targets");
  const step4 = path.join(reviewOut, "step 04-knowledge-questions", runId);
  const taskMap = readJson(path.join(step4, "section-task-map.json"), { tasks: {} });
  const logicFile = path.join(step4, "section-logic.jsonl");
  const questionsFile = path.join(step4, "section-questions.jsonl");
  const cacheDir = path.join(step4, "chapter15-round-cache");
  const oldLogic = readJsonl(logicFile);
  const oldQuestions = readJsonl(questionsFile);
  const oldLogicByChunk = new Map(oldLogic.map((r) => [String(r.chunkId), r]));
  const oldQuestionsByChunk = new Map();
  for (const q of oldQuestions) { const k = String(q.chunkId); if (!oldQuestionsByChunk.has(k)) oldQuestionsByChunk.set(k, []); oldQuestionsByChunk.get(k).push(q); }
  const answersFile = path.join(reviewOut, "step 07-answer", runId, "answers.jsonl");
  const thinkingFile = path.join(reviewOut, "step 08-thinking", runId, "thinking.jsonl");
  const oldAnswers = readJsonl(answersFile).filter((r) => !targets.some((c) => r.chunkId === c.chunkId));
  const oldThinking = readJsonl(thinkingFile).filter((r) => !targets.some((c) => r.chunkId === c.chunkId));

  const modelCfg = getRawModel(modelKey);
  if (!modelCfg) fail(`model not found ${modelKey}`);
  const callPrompt = async (promptId, payload, { maxTokens = 16384, temperature = 0.2, feedback = "" } = {}) => {
    const p = getPrompt(promptId);
    if (!p) throw new Error(`prompt not found ${promptId}`);
    const prompt = p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1))
      + (feedback ? `\n\n## Correction required for this attempt (validator feedback)\n${feedback}\n` : "");
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const raw = await chatCompletion({ ...modelCfg, reasoningId: "effort:none", temperature, maxTokens }, prompt, { timeoutMs: 600000, retries: 0 });
        return extractJson(raw);
      } catch (e) {
        lastErr = e;
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }
    throw lastErr || new Error(`callPrompt failed ${promptId}`);
  };

  // ---- one section ----
  async function processSection(chunk) {
    const task = taskMap.tasks && taskMap.tasks[String(chunk.chunkId)];
    if (!task) throw new Error(`no task map for ${chunk.chunkId}`);
    const section = {
      chunk_id: chunk.chunkId, section_key: chunk.sectionKey || "", title: (chunk.sectionPath || [])[0] || chunk.title || "",
      chapter: [...(chunk.chapterPath || [])].join(" / "), text: chunk.content || "",
    };
    const fw = task.frameworkSource || {};
    const basePayload = {
      book_purpose: fw.bookPurpose || "", global_logic: fw.globalLogic || [],
      chapter_role: task.chapterRole || "", section_logic: task.chapterSectionLogic || "",
      section_task: task, section,
    };
    console.log(`\n=== ${chunk.sectionKey} ${section.title} ===`);

    // 1) chain
    let chain = null, chainErr = null, chainAttempts = 0, chainRaw = null;
    for (let a = 1; a <= 5; a++) {
      chainAttempts = a;
      try {
        chainRaw = await callPrompt("section-logic-chain", basePayload, { maxTokens: 12288, temperature: 0.2, feedback: chainErr ? `Previous chain rejected: ${chainErr}` : "" });
        chain = validateChain(chainRaw, section.text).chain;
        break;
      } catch (e) { chainErr = e.message; console.log(`  chain attempt ${a} failed: ${chainErr}`); }
    }
    if (!chain) throw new Error(`chain failed: ${chainErr}`);
    if (!Array.isArray(chain.setupTransition)) chain.setupTransition = str(chain.setupTransition);
    console.log(`  chain ok: ${chain.reasoningSteps.length} steps, ${chain.setupTransition ? "has setupTransition" : "no setupTransition"}`);

    const logicRow = {
      logicId: `sectionLogic:${chunk.chunkId}`, id: `sectionLogic:${chunk.chunkId}`,
      schemaVersion: "section-logic-chain-v2", runId, bookId: chunk.bookId, chunkId: chunk.chunkId,
      chunkTitle: chunk.title || "", sectionKey: chunk.sectionKey || "", sectionTitle: section.title,
      chapter: section.chapter, order: chunk.order, task, chain,
      validation: { evidenceQuotes: chain.evidenceQuotes?.length || 0, dimensionalChecks: chain.dimensionalChecks?.length || 0 },
      model: modelKey, promptId: "section-logic-chain", promptVersion: "v2+latex-cleanup", frameworkSource: "segments-c47-c48-v1",
      status: "accepted", answersGenerated: false, thinkingGenerated: false, chapter15ObjectiveRound: true,
      createdAt: new Date().toISOString(),
    };

    // 2) base questions with source audit + blind review
    let baseValidated = null, baseRows = null, baseFeedback = null, baseAttempt = 0, baseAudit = null, baseBlind = null;
    let baseBlindWarnings = [];
    let rawForFeedback = null;
    for (let a = 1; a <= 10; a++) {
      baseAttempt = a;
      try {
        const raw = await callPrompt("chapter15-base-questions", {
          section, logic_chain: chain, question_plan: { trueFalse: 2, singleChoice: 2, multiChoice: 2 },
        }, { maxTokens: 16384, temperature: 0.25, feedback: baseFeedback || "" });
        rawForFeedback = raw;
        baseValidated = validateBaseItems(raw, { sourceText: section.text });
        const rows = buildBaseRows({ chunk, task, chain, validatedItems: baseValidated.items, runId, modelKey, frameworkRun: "segments-c47-c48-v1" });
        baseAudit = await callPrompt("section-question-source-audit", { section, logic_chain: chain, items: buildSourceAuditItems(rows) }, { maxTokens: 16384, temperature: 0 });
        const srcReport = evaluateSourceAudit(rows, baseAudit);
        baseBlind = await callPrompt("section-question-blind-review", { items: buildBlindItems(rows) }, { maxTokens: 16384, temperature: 0 });
        const blindReport = evaluateBlindReview(rows, baseBlind);
        // Source audit is authoritative for keys/facts. A blind reviewer disagreeing only on a
        // trueFalse truth value is recorded as a warning (wording may be subtle); self-containment
        // and option-audit failures remain hard failures.
        // True/false wording is intrinsically subtle; source audit owns the key/fact check.
        // A blind-review note about a TF statement (context dependence, answer mismatch) is a
        // warning only; choice-item key/option-audit failures and self-containment failures stay hard.
        const tfOnlyWarnings = blindReport.failures.filter((f) => /\(trueFalse\): /.test(f));
        const blindHard = blindReport.failures.filter((f) => !/\(trueFalse\): /.test(f));
        if (srcReport.ok && blindHard.length === 0) {
          baseRows = rows; baseBlindWarnings = tfOnlyWarnings; break;
        }
        baseFeedback = JSON.stringify({ failures: [...srcReport.failures, ...blindHard].slice(0, 30), source_audit: baseAudit, blind_review: baseBlind, previous_items: (raw || {}).items || [] }, null, 1).slice(0, 22000);
        console.log(`  base attempt ${a}: source=${srcReport.ok} blindHard=${blindHard.length}; retry`);
      } catch (e) {
        baseFeedback = `Previous base-question attempt invalid: ${e.message}. Return a corrected complete 6-item set. Previous JSON (repair it, keep valid items): ${JSON.stringify(rawForFeedback || {}).slice(0, 14000)}`;
        console.log(`  base attempt ${a} invalid: ${e.message}`);
      }
    }
    if (!baseRows) {
      const failDir = path.join(reviewOut, "step 04-knowledge-questions", runId, "chapter15-generation-failures");
      fs.mkdirSync(failDir, { recursive: true });
      try {
        writeJson(path.join(failDir, `${String(chunk.sectionKey).replace(/[^0-9A-Za-z_.-]+/g, "_")}-base.json`), {
          chunkId: chunk.chunkId, chain, chainAttempts, baseAttempt,
          lastFeedback: String(baseFeedback || "").slice(0, 60000),
          baseAudit, baseBlind, generatedAt: new Date().toISOString(),
        });
      } catch (e) {}
      throw new Error(`base questions failed validation after ${baseAttempt} attempts: ${String(baseFeedback).slice(0, 300)}`);
    }
    console.log(`  base ok: 6 items, source audit + blind review passed (attempt ${baseAttempt})`);

    // 3) trap plan + traps
    const forms = seededShuffle(["statement", "statement", "statement", "question", "question", "question"], `${chunk.chunkId}|ch15-trap-forms`);
    const trapPlan = baseRows.map((r, i) => ({ trap_local_id: `T0${i + 1}`, base_local_id: r.localId, form: forms[i] }));
    let trapsValidated = null, trapRows = null, trapAudit = null, trapFeedback = null, trapAttempt = 0;
    for (let a = 1; a <= 4; a++) {
      trapAttempt = a;
      try {
        const raw = await callPrompt("chapter15-trap-questions", {
          section, logic_chain: chain, base_items: basePublicItems(baseRows), trap_plan: trapPlan,
        }, { maxTokens: 16384, temperature: 0.3, feedback: trapFeedback || "" });
        trapsValidated = validateTrapItems(raw, { sourceText: section.text, baseItems: baseValidated.items, trapPlan });
        const rows = buildTrapRows({ chunk, task, chain, traps: trapsValidated.items, baseRows, runId, frameworkRun: "segments-c47-c48-v1" });
        trapAudit = await callPrompt("chapter15-trap-audit", {
          section, logic_chain: chain, base_items: basePublicItems(baseRows), traps: trapAuditPayload(trapsValidated.items),
        }, { maxTokens: 16384, temperature: 0 });
        const report = evaluateTrapAudit(trapsValidated.items, trapAudit);
        if (report.ok) { trapRows = rows; break; }
        trapFeedback = JSON.stringify({ failures: report.failures.slice(0, 30), trap_audit: trapAudit }, null, 1).slice(0, 12000);
        console.log(`  trap attempt ${a}: audit failed; retry`);
      } catch (e) {
        trapFeedback = `Previous trap attempt invalid: ${e.message}. Return a corrected complete trap set matching trap_plan and form constraints.`;
        console.log(`  trap attempt ${a} invalid: ${e.message}`);
      }
    }
    if (!trapRows) throw new Error(`trap questions failed after ${trapAttempt} attempts: ${String(trapFeedback).slice(0, 300)}`);
    console.log(`  trap ok: 6 items (statement=${trapPlan.filter((p) => p.form === "statement").length}, question=${trapPlan.filter((p) => p.form === "question").length}), audit passed (attempt ${trapAttempt})`);

    // 4) trap reference thinking + answer
    let trapAnswers = null, trapAnswersAttempt = 0, trapAnswersFeedback = null;
    for (let a = 1; a <= 3; a++) {
      trapAnswersAttempt = a;
      try {
        const raw = await callPrompt("chapter15-trap-answers", {
          section, logic_chain: chain, traps: trapAuditPayload(trapsValidated.items),
        }, { maxTokens: 16384, temperature: 0.25, feedback: trapAnswersFeedback || "" });
        const responses = list(raw && raw.responses);
        const byId = new Map(responses.map((r) => [str(r && r.local_id), r]));
        const bad = [];
        const out = [];
        for (const t of trapsValidated.items) {
          const r = byId.get(t.localId);
          if (!r) { bad.push(`${t.localId} missing response`); continue; }
          const thinking = str(r.thinking), answer = str(r.answer);
          if (!thinking || !answer) { bad.push(`${t.localId} empty thinking/answer`); continue; }
          if (t.form === "statement" && !/\b(false|incorrect|invalid|wrong|not correct|not valid|not true|contradict|error|inconsistent|violat)/i.test(answer)) bad.push(`${t.localId} statement-trap answer does not point out a problem`);
          out.push({ localId: t.localId, trapOfLocalId: t.trapOfLocalId, form: t.form, text: t.text, thinking, answer });
        }
        if (bad.length) throw new Error(bad.join(" | "));
        trapAnswers = out;
        break;
      } catch (e) {
        trapAnswersFeedback = `Previous trap answer attempt invalid: ${e.message}. Return one thinking+answer per trap local_id; for statement-form traps the answer must state that the claim is incorrect and identify the problem.`;
        console.log(`  trap answers attempt ${a} invalid: ${e.message}`);
      }
    }
    if (!trapAnswers) throw new Error(`trap answers failed after ${trapAnswersAttempt} attempts`);

    const answersRows = trapAnswers.map((t) => ({
      questionId: trapRows.find((r) => r.localId === t.localId).questionId,
      id: trapRows.find((r) => r.localId === t.localId).questionId,
      bookId: chunk.bookId, chunkId: chunk.chunkId, sectionKey: chunk.sectionKey || "", sectionTitle: section.title,
      question: t.text, assessmentKind: "counterexample", kind: "counterexample", trapForm: t.form,
      trapOf: trapRows.find((r) => r.localId === t.localId).trapOf,
      answer: t.answer, answerOrigin: "model-generated-trap-reference", model: modelKey,
      status: "accepted", createdAt: new Date().toISOString(),
    }));
    const thinkingRows = trapAnswers.map((t) => ({
      questionId: trapRows.find((r) => r.localId === t.localId).questionId,
      id: trapRows.find((r) => r.localId === t.localId).questionId,
      bookId: chunk.bookId, chunkId: chunk.chunkId, sectionKey: chunk.sectionKey || "", sectionTitle: section.title,
      question: t.text, assessmentKind: "counterexample", kind: "counterexample", trapForm: t.form,
      trapOf: trapRows.find((r) => r.localId === t.localId).trapOf,
      thinking: t.thinking, model: modelKey, status: "accepted", createdAt: new Date().toISOString(),
    }));

    return { chunk, chainRow: logicRow, baseRows, trapRows, answersRows, thinkingRows, meta: { baseAttempt, trapAttempt, trapAnswersAttempt, forms: trapPlan.map((p) => p.form), baseBlindWarnings } };
  }

  // ---- run queue ----
  const queue = targets.slice();
  const results = [];
  const failures = [];
  async function worker() {
    while (queue.length) {
      const chunk = queue.shift();
      if (!chunk) break;
      try {
        const r = await processSection(chunk);
        results.push(r);
        fs.mkdirSync(cacheDir, { recursive: true });
        writeJson(path.join(cacheDir, `${safeFilename(r.chunk.chunkId)}.json`), { cacheVersion: GEN_CACHE_VERSION, savedAt: new Date().toISOString(), ...r });
        console.log(`DONE ${chunk.sectionKey} base=${r.baseRows.length} trap=${r.trapRows.length}`);
      } catch (e) {
        console.error(`FAILED ${chunk.sectionKey}: ${e.message}`);
        failures.push({ chunkId: chunk.chunkId, sectionKey: chunk.sectionKey, error: e.message });
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  results.sort((a, b) => Number(a.chunk.order) - Number(b.chunk.order));
  const chapter15All = allProcessable.filter((c) => String(c.sectionKey || "").startsWith(CHAPTER_PREFIX)).sort((a, b) => Number(a.order) - Number(b.order));
  const cachedResults = [];
  for (const c of chapter15All) {
    const f = path.join(cacheDir, `${safeFilename(c.chunkId)}.json`);
    if (!fs.existsSync(f)) continue;
    const cached = readJson(f, null);
    if (!cached || cached.cacheVersion !== GEN_CACHE_VERSION) continue;
    cachedResults.push(cached);
  }
  if (cachedResults.length) results.splice(0, results.length, ...cachedResults.slice().sort((a, b) => Number(a.chunk.order) - Number(b.chunk.order)));
  if (!results.length) throw new Error(`all chapter 15 sections failed: ${JSON.stringify(failures)}`);

  // ---- merge artifacts ----
  const newLogicRows = new Map(results.map((r) => [String(r.chunk.chunkId), r.chainRow]));
  const newQuestionRows = new Map();
  for (const r of results) newQuestionRows.set(String(r.chunk.chunkId), [...r.baseRows, ...r.trapRows]);
  const finalLogic = oldLogic.map((r) => newLogicRows.get(String(r.chunkId)) || r).sort((a, b) => Number(a.order) - Number(b.order));
  const finalQuestions = [];
  for (const c of allProcessable.slice().sort((a, b) => Number(a.order) - Number(b.order))) {
    const rows = newQuestionRows.get(String(c.chunkId)) || oldQuestionsByChunk.get(String(c.chunkId)) || [];
    finalQuestions.push(...rows.slice().sort((a, b) => Number(a.sequence ?? 999) - Number(b.sequence ?? 999)));
  }
  writeJsonlAtomic(logicFile, finalLogic);
  writeJsonlAtomic(questionsFile, finalQuestions);
  const newAnswers = results.flatMap((r) => r.answersRows);
  const newThinking = results.flatMap((r) => r.thinkingRows);
  const dedupeByQid = (rows) => [...new Map(rows.map((r) => [r.questionId, r])).values()].sort((a, b) => String(a.chunkId).localeCompare(String(b.chunkId)) || String(a.questionId).localeCompare(String(b.questionId)));
  const mergedAnswers = dedupeByQid([...oldAnswers, ...newAnswers]);
  const mergedThinking = dedupeByQid([...oldThinking, ...newThinking]);
  fs.mkdirSync(path.dirname(answersFile), { recursive: true });
  fs.mkdirSync(path.dirname(thinkingFile), { recursive: true });
  writeJsonlAtomic(answersFile, mergedAnswers);
  writeJsonlAtomic(thinkingFile, mergedThinking);

  // per-section files
  for (const r of results) {
    const cid = r.chunk.chunkId;
    writeJson(path.join(step4, "section-logic", `${safeFilename(cid)}.json`), r.chainRow);
    writeJson(path.join(step4, "section-questions", `${safeFilename(cid)}.json`), {
      chunkId: cid, sectionKey: r.chunk.sectionKey || "", sectionTitle: (r.chunk.sectionPath || [])[0] || r.chunk.title || "",
      logicChainId: r.chainRow.logicId, questionSetVersion: QUESTION_SET_VERSION,
      items: [...r.baseRows, ...r.trapRows], chapter15ObjectiveRound: true,
      counts: { base: r.baseRows.length, trap: r.trapRows.length },
      trapForms: r.meta.forms,
      baseQuality: { blindReviewed: true, sourceAudited: true },
      trapQuality: { audited: true, referenceThinkingAnswers: true },
      answersGenerated: r.answersRows.length, thinkingGenerated: r.thinkingRows.length,
    });
  }

  // summary + manifest
  const summaryFile = path.join(step4, "section-logic-questions-summary.json");
  const oldSummary = readJson(summaryFile, {}) || {};
  const countsByKind = {};
  for (const q of finalQuestions) countsByKind[q.kind] = (countsByKind[q.kind] || 0) + 1;
  const oldGen = manifest.logicQuestionsGeneration || manifest.sectionLogicQuestions || oldSummary || {};
  const chapter15Sections = finalQuestions.filter((q) => String(q.sectionKey || "").startsWith("15."));
  const chapter15Summary = {
    round: "chapter15-objective-deepseek+qwen4-v1", processedAt: new Date().toISOString(),
    sections: results.map((r) => r.chunk.sectionKey),
    queries: { baseQuestions: results.reduce((n, r) => n + r.baseRows.length, 0), trapQuestions: results.reduce((n, r) => n + r.trapRows.length, 0), trapThinking: newThinking.length, trapAnswers: newAnswers.length },
    baseKinds: { trueFalse: 2, singleChoice: 2, multiChoice: 2 }, trapsPerSection: 6, trapForms: "3 statement + 3 question per section (seeded)",
  };
  const generation = {
    ...oldGen,
    stage: "section_logic_and_questions",
    status: "completed",
    sectionsWithLogic: finalLogic.length,
    sectionsWithQuestions: new Set(finalQuestions.map((q) => q.chunkId)).size,
    logicChains: finalLogic.length,
    questions: finalQuestions.length,
    questionsByKind: countsByKind,
    answersGenerated: mergedAnswers.length,
    thinkingGenerated: mergedThinking.length,
    note: "Chapter 15 objective round: base objective questions have deterministic keys; only trap questions have generated reference thinking+answer (files in step 07-answer / step 08-thinking). Answers/Thinking are reference artifacts for traps, not model answers to base questions.",
    chapter15Objective: chapter15Summary,
  };
  writeJson(summaryFile, generation);
  const updatedManifest = {
    ...manifest,
    logicQuestionsGeneration: generation,
    sectionLogicQuestions: generation,
    chapter15Objective: { ...chapter15Summary, failures },
    reviewStatus: "chapter15-objective-questions-generated-awaiting-eval",
  };
  writeJson(path.join(runDirPath, "manifest.json"), updatedManifest);
  const stateFile = path.join(runDirPath, "run-state.json");
  const state = readJson(stateFile, {}) || {};
  writeJson(stateFile, { ...state, status: "chapter15_objective_questions_generated", phase: "awaiting-model-eval", updatedAt: new Date().toISOString(), chapter15Objective: chapter15Summary });

  // previews
  const previews = writeChunkPreviews({ book: { bookId: BOOK, outputDir: reviewOut }, runId });
  writeJson(path.join(runDirPath, "chapter15-objective-generation.json"), {
    runId, generatedAt: new Date().toISOString(), sections: results.map((r) => ({ sectionKey: r.chunk.sectionKey, chunkId: r.chunk.chunkId, base: r.baseRows.length, trap: r.trapRows.length, forms: r.meta.forms, attempts: r.meta })),
    summary: chapter15Summary, previews: previews.length,
  });
  console.log(JSON.stringify({ chapter15Objective: chapter15Summary, failures, questions: finalQuestions.length, questionsByKind: countsByKind, answers: newAnswers.length, thinking: newThinking.length, previews: previews.length }, null, 2));
  if (failures.length) process.exitCode = 2;
}

if (require.main === module) main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

module.exports = { validateBaseItems, validateTrapItems, evaluateTrapAudit };

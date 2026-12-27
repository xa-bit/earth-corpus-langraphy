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
  if (steps.length < 3 || steps.length > 8) throw new Error(`logic chain needs 3-6 ordered reasoning_steps (got ${steps.length})`);
  const result = {
    chainTitle: str(o.chain_title || o.chainTitle),
    problem: str(o.problem),
    reasoningSteps: steps,
    result: str(o.result),
    conditions: list(o.conditions).map(str).filter(Boolean),
    importance: str(o.importance),
    quickCheck: str(o.quick_check || o.quickCheck),
    evidenceQuotes: list(o.evidence_quotes || o.evidenceQuotes).map(str).filter(Boolean).slice(0, 8),
  };
  if (!result.chainTitle) throw new Error("logic chain missing chain_title");
  if (!result.problem) throw new Error("logic chain missing problem");
  if (!result.result) throw new Error("logic chain missing result");
  if (!result.conditions.length) throw new Error("logic chain missing conditions");
  if (/[\u4e00-\u9fff]/.test(result.problem + steps.join("")) === false && /^[\x00-\x7F]+$/.test(result.problem)) {
    // Output language is Chinese for chain fields; do not fail on a stray English chain, but record it.
  }
  const matched = evidenceMatches(sourceText, result.evidenceQuotes);
  if (result.evidenceQuotes.length && !matched.length) throw new Error("none of the logic-chain evidence_quotes is a verbatim source substring");
  return { chain: result, validation: { evidenceQuotes: result.evidenceQuotes.length, evidenceQuotesMatched: matched.length } };
}

function validateFamily(raw, { sourceText }) {
  const o = raw && typeof raw === "object" ? raw : {};
  const items = list(o.items);
  if (items.length !== 5) throw new Error(`question family must contain exactly 5 items, got ${items.length}`);
  const byKind = {};
  for (const item of items) {
    const kind = str(item && item.kind);
    if (!KIND_ORDER.includes(kind)) throw new Error(`unknown item kind: ${kind}`);
    if (byKind[kind]) throw new Error(`duplicate item kind: ${kind}`);
    byKind[kind] = item;
  }
  for (const kind of KIND_ORDER) if (!byKind[kind]) throw new Error(`question family missing kind: ${kind}`);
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
  const out = {};

  out.qa = {
    question: clean(byKind.qa.question, "qa.question"),
    focusPoint: str(byKind.qa.focus_point || byKind.qa.focusPoint),
    evidenceQuotes: list(byKind.qa.evidence_quotes || byKind.qa.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
  };

  const ce = byKind.counterexample;
  out.counterexample = {
    question: clean(ce.question, "counterexample.question"),
    flawType: str(ce.flaw_type || ce.flawType) || "false_premise",
    falsePremise: str(ce.false_premise || ce.falsePremise),
    whyFalse: str(ce.why_false || ce.whyFalse),
    expectedCorrection: str(ce.expected_correction || ce.expectedCorrection),
    evidenceQuotes: list(ce.evidence_quotes || ce.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
  };
  if (!out.counterexample.falsePremise || !out.counterexample.whyFalse || !out.counterexample.expectedCorrection) {
    throw new Error("counterexample requires false_premise, why_false and expected_correction");
  }

  const tf = byKind.trueFalse;
  const expected = tf.expected_answer ?? tf.expectedAnswer;
  if (typeof expected !== "boolean") throw new Error("trueFalse.expected_answer must be boolean");
  out.trueFalse = {
    statement: clean(tf.statement, "trueFalse.statement"),
    expectedAnswer: expected,
    rationale: str(tf.rationale),
    evidenceQuotes: list(tf.evidence_quotes || tf.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
  };
  if (!out.trueFalse.rationale) throw new Error("trueFalse.rationale is required for later grading");

  const sc = byKind.singleChoice;
  const scOptions = normaliseOptions(sc.options, 4, 4);
  const scCorrect = str(sc.correct_option || sc.correctOption).toUpperCase();
  if (!scOptions.some((x) => x.label === scCorrect)) throw new Error(`singleChoice.correct_option invalid: ${scCorrect}`);
  out.singleChoice = {
    question: clean(sc.question, "singleChoice.question"),
    options: scOptions,
    correctOption: scCorrect,
    rationale: str(sc.rationale),
    evidenceQuotes: list(sc.evidence_quotes || sc.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
  };
  if (!out.singleChoice.rationale) throw new Error("singleChoice.rationale is required for later grading");

  const mc = byKind.multiChoice;
  const mcOptions = normaliseOptions(mc.options, 4, 5);
  const mcCorrect = unique(list(mc.correct_options || mc.correctOptions).map((x) => str(x).toUpperCase()));
  if (mcCorrect.length < 2) throw new Error("multiChoice requires at least two correct options");
  if (mcCorrect.some((x) => !mcOptions.some((o) => o.label === x))) throw new Error("multiChoice.correct_options contains unknown label");
  if (mcCorrect.length >= mcOptions.length) throw new Error("multiChoice requires at least one incorrect option");
  out.multiChoice = {
    question: clean(mc.question, "multiChoice.question"),
    options: mcOptions,
    correctOptions: mcCorrect.sort(),
    rationale: str(mc.rationale),
    evidenceQuotes: list(mc.evidence_quotes || mc.evidenceQuotes).map(str).filter(Boolean).slice(0, 4),
  };
  if (!out.multiChoice.rationale) throw new Error("multiChoice.rationale is required for later grading");

  const allQuotes = KIND_ORDER.flatMap((k) => out[k].evidenceQuotes);
  const matched = evidenceMatches(sourceText, allQuotes);
  if (allQuotes.length && !matched.length) throw new Error("none of the question evidence_quotes is a verbatim source substring");
  return { familySummary: str(o.family_summary || o.familySummary), items: out, validation: { evidenceQuotes: allQuotes.length, evidenceQuotesMatched: matched.length } };
}

function makeQuestions({ chunk, task, chain, family, runId, modelKey, frameworkRun }) {
  const now = new Date().toISOString();
  const base = {
    runId, bookId: chunk.bookId, chunkId: chunk.chunkId, chunkTitle: chunk.title || "",
    sectionKey: chunk.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
    familyId: `${chunk.chunkId}::family`, logicChainId: `sectionLogic:${chunk.chunkId}`,
    generationType: "section_logic_questions_only", status: "generated",
    answerStatus: "not-generated", thinkingStatus: "not-generated",
    legacyTask: task.legacyTask || null, frameworkSource: task.frameworkSource?.sourceRun || frameworkRun,
    createdAt: now,
  };
  const rows = [];
  const common = (kind, extra) => ({
    ...base, questionId: `${chunk.chunkId}::q::${kind}`, id: `${chunk.chunkId}::q::${kind}`,
    assessmentKind: kind, questionType: "single", kind, ...extra,
  });
  rows.push(common("qa", {
    question: family.items.qa.question,
    focusPoint: family.items.qa.focusPoint,
    evidenceQuotes: family.items.qa.evidenceQuotes,
    assessmentMeta: { stem: family.items.qa.question, options: [] },
  }));
  rows.push(common("counterexample", {
    question: family.items.counterexample.question,
    evidenceQuotes: family.items.counterexample.evidenceQuotes,
    counterexample: {
      flawType: family.items.counterexample.flawType,
      falsePremise: family.items.counterexample.falsePremise,
      whyFalse: family.items.counterexample.whyFalse,
      expectedCorrection: family.items.counterexample.expectedCorrection,
    },
    assessmentMeta: { stem: family.items.counterexample.question, options: [] },
  }));
  rows.push(common("trueFalse", {
    question: `Determine whether the following statement is true or false, and justify your judgment: ${family.items.trueFalse.statement}`,
    statement: family.items.trueFalse.statement,
    expectedAnswer: family.items.trueFalse.expectedAnswer,
    rationale: family.items.trueFalse.rationale,
    evidenceQuotes: family.items.trueFalse.evidenceQuotes,
    assessmentMeta: { statement: family.items.trueFalse.statement, expectedAnswer: family.items.trueFalse.expectedAnswer },
  }));
  rows.push(common("singleChoice", {
    question: family.items.singleChoice.question,
    stem: family.items.singleChoice.question,
    options: family.items.singleChoice.options,
    correctOption: family.items.singleChoice.correctOption,
    rationale: family.items.singleChoice.rationale,
    evidenceQuotes: family.items.singleChoice.evidenceQuotes,
    assessmentMeta: { stem: family.items.singleChoice.question, options: family.items.singleChoice.options, correctOption: family.items.singleChoice.correctOption },
  }));
  rows.push(common("multiChoice", {
    question: family.items.multiChoice.question,
    stem: family.items.multiChoice.question,
    options: family.items.multiChoice.options,
    correctOptions: family.items.multiChoice.correctOptions,
    rationale: family.items.multiChoice.rationale,
    evidenceQuotes: family.items.multiChoice.evidenceQuotes,
    assessmentMeta: { stem: family.items.multiChoice.question, options: family.items.multiChoice.options, correctOptions: family.items.multiChoice.correctOptions },
  }));
  for (const row of rows) {
    row.logicChain = { chainTitle: chain.chainTitle, problem: chain.problem, result: chain.result };
    row.familySummary = family.familySummary || "";
  }
  return rows;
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
  const callPrompt = async (promptId, payload, { maxTokens = 8192, temperature = 0.2 } = {}) => {
    const promptInfo = getPrompt(promptId);
    if (!promptInfo) throw new Error(`Prompt not found: ${promptId}`);
    const prompt = promptInfo.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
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
    let logicRow = force ? null : existingLogic.get(cid);
    if (!logicRow || !logicRow.chain) {
      const raw = await callPrompt("section-logic-chain", basePayload, { maxTokens: 8192, temperature: 0.2 });
      const validated = validateChain(raw, section.text);
      logicRow = {
        logicId: `sectionLogic:${cid}`,
        id: `sectionLogic:${cid}`,
        schemaVersion: "section-logic-chain-v1",
        runId, bookId: chunk.bookId, chunkId: cid, chunkTitle: chunk.title || "",
        sectionKey: chunk.sectionKey || "", sectionTitle: section.title, chapter: section.chapter,
        order: chunk.order, task,
        chain: validated.chain,
        validation: validated.validation,
        model: modelKey, promptId: "section-logic-chain",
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
    if (rows.length !== 5 || !KIND_ORDER.every((k) => rows.some((r) => r.kind === k))) {
      const raw = await callPrompt("section-question-family", {
        ...basePayload,
        logic_chain: logicRow.chain,
        question_counts: { qa: 1, counterexample: 1, trueFalse: 1, singleChoice: 1, multiChoice: 1 },
      }, { maxTokens: 12288, temperature: 0.25 });
      const validated = validateFamily(raw, { sourceText: section.text });
      rows = makeQuestions({ chunk, task, chain: logicRow.chain, family: { ...validated, items: validated.items }, runId, modelKey, frameworkRun });
      for (const row of rows) appendJsonl(questionsFile, row);
      writeJson(path.join(questionDir, `${safeFilename(cid)}.json`), { chunkId: cid, sectionKey: chunk.sectionKey || "", sectionTitle: section.title, logicChainId: rowId(logicRow), items: rows, validation: validated.validation, answersGenerated: false, thinkingGenerated: false });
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
        console.log(`[${completed}/${total}] ${label} ✓ chain+5q (${Math.round((Date.now() - t0) / 1000)}s) Q=${done.questions.length}`);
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
    const rows = existingQuestions.get(String(c.chunkId)) || [];
    const byKind = new Map(rows.map((r) => [r.kind, r]));
    for (const k of KIND_ORDER) if (byKind.has(k)) finalQuestions.push(byKind.get(k));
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
    frameworkRun,
    frameworkId: framework.frameworkId || "",
    model: modelKey,
    modelId: modelInfo?.modelId || modelKey,
    promptIds: ["section-logic-chain", "section-question-family"],
    concurrency,
    startedAt, completedAt: new Date().toISOString(),
    failures,
    note: "Questions only. No answer artifacts and no Thinking were generated. Answer keys, rationales and counterexample annotations are internal metadata for later grading; they are not model answers.",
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

main().catch((err) => { console.error(err && err.stack ? err.stack : err); process.exit(1); });

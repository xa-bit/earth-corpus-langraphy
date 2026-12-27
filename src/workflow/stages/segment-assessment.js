"use strict";

/**
 * Per-segment assessment pipeline (narrative logic branch).
 *
 * Dependency order requested by the owner:
 *   logicChunk (chunk narrative logic)
 *     -> segmentChainsChunk (PRIMARY intermediate artifact: one logic chain per starting-paragraph segment)
 *       -> questionFamilyChunk (per segment: normal QA question + true/false + single choice + multi choice)
 *         -> answerQuestion(normal) -> thinkingQuestion(normal) -> finalStatsQuestion(normal)
 *         -> segmentCounterexampleChunk (needs normal question AND its accepted answer)
 *           -> answerQuestion(counterexample) [+ detection eval + corrective repair] -> thinking -> finalStats
 *
 * Every LLM call has a single responsibility (chain extraction, one question writer,
 * one auditor). Every produced artifact goes through deterministic format/leakage
 * checks plus an LLM audit; answers/thinking reuse the q-a / qa-r validation chains.
 */

const artifacts = require("./artifacts");
const { TASK_IDS } = require("../engine/task-types");
const { addQuestionDownstreamTasks } = require("./task-helpers");
const { validationAttempts } = require("../services/retry-policy");
const { writeJson, safeFilename } = require("../services/store");
const { stepFile } = require("../paths");

function string(value) {
  return String(value == null ? "" : value).trim();
}
function list(value) {
  return Array.isArray(value) ? value : [];
}
function lf() {
  // Lazy require: logic-first lazily requires this module inside questionFamilyChunk.
  return require("./logic-first");
}

async function callJson(ctx, { role, prompt, meta, maxTokens = 8192, cache = true }) {
  const raw = await ctx.llm.call({ role, prompt, meta, maxTokens, cache });
  const parsed = ctx.prompts.extractJson(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${role} returned invalid JSON`);
  }
  return parsed;
}

function segmentSource(chunk, seg) {
  const pids = new Set(seg.paragraphIds || []);
  let paragraphs = chunk.paragraphs.filter((p) => pids.has(p.paragraphId));
  if (!paragraphs.length) paragraphs = chunk.paragraphs.filter((p) => p.paragraphId === seg.startParagraphId);
  return {
    paragraphs,
    text: paragraphs.map((p) => p.text).join("\n\n"),
  };
}

function segmentPayload(chunk, logic, seg) {
  const source = segmentSource(chunk, seg);
  return {
    segment_id: seg.segmentId,
    start_paragraph_id: seg.startParagraphId,
    end_paragraph_id: seg.endParagraphId,
    role: seg.role,
    summary: seg.summary,
    transition: seg.transition || "",
    text: source.text,
  };
}

function assertEvidenceQuotes(quotes, sourceText, label) {
  for (const quote of quotes) {
    if (quote.length < 6) throw new Error(`${label}: evidence quote too short`);
    if (!sourceText.includes(quote)) throw new Error(`${label}: evidence quote is not verbatim source text: ${quote.slice(0, 80)}`);
  }
}

function normalizeSegmentChain(raw, seg, sourceText) {
  const segmentId = string(raw.segment_id || raw.segmentId);
  if (segmentId !== seg.segmentId) throw new Error(`chain segment_id ${segmentId || "empty"} != ${seg.segmentId}`);
  const problem = string(raw.problem);
  const steps = list(raw.reasoning_steps || raw.reasoningSteps).map(string).filter(Boolean);
  const result = string(raw.result);
  const quickCheck = string(raw.quick_check || raw.quickCheck);
  if (!problem || !result || !quickCheck) throw new Error("segment chain lacks problem/result/quick_check");
  if (steps.length < 3 || steps.length > 6) throw new Error(`segment chain requires 3-6 reasoning steps, got ${steps.length}`);
  const evidenceQuotes = list(raw.evidence_quotes || raw.evidenceQuotes).map(string).filter(Boolean).slice(0, 4);
  assertEvidenceQuotes(evidenceQuotes, sourceText, "segment chain");
  return {
    segmentId: seg.segmentId,
    title: string(raw.chain_title || raw.chainTitle || raw.title),
    problem,
    steps,
    result,
    conditions: list(raw.conditions).map(string).filter(Boolean),
    importance: string(raw.importance),
    quickCheck,
    evidenceQuotes,
  };
}

function chainBrief(chain) {
  if (!chain) return "";
  return [
    `Segment logic chain — ${chain.title || chain.segmentId}`,
    `Problem: ${chain.problem}`,
    `Reasoning steps:\n${chain.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}`,
    `Result: ${chain.result}`,
    `Conditions: ${chain.conditions.join("; ") || "As stated in the segment."}`,
    `Quick check: ${chain.quickCheck}`,
  ].join("\n\n");
}

function segmentLogicContext(framework, role, logic, seg, chain) {
  return [
    lf().narrativeLogicContext(framework, role, logic, seg),
    chainBrief(chain),
  ].filter(Boolean).join("\n\n");
}

// ---------------------------------------------------------------------------
// Node 1: primary intermediate artifact — one logic chain per segment.
// ---------------------------------------------------------------------------

async function extractSegmentChain(ctx, { logic, seg, chunk }) {
  const payload = {
    output_language: string(ctx.config.logicFirst?.narrativeLanguage) || "Chinese",
    book_purpose: logic.bookPurpose || "",
    chapter_role: logic.chapterRole || "",
    chunk_main_thread: logic.assignedChunkRole?.mainThread || logic.mainTheme || "",
    chunk_narrative_chain: logic.narrativeChain || [],
    segment: segmentPayload(chunk, logic, seg),
  };
  let feedback = "";
  const maxAttempts = validationAttempts(ctx, "knowledge");
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let prompt = ctx.prompts.newPrompt("segment-logic-chain", { payload: JSON.stringify(payload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nRegenerate the complete segment chain as valid JSON.`;
      const raw = await callJson(ctx, {
        role: "chunkLogic",
        prompt,
        maxTokens: 6144,
        meta: { artifact: "segment-logic-chain", chunkId: chunk.chunkId, segmentId: seg.segmentId, attempt },
      });
      const chain = normalizeSegmentChain(raw, seg, payload.segment.text);
      const audit = await callJson(ctx, {
        role: "questionFamilyJudge",
        prompt: ctx.prompts.newPrompt("segment-logic-chain-check", {
          payload: JSON.stringify({ segment: payload.segment, chunk_narrative_chain: payload.chunk_narrative_chain, generated_chain: raw }, null, 1),
        }),
        maxTokens: 4096,
        cache: false,
        meta: { artifact: "segment-logic-chain-check", chunkId: chunk.chunkId, segmentId: seg.segmentId, attempt },
      });
      if (audit.passed !== true) throw new Error(list(audit.issues).map(string).filter(Boolean).join("; ") || "segment chain auditor rejected the chain");
      return { chain, audit, attempt };
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw new Error(`Segment chain ${chunk.chunkId}::${seg.segmentId} failed after ${maxAttempts} attempts: ${feedback}`);
    }
  }
  throw new Error("unreachable");
}

async function segmentChainsChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkId = task.payload.chunkId;
  const chunk = artifacts.readChunks(book, ctx.runId).find((row) => row.chunkId === chunkId);
  if (chunk && (chunk.previewOnly === true || chunk.processable === false)) throw new Error(`Chunk ${chunkId} is preview-only and must not be processed.`);
  const logic = artifacts.readChunkLogic(book, ctx.runId, chunkId);
  if (!chunk || !logic || !Array.isArray(logic.segmentMap) || !logic.segmentMap.length) {
    throw new Error(`segmentChainsChunk requires narrative logic with segmentMap for ${chunkId}`);
  }
  const logger = ctx.logger.withStage("step04-segment-logic-chains");
  const chains = [];
  for (const seg of logic.segmentMap) {
    const { chain, audit, attempt } = await extractSegmentChain(ctx, { logic, seg, chunk });
    chains.push({
      chainId: `${chunkId}::${seg.segmentId}::chain`,
      id: `${chunkId}::${seg.segmentId}::chain`,
      ...chain,
      audit,
      attempt,
      status: "accepted",
    });
    logger.info(`segment chain accepted: ${chunkId} ${seg.segmentId} (${chain.steps.length} steps)`);
  }
  const record = {
    chainSetId: `chains:${chunkId}`,
    id: `chains:${chunkId}`,
    schemaVersion: "segment-logic-chains-v1",
    bookId: book.id,
    chunkId,
    chunkTitle: chunk.title,
    logicId: logic.logicId,
    chains,
    status: "accepted",
    createdAt: new Date().toISOString(),
  };
  artifacts.append(book, ctx.runId, "segmentChains", record);
  writeJson(stepFile(book, "knowledgeQuestions", ctx.runId, "segment-chains", `${safeFilename(chunkId)}.json`), record);
  ctx.tasks.add({
    id: TASK_IDS.questionFamilyChunk(chunkId),
    type: "questionFamilyChunk",
    bookId: book.id,
    spaceId: book.id,
    payload: { bookId: book.id, chunkId },
    deps: [task.id],
    depPolicy: "all_success",
  });
  logger.success(`segment logic chains accepted for ${chunkId}: ${chains.length} chains; dispatching per-segment questions`);
  return { stats: { segments: chains.length, chains: chains.length }, chainSetId: record.chainSetId };
}

function readSegmentChains(book, runId, chunkId) {
  const rows = artifacts.readLatest(book, runId, "segmentChains", "chainSetId")
    .filter((row) => row.status === "accepted" && row.chunkId === chunkId);
  return rows.at(-1) || null;
}

// ---------------------------------------------------------------------------
// Node 2: per-segment normal question + three objective items.
// ---------------------------------------------------------------------------

function segmentQuestionRecord({ book, chunk, framework, role, logic, seg, chain, kind, item }) {
  const source = segmentSource(chunk, seg);
  const familyId = `${chunk.chunkId}::${seg.segmentId}`;
  const shortKind = { qa: "qa", counterexample: "ce", trueFalse: "tf", singleChoice: "sc", multiChoice: "mc" }[kind];
  const questionId = `${familyId}::${shortKind}`;
  const isCounterexample = kind === "counterexample";
  const assessmentMeta = { kind, segmentId: seg.segmentId, chainId: chain.chainId, focusPoint: item.focusPoint || "" };
  if (kind === "trueFalse") Object.assign(assessmentMeta, { statement: item.statement, expectedAnswer: item.expectedAnswer, rationale: item.rationale });
  if (kind === "singleChoice") Object.assign(assessmentMeta, { stem: item.question, options: item.options, correctOption: item.correctOption, rationale: item.rationale });
  if (kind === "multiChoice") Object.assign(assessmentMeta, { stem: item.question, options: item.options, correctOptions: item.correctOptions, rationale: item.rationale });
  const questionText = kind === "qa" || isCounterexample
    ? item.question
    : lf().assessmentQuestionText({ kind, ...item });
  return {
    questionId,
    id: questionId,
    planId: questionId,
    familyId,
    segmentId: seg.segmentId,
    segmentIds: [seg.segmentId],
    chainId: chain.chainId,
    assessmentKind: kind,
    questionType: "single",
    generationType: "segment_assessment",
    question: questionText,
    evidenceQuotes: item.evidenceQuotes || [],
    assessmentMeta,
    label: "",
    gaPair: "descriptive",
    questionLevel: "advanced",
    scope: "single_document",
    bookId: book.id,
    canonicalBookId: book.id,
    canonicalSpaceId: book.id,
    bookIds: [book.id],
    chunkId: chunk.chunkId,
    chunkIndex: chunk.order,
    chunkTitle: chunk.title,
    knowledgeId: familyId,
    knowledgeTargets: [{ knowledgeId: familyId, proposition: `${chain.problem} ${chain.result}` }],
    logicContext: segmentLogicContext(framework, role, logic, seg, chain),
    sourceParagraphs: source.paragraphs,
    sourceContexts: [{ chunkId: chunk.chunkId, bookId: book.id, chunkTitle: chunk.title, knowledgeId: familyId, paragraphIds: source.paragraphs.map((p) => p.paragraphId) }],
    track: "segment-logic-chain",
    counterexample: isCounterexample
      ? {
          flawType: item.flawType || "false_premise",
          falsePremise: item.falsePremise,
          whyFalse: item.whyFalse,
          expectedCorrection: item.expectedCorrection,
        }
      : null,
    counterexampleCheck: null,
    attempt: item.attempt || 1,
    status: "accepted",
    businessStatus: "accepted",
    valueCheck: { keep: true, reason: "accepted by segment item audit" },
    formatCheck: { passed: true, reason: "deterministic self-containment/leakage checks + segment item audit" },
    createdAt: new Date().toISOString(),
  };
}

function normalizeNormalQuestion(raw, sourceText) {
  const helpers = require("./logic-first");
  const question = string(raw.question);
  helpers.assertSelfContained(question, "segment normal question");
  const evidenceQuotes = list(raw.evidence_quotes || raw.evidenceQuotes).map(string).filter(Boolean).slice(0, 4);
  assertEvidenceQuotes(evidenceQuotes, sourceText, "normal question");
  return { question, focusPoint: string(raw.focus_point || raw.focusPoint), evidenceQuotes };
}

function normalizeCounterexample(raw, sourceText) {
  const question = string(raw.question);
  require("./logic-first").assertSelfContained(question, "segment counterexample question");
  if (/\b(counterexample|false premise|deliberately false|intentionally wrong|spot the error|find the error|what is wrong|why is (?:this|the claim|the premise|the statement) (?:wrong|incorrect)|incorrect premise)\b/i.test(question)) {
    throw new Error("counterexample wording reveals its hidden error role");
  }
  const annotation = {
    flawType: string(raw.flaw_type || raw.flawType) || "false_premise",
    falsePremise: string(raw.false_premise || raw.falsePremise),
    whyFalse: string(raw.why_false || raw.whyFalse),
    expectedCorrection: string(raw.expected_correction || raw.expectedCorrection),
  };
  if (!annotation.falsePremise || !annotation.whyFalse || !annotation.expectedCorrection) {
    throw new Error("counterexample annotation is incomplete");
  }
  const evidenceQuotes = list(raw.evidence_quotes || raw.evidenceQuotes).map(string).filter(Boolean).slice(0, 4);
  assertEvidenceQuotes(evidenceQuotes, sourceText, "counterexample");
  return { question, ...annotation, evidenceQuotes };
}

function normalizeObjectiveItem(kind, raw, sourceText) {
  const helpers = require("./logic-first");
  const evidenceQuotes = list(raw.evidence_quotes || raw.evidenceQuotes).map(string).filter(Boolean).slice(0, 4);
  assertEvidenceQuotes(evidenceQuotes, sourceText, kind);
  if (kind === "trueFalse") {
    const statement = string(raw.statement || raw.question);
    helpers.assertSelfContained(statement, "true/false statement");
    if (typeof raw.expected_answer !== "boolean" && typeof raw.expectedAnswer !== "boolean") {
      throw new Error("true/false expected_answer must be boolean");
    }
    const rationale = string(raw.rationale);
    if (!rationale) throw new Error("true/false rationale missing");
    return { statement, expectedAnswer: typeof raw.expected_answer === "boolean" ? raw.expected_answer : raw.expectedAnswer, rationale, evidenceQuotes };
  }
  const stem = string(raw.question || raw.stem);
  helpers.assertSelfContained(stem, `${kind} stem`);
  const rationale = string(raw.rationale);
  if (!rationale) throw new Error(`${kind} rationale missing`);
  if (kind === "singleChoice") {
    const options = helpers.normalizeChoiceOptions(raw.options, [4], "singleChoice");
    const correctOption = helpers.normalizeOptionLabel(raw.correct_option ?? raw.correctOption);
    if (!correctOption) throw new Error("singleChoice correct_option invalid");
    return { question: stem, options, correctOption, rationale, evidenceQuotes };
  }
  const options = helpers.normalizeChoiceOptions(raw.options, [4, 5], "multiChoice");
  const rawCorrect = raw.correct_options ?? raw.correctOptions;
  const correctList = Array.isArray(rawCorrect)
    ? rawCorrect.map(helpers.normalizeOptionLabel)
    : typeof rawCorrect === "string"
      ? rawCorrect.toUpperCase().split(/[^A-E]+/).map(helpers.normalizeOptionLabel)
      : [];
  const wanted = new Set(correctList.filter(Boolean));
  const correctOptions = options.map((option) => option.label).filter((label) => wanted.has(label));
  if (correctOptions.length < 2 || correctOptions.length >= options.length) {
    throw new Error("multiChoice requires at least two correct options and at least one incorrect option");
  }
  return { question: stem, options, correctOptions, rationale, evidenceQuotes };
}

const WRITER_PROMPTS = {
  qa: "segment-question",
  counterexample: "segment-counterexample",
  trueFalse: "segment-true-false",
  singleChoice: "segment-single-choice",
  multiChoice: "segment-multi-choice",
};
const AUDIT_PROMPTS = {
  qa: "segment-question-check",
  counterexample: "segment-counterexample-check",
  trueFalse: "segment-objective-check",
  singleChoice: "segment-objective-check",
  multiChoice: "segment-objective-check",
};

async function generateSegmentItem(ctx, { kind, logic, seg, chunk, chain, extra = {} }) {
  const sourceText = segmentPayload(chunk, logic, seg).text;
  const basePayload = {
    segment_chain: chain,
    segment: segmentPayload(chunk, logic, seg),
    chunk_main_thread: logic.assignedChunkRole?.mainThread || logic.mainTheme || "",
    ...extra,
  };
  let feedback = "";
  const maxAttempts = validationAttempts(ctx, "question");
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let prompt = ctx.prompts.newPrompt(WRITER_PROMPTS[kind], { payload: JSON.stringify(basePayload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nRegenerate this single item as valid JSON, fixing every issue.`;
      const raw = await callJson(ctx, {
        role: "questionFamilyGeneration",
        prompt,
        maxTokens: 6144,
        meta: { artifact: WRITER_PROMPTS[kind], chunkId: chunk.chunkId, segmentId: seg.segmentId, attempt },
      });
      const item = kind === "qa"
        ? normalizeNormalQuestion(raw, sourceText)
        : kind === "counterexample"
          ? normalizeCounterexample(raw, sourceText)
          : normalizeObjectiveItem(kind, raw, sourceText);
      const auditPayload = {
        kind,
        segment_chain: chain,
        segment: basePayload.segment,
        ...extra,
        generated_item: raw,
      };
      if (kind === "qa") auditPayload.generated_question = raw;
      if (kind === "counterexample") auditPayload.generated_counterexample = raw;
      const audit = await callJson(ctx, {
        role: "questionFamilyJudge",
        prompt: ctx.prompts.newPrompt(AUDIT_PROMPTS[kind], { payload: JSON.stringify(auditPayload, null, 1) }),
        maxTokens: 4096,
        cache: false,
        meta: { artifact: AUDIT_PROMPTS[kind], chunkId: chunk.chunkId, segmentId: seg.segmentId, kind, attempt },
      });
      if (audit.passed !== true) throw new Error(list(audit.issues).map(string).filter(Boolean).join("; ") || `${kind} auditor rejected the item`);
      return { item: { ...item, attempt }, audit, attempt };
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw new Error(`${kind} for ${chunk.chunkId}::${seg.segmentId} failed after ${maxAttempts} attempts: ${feedback}`);
    }
  }
  throw new Error("unreachable");
}

function objectiveAnswerText(record) {
  const meta = record.assessmentMeta || {};
  if (record.assessmentKind === "trueFalse") {
    return `${meta.expectedAnswer ? "True" : "False"}. ${meta.rationale}`;
  }
  if (record.assessmentKind === "singleChoice") {
    const correct = (meta.options || []).find((option) => option.label === meta.correctOption);
    return `Correct option: ${meta.correctOption}${correct ? ` — ${correct.text}` : ""}\n\n${meta.rationale}`;
  }
  const keys = (meta.correctOptions || []).join(", ");
  return `Correct options: ${keys}\n\n${meta.rationale}`;
}

function objectiveAnswerRecord(record) {
  return {
    questionId: record.questionId,
    id: record.questionId,
    spaceId: record.canonicalSpaceId,
    bookId: record.canonicalBookId,
    canonicalSpaceId: record.canonicalSpaceId,
    canonicalBookId: record.canonicalBookId,
    bookIds: record.bookIds,
    question: record.question,
    questionType: record.questionType,
    assessmentKind: record.assessmentKind,
    counterexample: null,
    counterexampleEvaluation: null,
    answer: objectiveAnswerText(record),
    answerOrigin: "objective-key",
    answer_pipeline: null,
    references: [],
    validation: {
      passed: true,
      validator: "objective-key",
      hardChecks: { passed: true, issues: [] },
      llmChecks: [{ role: "questionFamilyJudge", name: "segment-objective-check", passed: true, issues: [] }],
      issues: [],
      note: "answer text assembled from the audited answer key and rationale; no separate thinking is generated for objective items",
    },
    model: "answer-key",
    status: "accepted",
    businessStatus: "accepted",
    createdAt: new Date().toISOString(),
  };
}

function segmentItemFromAcceptedQuestion(record) {
  const meta = record.assessmentMeta || {};
  const common = { evidenceQuotes: record.evidenceQuotes || [] };
  if (record.assessmentKind === "qa") return { question: record.question, focusPoint: meta.focusPoint || "", ...common };
  if (record.assessmentKind === "trueFalse") {
    return { statement: meta.statement, expectedAnswer: meta.expectedAnswer, rationale: meta.rationale, ...common };
  }
  if (record.assessmentKind === "singleChoice") {
    return { question: meta.stem, options: meta.options || [], correctOption: meta.correctOption, rationale: meta.rationale, ...common };
  }
  if (record.assessmentKind === "multiChoice") {
    return { question: meta.stem, options: meta.options || [], correctOptions: meta.correctOptions || [], rationale: meta.rationale, ...common };
  }
  throw new Error(`cannot restore segment item for ${record.questionId}`);
}

async function runSegmentAssessments(task, ctx, { book, chunk, logic, framework, role }) {
  const chunkId = chunk.chunkId;
  const chainSet = readSegmentChains(book, ctx.runId, chunkId);
  if (!chainSet) throw new Error(`segment logic chains missing for ${chunkId}; run segmentChainsChunk first`);
  const chainBySegment = new Map(chainSet.chains.map((chain) => [chain.segmentId, chain]));
  const logger = ctx.logger.withStage("step04-segment-assessments");
  const createdQuestions = [];
  const normalAnswerTaskIds = [];
  const blueprints = [];
  const retryAccepted = Number(task.attempts) > 1 || task.notes?.resumeSegmentAssessments === true;
  const priorQuestions = retryAccepted
    ? artifacts.readQuestions(book, ctx.runId).filter((row) => row.chunkId === chunkId && row.generationType === "segment_assessment" && row.status === "accepted")
    : [];
  const priorAnswers = new Map(artifacts.readAnswers(book, ctx.runId).filter((row) => row.status === "accepted").map((row) => [row.questionId, row]));
  const priorBlueprints = new Map(artifacts.readLatest(book, ctx.runId, "questionFamily", "familyId")
    .filter((row) => row.chunkId === chunkId && row.status === "accepted").map((row) => [row.familyId, row]));

  for (const seg of logic.segmentMap) {
    const chain = chainBySegment.get(seg.segmentId);
    if (!chain) throw new Error(`no segment chain for ${chunkId}::${seg.segmentId}`);
    const familyId = `${chunkId}::${seg.segmentId}`;
    const priorForms = Object.fromEntries(["qa", "trueFalse", "singleChoice", "multiChoice"]
      .map((kind) => [kind, priorQuestions.find((row) => row.segmentId === seg.segmentId && row.assessmentKind === kind)]));
    const reusable = retryAccepted && Object.values(priorForms).every(Boolean)
      && ["trueFalse", "singleChoice", "multiChoice"].every((kind) => priorAnswers.has(priorForms[kind].questionId));
    if (reusable) {
      const normalRecord = priorForms.qa;
      addQuestionDownstreamTasks(ctx, task.id, normalRecord, book.id);
      normalAnswerTaskIds.push(TASK_IDS.answerQuestion(normalRecord.questionId));
      createdQuestions.push(...Object.values(priorForms).map((row) => row.questionId));
      const restoredForms = Object.fromEntries(Object.entries(priorForms).map(([kind, record]) => [kind, segmentItemFromAcceptedQuestion(record)]));
      const restoredAudits = Object.fromEntries(Object.keys(priorForms).map((kind) => [kind, { passed: true, issues: [], reusedAcceptedArtifact: true }]));
      const previousBlueprint = priorBlueprints.get(familyId);
      blueprints.push({
        familyId,
        id: familyId,
        schemaVersion: "segment-assessment-set-v1",
        bookId: book.id,
        chunkId,
        chunkTitle: chunk.title,
        segmentId: seg.segmentId,
        chainId: chain.chainId,
        logicId: logic.logicId,
        ...previousBlueprint,
        forms: previousBlueprint?.forms || restoredForms,
        audits: previousBlueprint?.audits || restoredAudits,
        status: "accepted",
        createdAt: previousBlueprint?.createdAt || new Date().toISOString(),
      });
      logger.info(`${chunkId} ${seg.segmentId}: reused four previously accepted forms during task retry`);
      continue;
    }
    const audits = {};
    const forms = {};

    const normal = await generateSegmentItem(ctx, { kind: "qa", logic, seg, chunk, chain });
    forms.qa = normal.item;
    audits.qa = normal.audit;
    const objectiveItems = {};
    for (const kind of ["trueFalse", "singleChoice", "multiChoice"]) {
      const generated = await generateSegmentItem(ctx, { kind, logic, seg, chunk, chain });
      objectiveItems[kind] = generated.item;
      forms[kind] = generated.item;
      audits[kind] = generated.audit;
      logger.info(`${chunkId} ${seg.segmentId}: ${kind} accepted (attempt ${generated.attempt})`);
    }

    const normalRecord = segmentQuestionRecord({ book, chunk, framework, role, logic, seg, chain, kind: "qa", item: normal.item });
    const objectiveRecords = ["trueFalse", "singleChoice", "multiChoice"].map((kind) =>
      segmentQuestionRecord({ book, chunk, framework, role, logic, seg, chain, kind, item: objectiveItems[kind] })
    );
    artifacts.append(book, ctx.runId, "question", normalRecord);
    addQuestionDownstreamTasks(ctx, task.id, normalRecord, book.id);
    normalAnswerTaskIds.push(TASK_IDS.answerQuestion(normalRecord.questionId));
    for (const record of objectiveRecords) {
      artifacts.append(book, ctx.runId, "question", record);
      artifacts.append(book, ctx.runId, "answer", objectiveAnswerRecord(record));
    }
    createdQuestions.push(normalRecord.questionId, ...objectiveRecords.map((record) => record.questionId));
    blueprints.push({
      familyId,
      id: familyId,
      schemaVersion: "segment-assessment-set-v1",
      bookId: book.id,
      chunkId,
      chunkTitle: chunk.title,
      segmentId: seg.segmentId,
      chainId: chain.chainId,
      logicId: logic.logicId,
      forms,
      audits,
      status: "accepted",
      createdAt: new Date().toISOString(),
    });
    logger.success(`${chunkId} ${seg.segmentId}: normal QA + true/false + single choice + multi choice accepted`);
  }

  for (const blueprint of blueprints) artifacts.append(book, ctx.runId, "questionFamily", blueprint);

  // Counterexamples depend on the normal question AND its accepted answer.
  ctx.tasks.add({
    id: TASK_IDS.segmentCounterexampleChunk(chunkId),
    type: "segmentCounterexampleChunk",
    bookId: book.id,
    spaceId: book.id,
    payload: { bookId: book.id, chunkId },
    deps: [task.id, ...normalAnswerTaskIds],
    depPolicy: "all_success",
  });

  const now = new Date().toISOString();
  const current = new Set(createdQuestions);
  for (const previous of artifacts.readQuestions(book, ctx.runId)) {
    const isSegment = previous.generationType === "segment_assessment" || previous.generationType === "logic_assessment";
    if (previous.chunkId !== chunkId || !isSegment || previous.status !== "accepted" || current.has(previous.questionId)) continue;
    artifacts.append(book, ctx.runId, "question", { ...previous, status: "rejected", businessStatus: "superseded-by-segment-rerun", supersededAt: now });
  }
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  logger.success(`per-segment assessments created for ${chunkId}: ${createdQuestions.length} questions across ${blueprints.length} segments; counterexamples dispatched after normal answers`);
  return {
    stats: { segments: blueprints.length, questions: createdQuestions.length, counterexamplePending: true },
    familyIds: blueprints.map((row) => row.familyId),
    acceptedIds: createdQuestions,
  };
}

// ---------------------------------------------------------------------------
// Node 3: counterexample question per segment (after normal question + answer).
// ---------------------------------------------------------------------------

async function segmentCounterexampleChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkId = task.payload.chunkId;
  const chunk = artifacts.readChunks(book, ctx.runId).find((row) => row.chunkId === chunkId);
  const logic = artifacts.readChunkLogic(book, ctx.runId, chunkId);
  const framework = artifacts.readBookFramework(book, ctx.runId);
  const chainSet = readSegmentChains(book, ctx.runId, chunkId);
  if (!chunk || !logic || !framework || !chainSet) throw new Error(`counterexample prerequisites missing for ${chunkId}`);
  const frameworkRole = (framework.chunkRoles || []).find((row) => row.chunkId === chunkId) || null;
  const chainBySegment = new Map(chainSet.chains.map((chain) => [chain.segmentId, chain]));
  const answers = new Map(artifacts.readAnswers(book, ctx.runId).map((row) => [row.questionId, row]));
  const logger = ctx.logger.withStage("step04-segment-counterexamples");
  const created = [];

  for (const seg of logic.segmentMap) {
    const familyId = `${chunkId}::${seg.segmentId}`;
    const normalQuestionId = `${familyId}::qa`;
    const normalQuestion = artifacts.readQuestions(book, ctx.runId).find((row) => row.questionId === normalQuestionId && row.status === "accepted");
    const normalAnswer = answers.get(normalQuestionId);
    if (!normalQuestion) throw new Error(`normal question missing for counterexample: ${normalQuestionId}`);
    if (!normalAnswer || normalAnswer.status !== "accepted") throw new Error(`accepted normal answer missing for counterexample: ${normalQuestionId}`);
    const chain = chainBySegment.get(seg.segmentId);
    const generated = await generateSegmentItem(ctx, {
      kind: "counterexample",
      logic,
      seg,
      chunk,
      chain,
      extra: { normal_question: normalQuestion.question, normal_answer: normalAnswer.answer },
    });
    const record = segmentQuestionRecord({
      book,
      chunk,
      framework,
      role: frameworkRole,
      logic,
      seg,
      chain,
      kind: "counterexample",
      item: generated.item,
    });
    artifacts.append(book, ctx.runId, "question", record);
    addQuestionDownstreamTasks(ctx, task.id, record, book.id);
    const previousBlueprint = artifacts.readQuestionFamily(book, ctx.runId, familyId);
    artifacts.append(book, ctx.runId, "questionFamily", {
      ...(previousBlueprint || {
        familyId,
        id: familyId,
        schemaVersion: "segment-assessment-set-v1",
        bookId: book.id,
        chunkId,
        chunkTitle: chunk.title,
        segmentId: seg.segmentId,
      }),
      forms: { ...(previousBlueprint?.forms || {}), counterexample: generated.item },
      audits: { ...(previousBlueprint?.audits || {}), counterexample: generated.audit },
      counterexampleBase: { normalQuestionId, normalAnswerAccepted: true },
      status: "accepted",
      createdAt: new Date().toISOString(),
    });
    created.push(record.questionId);
    logger.success(`counterexample accepted for ${familyId} (downstream answer + detection + thinking dispatched)`);
  }
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  return { stats: { counterexamples: created.length }, acceptedIds: created };
}

module.exports = {
  segmentChainsChunk,
  runSegmentAssessments,
  segmentCounterexampleChunk,
  readSegmentChains,
  normalizeSegmentChain,
  normalizeNormalQuestion,
  normalizeCounterexample,
  normalizeObjectiveItem,
  objectiveAnswerRecord,
  objectiveAnswerText,
  chainBrief,
  segmentQuestionRecord,
};

"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("./artifacts");
const { validateArtifact, validateHard } = require("../services/validation");
const { estimateTokens } = require("../services/llm");
const { ensureDir, writeJsonlAtomic, appendJsonl, safeFilename } = require("../services/store");
const { stepFile } = require("../paths");
const { TASK_IDS } = require("../engine/task-types");
const { validationAttempts } = require("../services/retry-policy");
const { answerTypeDirective, BASIC_ANSWER_MAX_CHARS, BASIC_THINKING_MAX_CHARS } = require("../../core/common/question-budget");

function questionById(ctx, space, questionId) {
  return artifacts.readQuestions(space, ctx.runId).find((q) => q.questionId === questionId);
}

function sourceTextForQuestion(question) {
  const parts = [];
  if (question.questionType === "cross") {
    parts.push(`# Chunk A: ${question.chunkTitleA || question.chunkAId}`);
    for (const p of question.sourceParagraphsA || []) parts.push(p.text);
    parts.push("", `# Chunk B: ${question.chunkTitleB || question.chunkBId}`);
    for (const p of question.sourceParagraphsB || []) parts.push(p.text);
    if (question.crossKnowledgeProposition) {
      parts.push("", `# Cross-chunk integrated knowledge`, question.crossKnowledgeProposition);
    }
  } else {
    parts.push(`# Chunk: ${question.chunkTitle || question.chunkId}`);
    if (question.knowledgeTargets && question.knowledgeTargets[0]) {
      parts.push(`Knowledge point: ${question.knowledgeTargets[0].proposition}`);
    }
    if (question.logicContext) parts.push(question.logicContext);
    for (const p of question.sourceParagraphs || []) parts.push(p.text);
  }
  return parts.filter((x) => x !== undefined).join("\n\n");
}

function countSentences(text) {
  let s = String(text || "").trim();
  if (!s) return 0;
  s = s.replace(/(\b(?:e\.g|i\.e|et\s+al|Dr|Mr|Mrs|Ms|Prof|Fig|Eq|No|vs|cf|approx|ca|resp)\.)/gi, (m) => m.replace(/\./g, "\u0000"));
  s = s.replace(/(\d)\.(\d)/g, "$1\u0000$2");
  const parts = s
    .split(/[.!?]+(?=\s|$)/)
    .map((x) => x.replace(/\u0000/g, ".").trim())
    .filter(Boolean);
  return Math.max(parts.length, 1);
}

function basicQuestionStats(question) {
  const text = String(question.question || "");
  return {
    questionChars: text.length,
    questionTokensEstimated: estimateTokens(text, {}),
    questionSentences: countSentences(text),
    questionType: question.questionType,
    bookId: question.bookId,
    chunkId: question.chunkId || null,
    chunkPair: question.chunkAId ? [question.chunkAId, question.chunkBId] : null,
  };
}

function validateClassification(raw, ctx) {
  const tree = Array.isArray(ctx.taxonomy && ctx.taxonomy.tree) ? ctx.taxonomy.tree : [];
  const l1Map = new Map(tree.map((n) => [String(n.label), n]));
  const ctLabels = new Set(
    (ctx.contentTypes && Array.isArray(ctx.contentTypes.types) ? ctx.contentTypes.types : []).map((t) => String(t.label))
  );
  const maxTop = Math.max(1, Number(ctx.config.taxonomy?.maxTopLevelSubjects) || 2);
  const maxSecond = Math.max(1, Number(ctx.config.taxonomy?.maxSecondLevelSubjects) || 2);
  const fallback = ctx.prompts.qaStatsTaxonomy.fallbackLabelOf(ctx.taxonomy) || (tree[0] && tree[0].label) || null;
  const rawSubjects = Array.isArray(raw.subjects) ? raw.subjects : raw.subject ? [raw.subject] : [];
  const out = [];
  const seenL1 = new Set();
  for (const item of rawSubjects) {
    if (!item || typeof item !== "object") continue;
    const l1 = String(item.l1 || item.label || "").trim();
    const node = l1Map.get(l1);
    if (!node) continue;
    if (seenL1.has(l1)) continue;
    seenL1.add(l1);
    const childLabels = new Set((node.children || []).map((c) => String(c.label)));
    const rawL2 = Array.isArray(item.l2s) ? item.l2s : Array.isArray(item.l2) ? item.l2 : [];
    const l2s = [];
    for (const candidate of rawL2) {
      const label = String(candidate || "").trim();
      if (label && childLabels.has(label) && !l2s.includes(label)) l2s.push(label);
      if (l2s.length >= maxSecond) break;
    }
    out.push({ l1, l2s });
    if (out.length >= maxTop) break;
  }
  if (!out.length && fallback) out.push({ l1: fallback, l2s: [] });
  return {
    subjects: out,
    contentType: ctLabels.has(String(raw.contentType || "")) ? String(raw.contentType) : null,
    confidence: Number.isFinite(Number(raw.confidence)) ? Math.max(0, Math.min(1, Number(raw.confidence))) : null,
    reason: String(raw.reason || ""),
    taxonomyVersion: ctx.taxonomy?.version || null,
    contentTypesVersion: ctx.contentTypes?.version || null,
  };
}

async function classifyQuestion(task, ctx) {
  const { questionId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const question = questionById(ctx, space, questionId);
  if (!question) throw new Error(`Question not found for classification: ${questionId}`);
  if (!["accepted", "completed"].includes(question.status)) {
    const error = new Error(`Question ${questionId} is ${question.status}; classification requires accepted/completed.`);
    error.retryable = false;
    throw error;
  }
  const prompt = ctx.prompts.newPrompt("classification", {
    taxonomy: JSON.stringify(ctx.taxonomy, null, 1),
    content_types: JSON.stringify(ctx.contentTypes || {}, null, 1),
    payload: JSON.stringify(
      {
        id: questionId,
        question: question.question,
        question_type: question.questionType,
        source_excerpt: (question.questionType === "cross"
          ? [...(question.sourceParagraphsA || []), ...(question.sourceParagraphsB || [])]
          : question.sourceParagraphs || []
        )
          .map((p) => p.text)
          .join("\n\n")
          .slice(0, 6000),
      },
      null,
      1
    ),
  });
  let raw = null;
  let parsed = null;
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      raw = await ctx.llm.call({
        role: "disciplineClassification",
        prompt,
        meta: { artifact: "question-classification", questionId, attempt },
      });
      parsed = ctx.prompts.extractJson(raw);
      if (parsed && typeof parsed === "object") break;
      lastError = new Error("classification returned invalid JSON");
    } catch (error) {
      lastError = error;
    }
  }
  if (!parsed) throw lastError || new Error("classification failed");
  const classification = validateClassification(parsed, ctx);
  const updated = {
    ...question,
    classification,
    questionStats: basicQuestionStats(question),
    classificationStatus: "completed",
  };
  artifacts.append(space, ctx.runId, question.questionType === "cross" ? "crossQuestion" : "question", updated);
  ctx.outputs?.overview?.refreshForQuestion(updated);
  ctx.outputs?.stats?.refreshSpace(spaceId);
  ctx.outputs?.stats?.refreshOverall();
  return { stats: { subjects: classification.subjects.length } };
}

function qaSettingsFor(ctx) {
  return {
    force: false,
    models: {
      primary: modelConfigForAnswer(ctx, "answerGeneration"),
      judge: modelConfigForAnswer(ctx, "answerValidation"),
    },
    pipeline: {
      extract: { enabled: true, modelKey: "primary" },
      enhance: { enabled: true, modelKey: "primary" },
      answerGen: { enabled: true, modelKey: "primary", concurrency: 1 },
      correct: { enabled: true, modelKey: "primary" },
      answerCheck: { enabled: false, modelKey: "judge", threshold: 3, batchSize: 1 },
      compare: { enabled: false, modelKey: "judge", limit: 0 },
    },
  };
}

function modelConfigForAnswer(ctx, role) {
  const m = ctx.resolver.getRoleModel(role);
  return {
    key: m.key,
    endpoint: m.endpoint,
    apiKey: m.apiKey,
    modelId: m.modelId || m.modelName,
    modelName: m.modelName,
    temperature: m.temperature,
    maxTokens: m.maxOutputTokens || m.maxTokens,
    reasoningId: m.reasoningId || "",
  };
}

function stage2PremiseIssues(result) {
  const stage2 = result && result.stages && result.stages.stage_2;
  const output = stage2 && stage2.output;
  return output && Array.isArray(output.question_premise_issues) ? output.question_premise_issues : [];
}

async function evaluateCounterexampleAnswer(ctx, question, sourceText, answer, pipelineResult, logger) {
  const premiseIssues = stage2PremiseIssues(pipelineResult);
  const evaluation = {
    expected: question.counterexample,
    detectedAtStage2: premiseIssues.length > 0,
    stage2PremiseIssues: premiseIssues,
    detectedInAnswer: null,
    evidence: "",
    reason: "",
    judgeError: null,
    evaluatedAt: new Date().toISOString(),
  };
  try {
    const raw = await ctx.llm.call({
      role: "answerValidation",
      prompt: ctx.prompts.counterexampleAnswerCheck({
        question: question.question,
        text: sourceText,
        answer,
        counterexample: JSON.stringify(question.counterexample, null, 1),
      }),
      meta: {
        artifact: "counterexample-answer-check",
        questionId: question.questionId,
      },
    });
    const parsed = ctx.prompts.extractJson(raw);
    const judge = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!judge || typeof judge.detected !== "boolean") {
      throw new Error("counterexample answer judge returned invalid JSON");
    }
    evaluation.detectedInAnswer = judge.detected === true;
    evaluation.evidence = String(judge.identified_error || judge.evidence || "").trim();
    evaluation.reason = String(judge.reason || "").trim();
  } catch (error) {
    evaluation.judgeError = error.message;
    logger.warn(`counterexample answer detection judge failed for ${question.questionId}: ${error.message}`);
  }
  if (evaluation.detectedInAnswer !== null) {
    logger.info(
      `counterexample answer detection for ${question.questionId}: ${evaluation.detectedInAnswer ? "detected" : "not detected"}`
    );
  }
  return evaluation;
}

async function repairCounterexampleAnswer(ctx, question, sourceText, independentAnswer, logger) {
  const attemptsMax = Math.max(1, Math.min(2, validationAttempts(ctx, "answer")));
  let candidate = "";
  let lastIssues = [];
  for (let attempt = 1; attempt <= attemptsMax; attempt++) {
    const repaired = await ctx.llm.call({
      role: "answerGeneration",
      prompt: ctx.prompts.newPrompt("counterexample-answer-repair", {
        question: question.question,
        answer: independentAnswer,
        counterexample: JSON.stringify(question.counterexample, null, 1),
        source: sourceText,
        previous_issues: lastIssues.join("; "),
      }),
      meta: { artifact: "counterexample-answer-repair", questionId: question.questionId, attempt },
    });
    candidate = String(repaired || "").trim();
    if (!candidate) {
      lastIssues = ["corrective answer is empty"];
      continue;
    }
    const validation = await validateArtifact("answer", { question: question.question, answer: candidate }, ctx, {
      attempt,
      llmChecks: [
        {
          name: "answer-format",
          role: "answerValidation",
          parse: (raw) => ctx.prompts.extractJson(raw),
          prompt: () =>
            ctx.prompts.newPrompt("answer-format", {
              payload: JSON.stringify({ question: question.question, answer: candidate, source: sourceText, question_type: question.questionType }, null, 1),
            }),
        },
      ],
    });
    if (validation.passed) return candidate;
    lastIssues = validation.issues || [];
    logger.warn(`counterexample corrective answer validation failed (attempt ${attempt}): ${lastIssues.join("; ")}`);
  }
  throw new Error(`Counterexample corrective answer failed validation for ${question.questionId}: ${lastIssues.join("; ")}`);
}

async function answerQuestion(task, ctx) {
  const { questionId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const logger = ctx.logger.withStage("step07-answer");
  const question = questionById(ctx, space, questionId);
  if (!question) throw new Error(`Question not found for answer generation: ${questionId}`);
  if (!["accepted", "completed"].includes(question.status)) {
    const error = new Error(`Question ${questionId} is ${question.status}; answer generation requires accepted/completed.`);
    error.retryable = false;
    throw error;
  }
  const sourceText = sourceTextForQuestion(question);
  const qaPipeline = ctx.qaPipeline || (ctx.qaPipeline = require("../../core/answers/server/pipeline.js"));
  const settings = qaSettingsFor(ctx);
  const tokens = qaPipeline.createTokenTracker();
  let result;
  try {
    result = await qaPipeline.runAnswerPipeline({
      question: question.question,
      text: sourceText,
      existing: null,
      settings,
      tokens,
      log: (line) => logger.info(String(line)),
      stop: { stopped: false },
      questionType: question.questionType,
    });
  } catch (error) {
    throw new Error(`q-a answer pipeline failed: ${error.message}`);
  }
  const incompleteStages = ["stage_1", "stage_2", "stage_3", "stage_4"].filter(
    (k) => !result.stages || !result.stages[k] || result.stages[k].status !== "completed"
  );
  if (incompleteStages.length || !result.answer) {
    throw new Error(`q-a answer pipeline incomplete: ${incompleteStages.join(", ") || "empty answer"}`);
  }
  let answer = String(result.answer);
  const record = {
    questionId,
    id: questionId,
    spaceId,
    bookId: question.canonicalBookId || question.bookId,
    canonicalSpaceId: question.canonicalSpaceId || spaceId,
    canonicalBookId: question.canonicalBookId || question.bookId,
    bookIds: question.bookIds || [question.bookId],
    question: question.question,
    questionType: question.questionType,
    counterexample: question.counterexample || null,
    counterexampleEvaluation: null,
    answer,
    answer_pipeline: result.stages,
    draft: result.draft || null,
    references: [],
    eval: null,
    qCheck: question.qCheck || null,
    finishReason: result.finishReason || null,
    model: settings.models.primary.modelName || settings.models.primary.modelId,
    status: "pending",
    businessStatus: "generated",
    createdAt: new Date().toISOString(),
  };
  const attemptsMax = validationAttempts(ctx, "answer");
  let accepted = false;
  for (let attempt = 1; attempt <= attemptsMax; attempt++) {
    const validation = await validateArtifact("answer", record, ctx, {
      attempt,
      llmChecks: [
        {
          name: "answer-check",
          role: "answerValidation",
          parse: (raw) => ctx.prompts.extractJson(raw),
          prompt: () => ctx.prompts.answerCheck({ question: question.question, text: sourceText, answer }),
        },
        {
          name: "answer-format",
          role: "answerValidation",
          parse: (raw) => ctx.prompts.extractJson(raw),
          prompt: () =>
            ctx.prompts.newPrompt("answer-format", {
              payload: JSON.stringify({
                question: question.question,
                answer,
                source: sourceText,
                question_type: question.questionType,
                max_answer_chars: question.questionType === "basic" ? BASIC_ANSWER_MAX_CHARS : null,
              }, null, 1),
            }),
        },
      ],
    });
    const attemptRecord = {
      ...record,
      answer,
      validation,
      attempt,
      status: validation.passed ? "accepted" : "invalid",
      businessStatus: validation.passed ? "accepted" : "validation-failed",
    };
    appendJsonl(stepFile(space, "answer", ctx.runId, "answer-attempts.jsonl"), attemptRecord);
    if (validation.passed) {
      record.answer = answer;
      record.validation = validation;
      record.status = "accepted";
      record.businessStatus = "accepted";
      record.attempt = attempt;
      accepted = true;
      break;
    }
    if (attempt === attemptsMax) break;
    // Repair only when validation failed. Preserve q-a's stage history and record the original stage-4 output.
    const repairPrompt = ctx.prompts.newPrompt("answer-repair", {
      question: question.question,
      source: sourceText,
      answer,
      issues: (validation.issues || []).join("\n- "),
      question_type_directive: answerTypeDirective(question.questionType),
    });
    const repaired = await ctx.llm.call({
      role: "answerGeneration",
      prompt: repairPrompt,
      meta: { artifact: "answer-repair", questionId, attempt },
    });
    const revised = String(repaired || "").trim();
    if (!revised) {
      appendJsonl(stepFile(space, "answer", ctx.runId, "answer-attempts.jsonl"), {
        questionId,
        spaceId,
        attempt,
        status: "repair-empty",
      });
      continue;
    }
    if (record.answer_pipeline?.stage_4) {
      record.answer_pipeline.stage_4.originalOutput =
        record.answer_pipeline.stage_4.originalOutput || record.answer_pipeline.stage_4.output;
      record.answer_pipeline.stage_4.output = revised;
      record.answer_pipeline.stage_4.status = "completed";
      record.answer_pipeline.stage_4.formatRepair = {
        attempt,
        issues: validation.issues || [],
        at: new Date().toISOString(),
      };
    }
    answer = revised;
    record.answer = answer;
  }
  if (!accepted) {
    throw new Error(`Answer validation failed after ${attemptsMax} attempts for ${questionId}`);
  }
  if (record.counterexample) {
    record.counterexampleEvaluation = await evaluateCounterexampleAnswer(
      ctx,
      question,
      sourceText,
      record.answer,
      result,
      logger
    );
    // The final counterexample answer must rigorously identify and correct the
    // hidden false premise. If the independent answer missed it, produce a
    // corrective answer (keeping the independent one for evaluation) and
    // re-validate its format/leakage before accepting.
    if (record.counterexampleEvaluation.detectedInAnswer === false) {
      const repaired = await repairCounterexampleAnswer(ctx, question, sourceText, record.answer, logger);
      record.independentAnswer = record.answer;
      record.answer = repaired;
      record.counterexampleEvaluation.correctiveRepair = { applied: true, at: new Date().toISOString() };
      if (record.answer_pipeline?.stage_4) {
        record.answer_pipeline.stage_4.correctiveOutput = repaired;
      }
      logger.success(`counterexample corrective answer applied for ${questionId}`);
    } else {
      record.counterexampleEvaluation.correctiveRepair = { applied: false };
    }
  }
  artifacts.append(space, ctx.runId, "answer", record);
  ctx.tasks.add({
    id: TASK_IDS.thinkingQuestion(questionId),
    type: "thinkingQuestion",
    bookId: record.canonicalBookId,
    spaceId: record.canonicalSpaceId,
    payload: {
      questionId,
      spaceId: record.canonicalSpaceId,
      bookId: record.canonicalBookId,
    },
    deps: [task.id],
    depPolicy: "all_success",
  });
  ctx.outputs?.overview?.refreshForQuestion(question);
  ctx.outputs?.stats?.refreshSpace(spaceId);
  ctx.outputs?.stats?.refreshOverall();
  logger.success(`answer accepted for ${questionId}`);
  return { stats: { attempts: record.attempt || attemptsMax } };
}

function qaRSettings(ctx, questionType) {
  const gen = modelConfigForAnswer(ctx, "thinkingGeneration");
  const val = modelConfigForAnswer(ctx, "thinkingValidation");
  return {
    models: { primary: gen, judge: val },
    force: true,
    questionLimit: 0,
    questionType: questionType || "",
    pipeline: {
      thinkingPrepare: { enabled: true, modelKey: "primary" },
      thinkingGenerate: { enabled: true, modelKey: "primary", concurrency: 1 },
      thinkingValidate: { enabled: true, modelKey: "judge" },
    },
  };
}

async function thinkingQuestion(task, ctx) {
  const { questionId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const logger = ctx.logger.withStage("step08-thinking");
  const question = questionById(ctx, space, questionId);
  const answer = artifacts.readAnswers(space, ctx.runId).find((a) => a.questionId === questionId);
  if (!question || !answer) throw new Error(`Question or answer missing for thinking: ${questionId}`);
  if (answer.status !== "accepted") throw new Error(`Answer is not accepted for thinking: ${questionId}`);
  const qaR = ctx.qaR || (ctx.qaR = require("../../core/thinking/server/pipeline.js"));
  const sourceText = sourceTextForQuestion(question);
  const stem = safeFilename(questionId);
  const settings = qaRSettings(ctx, question.questionType);
  const attemptsMax = validationAttempts(ctx, "thinking");
  let accepted = null;
  for (let attempt = 1; attempt <= attemptsMax; attempt++) {
    const attemptDir = ensureDir(path.join(ctx.runDir, "tmp", "thinking", stem, `attempt-${attempt}`));
    const qaPath = path.join(attemptDir, `${stem}-qa.jsonl`);
    const qPath = path.join(attemptDir, `${stem}-q.jsonl`);
    writeJsonlAtomic(qaPath, [
      {
        id: questionId,
        question: question.question,
        answer: answer.answer,
        label: question.label || "",
        gaPair: question.gaPair || "",
        track: "non-math",
        chunkIndex: question.chunkIndex ?? 0,
        chunkName: question.chunkTitle || "",
        model: answer.model || "",
        answer_pipeline: answer.answer_pipeline || null,
        selfCheck: null,
        references: answer.references || [],
      },
    ]);
    writeJsonlAtomic(qPath, [{ id: questionId, chunkContent: sourceText }]);
    let result;
    try {
      result = await qaR.processFile({
        entry: {
          stem,
          qaPath,
          qFile: qPath,
          outDir: attemptDir,
          questionLimit: 0,
        },
        settings,
        log: (line) => logger.info(String(line)),
        stop: { stopped: false },
      });
    } catch (error) {
      appendJsonl(stepFile(space, "thinkingValidation", ctx.runId, "thinking-attempts.jsonl"), {
        questionId,
        spaceId,
        attempt,
        status: "qa-r-failed",
        error: error.message,
      });
      if (attempt === attemptsMax) break;
      continue;
    }
    const outFile = result.outFile || path.join(attemptDir, `${stem}-qa-r.jsonl`);
    let rows = [];
    try {
      rows = fs
        .readFileSync(outFile, "utf8")
        .split(/\r?\n/)
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l));
    } catch (error) {
      rows = [];
    }
    const row = rows.find((r) => String(r.id) === questionId) || rows[0];
    if (!row) {
      appendJsonl(stepFile(space, "thinkingValidation", ctx.runId, "thinking-attempts.jsonl"), {
        questionId,
        spaceId,
        attempt,
        status: "qa-r-no-row",
      });
      continue;
    }
    const fmt = qaR.validateThinkFormat(row.thinking);
    const candidate = {
      questionId,
      spaceId,
      bookId: answer.canonicalBookId || answer.bookId,
      question: question.question,
      questionType: question.questionType,
      answer: answer.answer,
      thinkingPlan: row.thinkingPlan || null,
      thinkingDraft: row.thinkingDraft || "",
      thinkingValidation: row.thinkingValidation || null,
      thinking: row.thinking || "",
    };
    const hard = await validateArtifact("thinking", candidate, ctx, {
      llmChecks: [
        {
          name: "thinking-format",
          role: "thinkingValidation",
          parse: (raw) => ctx.prompts.extractJson(raw),
          prompt: () =>
            ctx.prompts.newPrompt("thinking-format", {
              payload: JSON.stringify({
                question: question.question,
                answer: answer.answer,
                thinking: candidate.thinking,
                source: sourceText,
              }, null, 1),
            }),
        },
      ],
    });
    const qaRValid = row.thinkingValidation && typeof row.thinkingValidation.valid === "boolean" ? row.thinkingValidation.valid : null;
    const pass = hard.passed && fmt.valid && qaRValid !== false;
    const validationRecord = {
      questionId,
      spaceId,
      attempt,
      hardCheck: hard,
      qaRFormatCheck: fmt,
      qaRValidation: row.thinkingValidation || null,
      passed: pass,
      status: pass ? "accepted" : "invalid",
      at: new Date().toISOString(),
    };
    appendJsonl(stepFile(space, "thinkingValidation", ctx.runId, "thinking-validation.jsonl"), validationRecord);
    appendJsonl(stepFile(space, "thinkingValidation", ctx.runId, "thinking-attempts.jsonl"), validationRecord);
    if (!pass) {
      if (attempt === attemptsMax) break;
      continue;
    }
    accepted = {
      ...candidate,
      bookId: answer.canonicalBookId || answer.bookId,
      canonicalBookId: answer.canonicalBookId || answer.bookId,
      canonicalSpaceId: answer.canonicalSpaceId || spaceId,
      bookIds: answer.bookIds || [answer.bookId],
      answer_pipeline: answer.answer_pipeline || null,
      references: answer.references || [],
      thinkingValidation: row.thinkingValidation || null,
      validation: validationRecord,
      attempt,
      status: "accepted",
      businessStatus: "thinking-validated",
      createdAt: new Date().toISOString(),
    };
    artifacts.append(space, ctx.runId, "thinking", accepted);
    break;
  }
  if (!accepted) throw new Error(`Thinking generation/validation failed after ${attemptsMax} attempts for ${questionId}`);
  ctx.tasks.add({
    id: TASK_IDS.finalStatsQuestion(questionId),
    type: "finalStatsQuestion",
    bookId: accepted.canonicalBookId,
    spaceId: accepted.canonicalSpaceId,
    payload: { questionId, spaceId: accepted.canonicalSpaceId, bookId: accepted.canonicalBookId },
    deps: [TASK_IDS.classifyQuestion(questionId), task.id],
    depPolicy: "all_success",
  });
  ctx.outputs?.overview?.refreshForQuestion(question);
  logger.success(`thinking accepted for ${questionId}`);
  return { stats: { attempt: accepted.attempt || 1 } };
}

function buildFinalRecord(question, answer, thinking) {
  const answerText = String(answer.answer || "");
  const thinkingText = String(thinking.thinking || "");
  const record = {
    ...question,
    id: question.questionId,
    questionId: question.questionId,
    answer: answerText,
    answer_pipeline: answer.answer_pipeline || null,
    counterexampleEvaluation: answer.counterexampleEvaluation || null,
    references: answer.references || [],
    eval: answer.eval || null,
    qCheck: question.qCheck || answer.qCheck || null,
    finishReason: answer.finishReason || null,
    thinkingPlan: thinking.thinkingPlan || null,
    thinkingDraft: thinking.thinkingDraft || "",
    thinkingValidation: thinking.thinkingValidation || null,
    thinking: thinkingText,
    status: "completed",
    finalStatus: "completed",
    businessStatus: "completed",
    completedAt: new Date().toISOString(),
    lengthStats: {
      questionChars: String(question.question || "").length,
      questionTokensEstimated: estimateTokens(question.question || ""),
      answerChars: answerText.length,
      answerTokensEstimated: estimateTokens(answerText),
      thinkingChars: thinkingText.length,
      thinkingTokensEstimated: estimateTokens(thinkingText),
      totalQaChars: String(question.question || "").length + answerText.length + thinkingText.length,
      totalQaTokensEstimated:
        estimateTokens(question.question || "") +
        estimateTokens(answerText) +
        estimateTokens(thinkingText),
      questionSentences: countSentences(question.question || ""),
    },
  };
  return record;
}

async function finalStatsQuestion(task, ctx) {
  const { questionId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const question = questionById(ctx, space, questionId);
  const answer = artifacts.readAnswers(space, ctx.runId).find((a) => a.questionId === questionId);
  const thinking = artifacts.readThinking(space, ctx.runId).find((t) => t.questionId === questionId);
  if (!question || !answer || !thinking) {
    throw new Error(`Final statistics requires question, answer and thinking: ${questionId}`);
  }
  if (answer.status !== "accepted") throw new Error(`Final statistics requires accepted answer: ${questionId}`);
  if (thinking.status !== "accepted") throw new Error(`Final statistics requires accepted thinking: ${questionId}`);
  const final = buildFinalRecord(question, answer, thinking);
  const finalHard = validateHard("final-qa", final);
  if (!finalHard.passed) throw new Error(`Final QA format check failed for ${questionId}: ${finalHard.issues.join("; ")}`);
  artifacts.append(space, ctx.runId, "finalQA", final);
  ctx.outputs?.overview?.refreshForQuestion(final);
  ctx.outputs?.stats?.refreshSpace(spaceId);
  ctx.outputs?.stats?.refreshOverall();
  ctx.logger.withStage("step10-final").success(`final QA completed for ${questionId}`);
  return { stats: final.lengthStats };
}

module.exports = {
  classifyQuestion,
  answerQuestion,
  thinkingQuestion,
  finalStatsQuestion,
  buildFinalRecord,
  countSentences,
  sourceTextForQuestion,
  validateClassification,
};

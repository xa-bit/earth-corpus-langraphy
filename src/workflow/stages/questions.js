"use strict";

const fs = require("fs");
const path = require("path");
const { stepFile } = require("../paths");
const { appendJsonl, writeJson, readJson } = require("../services/store");
const artifacts = require("./artifacts");
const { validateArtifact } = require("../services/validation");
const { addQuestionDownstreamTasks, modelConfigFor, refreshQuestionOutputs } = require("./task-helpers");
const { TASK_IDS } = require("../engine/task-types");
const { validationAttempts } = require("../services/retry-policy");
const { formatResourceContext, loadBookResources } = require("../services/resource-store");
const { validateBasicQuestionGrounding } = require("../../core/questions/server/grounding");

function contextTextFor(knowledge, chunk, nonProseResources = []) {
  const parts = [];
  parts.push(`# Source context for a knowledge point`);
  parts.push(`Chunk title: ${chunk.title || chunk.chunkId}`);
  parts.push(`Knowledge point: ${knowledge.proposition}`);
  for (const p of knowledge.sourceParagraphs || []) {
    parts.push(p.text);
  }
  const prose = parts.join("\n\n");
  // Figures/tables live in a sidecar resource store. Only when the prose cites
  // such a resource do we retrieve its caption/table body for QA generation.
  const retrieved = nonProseResources.length ? formatResourceContext(nonProseResources, prose) : "";
  return retrieved ? `${prose}\n\n${retrieved}` : prose;
}

function isReadingNotesKnowledge(knowledge) {
  return Boolean(knowledge && (knowledge.extractionStyle === "reading_notes" || knowledge.noteVersion === "concept-notes-v2" || (Array.isArray(knowledge.learnings) && knowledge.learnings.length)));
}

function inventoryFor(knowledge) {
  if (isReadingNotesKnowledge(knowledge)) {
    return JSON.stringify(
      [
        {
          node_id: knowledge.knowledgeId,
          title: knowledge.noteTitle || "",
          passage_summary: knowledge.passageSummary || "",
          learnings: Array.isArray(knowledge.learnings) ? knowledge.learnings : [],
          key_concepts: Array.isArray(knowledge.keyEntities) ? knowledge.keyEntities : [],
          note_text: knowledge.proposition,
          source_evidence: Array.isArray(knowledge.sourceEvidence) ? knowledge.sourceEvidence : [],
          knowledge_type: knowledge.knowledgeType,
        },
      ],
      null,
      1
    );
  }
  return JSON.stringify(
    [
      {
        node_id: knowledge.knowledgeId,
        proposition: knowledge.proposition,
        knowledge_type: knowledge.knowledgeType,
      },
    ],
    null,
    1
  );
}

function basicPlansFor(knowledge, ctx) {
  const slots = ctx.prompts.qBasicPlans.buildBasicQuestionPlans(knowledge);
  const limit = Number(ctx.config.question?.basicMaxPlans);
  const selected = Number.isFinite(limit) && limit > 0 ? slots.slice(0, limit) : slots;
  return selected.map((slot) => ({
    plan_id: `${knowledge.knowledgeId}::plan:basic:${slot.slotIdx}`,
    node_id: knowledge.knowledgeId,
    concept: slot.concept,
    proposition: knowledge.proposition,
    slotIdx: slot.slotIdx,
  }));
}

function singlePlansFor(knowledge, ctx) {
  if (isReadingNotesKnowledge(knowledge)) {
    const learnings = (Array.isArray(knowledge.learnings) ? knowledge.learnings : []).map((x) => String(x || "").trim()).filter(Boolean).slice(0, 5);
    const rawMax = Number(ctx.config.question?.singleMaxPlans);
    const maxPlans = Number.isFinite(rawMax) && rawMax > 0 ? Math.max(1, Math.min(5, Math.floor(rawMax))) : 1;
    const noteScope = [knowledge.noteTitle, knowledge.passageSummary].filter(Boolean).join(" — ") || knowledge.proposition;
    if (maxPlans === 1) {
      // Default note workflow: one integrated advanced question per conceptual
      // note, covering its learning objectives as one coherent understanding
      // target (not one atomized question per bullet). Set singleMaxPlans > 1
      // to generate one question per learning objective instead.
      return [{
        plan_id: `${knowledge.knowledgeId}::plan:learning:integrated`,
        node_id: knowledge.knowledgeId,
        disposition: knowledge.valueCheck?.disposition || "eligible",
        proposition: noteScope,
        learningObjective: learnings.join("；"),
        learningObjectives: learnings,
        integrated: true,
        learningIndex: null,
        noteTitle: knowledge.noteTitle || "",
        noteSummary: knowledge.passageSummary || "",
        slotIdx: null,
      }];
    }
    return learnings.slice(0, maxPlans).map((learningObjective, index) => ({
      plan_id: `${knowledge.knowledgeId}::plan:learning:${index + 1}`,
      node_id: knowledge.knowledgeId,
      disposition: knowledge.valueCheck?.disposition || "eligible",
      proposition: noteScope,
      learningObjective,
      learningIndex: index + 1,
      noteTitle: knowledge.noteTitle || "",
      noteSummary: knowledge.passageSummary || "",
      slotIdx: index + 1,
    }));
  }
  const raw = Number(ctx.config.question?.singleMaxPlans);
  const count = Number.isFinite(raw) && raw > 0 ? Math.min(5, Math.floor(raw)) : 1;
  return Array.from({ length: count }, (_, index) => ({
      plan_id: count === 1
        ? `${knowledge.knowledgeId}::plan:single`
        : `${knowledge.knowledgeId}::plan:single:${index + 1}`,
      node_id: knowledge.knowledgeId,
      disposition: knowledge.valueCheck?.disposition || "eligible",
      proposition: knowledge.proposition,
      slotIdx: count === 1 ? null : index + 1,
    }));
}

const MATH_ASPECT_DIRECTIVES = {
  mathematical_expression: "Ask the learner to state or write the mathematical expression/formula itself and what relationship it asserts. The expected answer must contain the actual equation or its precise verbal equivalent, not only a conceptual description.",
  term_meaning: "Ask about the physical meaning of individual terms or symbols in the equation.",
  derivation: "Ask how this equation or result is derived — the key logical or mathematical steps leading to it.",
  assumptions: "Ask which assumptions or approximations the derivation or the relationship relies on.",
  applicability: "Ask under which conditions the relationship or model applies, and where it fails or must not be used.",
  variable_effects: "Ask how the variables quantitatively influence the predicted result (direction and scaling of the dependence).",
  limiting_case: "Ask about the simplified form or limiting case of the relationship and what it implies physically.",
};

const MATH_ASPECTS_BY_TYPE = {
  governing_equation: ["mathematical_expression", "term_meaning", "applicability"],
  quantitative_relationship: ["mathematical_expression", "variable_effects"],
  derivation: ["derivation"],
  assumption_set: ["assumptions"],
  applicability: ["applicability"],
  limiting_case: ["limiting_case"],
  empirical_relation: ["mathematical_expression", "applicability"],
  scaling_relation: ["mathematical_expression", "variable_effects"],
  other_mathematical: ["mathematical_expression"],
};

const MATH_ASPECT_PRIORITY = ["mathematical_expression", "derivation", "applicability", "assumptions", "term_meaning", "variable_effects", "limiting_case"];

/**
 * Math-track Single plans (ported from chunks-q-factual): each math target linked to a
 * knowledge point produces aspect plans only for aspects supported by that target.
 * This is additive to the normal Single plan(s); it is not a fixed 1-question quota.
 */
function mathAspectPlansFor(knowledge, mathTargets, ctx) {
  if (ctx.config.question?.mathTrack === false) return [];
  const rawMax = Number(ctx.config.question?.mathMaxAspects);
  const maxAspects = Number.isFinite(rawMax) && rawMax > 0 ? Math.max(1, Math.min(3, Math.floor(rawMax))) : 3;
  const plans = [];
  for (const mt of mathTargets || []) {
    const equations = Array.isArray(mt.equations) ? mt.equations : [];
    const variables = Array.isArray(mt.variables) ? mt.variables : [];
    const assumptions = Array.isArray(mt.assumptions) ? mt.assumptions : [];
    const derivationSteps = Array.isArray(mt.derivationSteps) ? mt.derivationSteps : [];
    let aspects = [...(MATH_ASPECTS_BY_TYPE[mt.type] || MATH_ASPECTS_BY_TYPE.other_mathematical)];
    if (derivationSteps.length && !aspects.includes("derivation")) aspects.push("derivation");
    if (!derivationSteps.length) aspects = aspects.filter((a) => a !== "derivation");
    if (!assumptions.length) aspects = aspects.filter((a) => a !== "assumptions");
    if (!equations.length) aspects = aspects.filter((a) => a !== "term_meaning");
    if (variables.length < 2) aspects = aspects.filter((a) => a !== "variable_effects");
    if (!mt.applicability) aspects = aspects.filter((a) => a !== "applicability");
    aspects = [...new Set(aspects)].sort((a, b) => MATH_ASPECT_PRIORITY.indexOf(a) - MATH_ASPECT_PRIORITY.indexOf(b)).slice(0, maxAspects);
    for (const aspect of aspects) {
      plans.push({
        plan_id: `mt::${mt.mathTargetId}#${aspect}`,
        node_id: knowledge.knowledgeId,
        disposition: knowledge.valueCheck?.disposition || "eligible",
        proposition: knowledge.proposition,
        aspect,
        mathTargetId: mt.mathTargetId,
        sourceParagraphs: Array.isArray(mt.sourceParagraphs) ? mt.sourceParagraphs : [],
        focusDirective: `${MATH_ASPECT_DIRECTIVES[aspect]} Mathematical target [${mt.rawId || mt.mathTargetId} · ${mt.type}]: ${mt.statement}${equations.length ? " Equations: " + equations.join(" ; ") : ""}${assumptions.length ? " Assumptions: " + assumptions.join(" ; ") : ""}${derivationSteps.length ? " Derivation steps: " + derivationSteps.join(" -> ") : ""}${mt.applicability ? " Applicability: " + mt.applicability : ""}`,
      });
    }
  }
  return plans;
}

function counterexamplePlansFor(knowledge, ctx) {
  if (ctx.config.question?.counterexample === false) return [];
  const raw = Number(ctx.config.question?.counterexampleMaxPlans);
  const count = Number.isFinite(raw) ? Math.max(0, Math.min(3, Math.floor(raw))) : 1;
  return Array.from({ length: count }, (_, index) => ({
    plan_id: count === 1
      ? `${knowledge.knowledgeId}::plan:counterexample`
      : `${knowledge.knowledgeId}::plan:counterexample:${index + 1}`,
    node_id: knowledge.knowledgeId,
    disposition: knowledge.valueCheck?.disposition || "eligible",
    proposition: knowledge.proposition,
    counterexample: true,
    slotIdx: count === 1 ? null : index + 1,
  }));
}

function normalizeCounterexample(raw) {
  if (!raw || typeof raw !== "object") return null;
  const flawType = String(raw.flaw_type || raw.flawType || "false_premise").trim() || "false_premise";
  const falsePremise = String(raw.false_premise || raw.falsePremise || "").trim();
  const whyFalse = String(raw.why_false || raw.whyFalse || "").trim();
  const expectedCorrection = String(raw.expected_correction || raw.expectedCorrection || "").trim();
  if (!falsePremise || !whyFalse || !expectedCorrection) return null;
  return { flawType, falsePremise, whyFalse, expectedCorrection };
}

function counterexampleMetaLeak(question) {
  const patterns = [
    /\bcounter[-\s]?example\b/i,
    /\bfalse\s+premise\b/i,
    /\bspot\s+(the\s+)?(error|mistake)\b/i,
    /\bfind\s+(the\s+)?(error|mistake)\b/i,
    /\bidentify\s+(the\s+)?(error|mistake)\b/i,
    /\bwhich\s+(statement|claim|option|premise)\s+is\s+(false|incorrect|wrong)\b/i,
    /\bis\s+(this|the)\s+(statement|claim|question|premise)\s+(correct|true|incorrect|false)\b/i,
    /\btrue\s+or\s+false\b/i,
    /\btrick\s+question\b/i,
    /\bflawed\s+question\b/i,
    /\b(wrong|incorrect|flawed)\b/i,
    /\b(deliberately|intentionally)\s+(wrong|incorrect|false|flawed)\b/i,
  ];
  for (const pattern of patterns) {
    const match = String(question || "").match(pattern);
    if (match) return match[0];
  }
  return null;
}

function planPromptLine(plan, questionType) {
  if (questionType === "basic") {
    return {
      plan_id: plan.plan_id,
      node_id: plan.node_id,
      concept: plan.concept,
      proposition: plan.proposition,
      ...(plan.learningObjective ? { learning_objective: plan.learningObjective, learning_index: plan.learningIndex } : {}),
    };
  }
  return {
    plan_id: plan.plan_id,
    node_id: plan.node_id,
    disposition: plan.disposition || "eligible",
    proposition: plan.proposition,
    ...(plan.learningObjective ? {
      learning_objective: plan.learningObjective,
      ...(Array.isArray(plan.learningObjectives) && plan.learningObjectives.length ? { learning_objectives: plan.learningObjectives, integrated: plan.integrated === true } : {}),
      learning_index: plan.learningIndex ?? null,
      note_title: plan.noteTitle || "",
      note_summary: plan.noteSummary || "",
    } : {}),
    ...(plan.aspect ? { aspect: plan.aspect, focus: plan.focusDirective || "" } : {}),
    ...(plan.counterexample ? { counterexample: true } : {}),
  };
}

async function generateQuestion(ctx, knowledge, plan, questionType, contextText, promptText) {
  const role = questionType === "basic" ? "questionGenerationBasic" : "questionGenerationSingle";
  const isCounterexample = plan.counterexample === true;
  const promptFn = questionType === "basic"
    ? ctx.prompts.basicQuestions.bind(ctx.prompts)
    : isCounterexample
      ? ctx.prompts.counterexampleQuestions.bind(ctx.prompts)
      : ctx.prompts.singleQuestions.bind(ctx.prompts);
  const plans = [planPromptLine(plan, questionType)];
  let prompt = promptFn({
    plans: JSON.stringify(plans, null, 1),
    inventory: inventoryFor(knowledge),
    contextText,
    language: ctx.config.text?.language || "English",
  });
  if (isReadingNotesKnowledge(knowledge)) {
    const noteContext = [
      `Note title: ${knowledge.noteTitle || ""}`,
      `Holistic summary (Chinese note): ${knowledge.passageSummary || ""}`,
      `Key learnings (Chinese note): ${(knowledge.learnings || []).map((x) => `- ${x}`).join(" ")}`,
      `Source-grounded key concepts (English terms): ${(knowledge.keyEntities || []).join(", ") || "(none)"}`,
    ].join("\n");
    if (questionType === "basic") {
      prompt += `\n\n## Reading-note basic-question context\n${noteContext}\nThe note is written in Chinese, but the generated question and evidence quotes MUST be in English, matching the Source Context. The plan's concept is one of the note's source-grounded key_concepts. Ask directly what that exact concept is or means (What is/are <concept>?), add no outside term, and include one verbatim English quote from the Source Context that contains the concept itself. Do not treat the Chinese summary as a source quote.`;
    } else if (plan.learningObjective) {
      const objectives = Array.isArray(plan.learningObjectives) && plan.learningObjectives.length ? plan.learningObjectives : [plan.learningObjective];
      const targetText = objectives.length > 1
        ? `This plan integrates the note's learning objectives: ${objectives.map((x) => `"${x}"`).join("; ")}. Generate ONE coherent integrated English question that requires understanding the relationship among these objectives as a whole — not separate sub-questions, not a list, and not a single-bullet trivial recall.`
        : `This plan targets ONE learning objective from the reading note: "${objectives[0]}". Generate an English self-contained scientific question that directly assesses this learning objective (understanding/mechanism/why/relationship/condition/application as stated), not trivial recall of the note wording.`;
      prompt += `\n\n## Reading-note learning-objective context\n${noteContext}\n${targetText} Use the holistic note and Source Context only to delimit scope; the Source Context is the factual authority. Do not invent terminology absent from the Source Context, and do not simply ask what the passage says. Include verbatim English evidence quotes from the Source Context that support the answer.`;
    } else {
      prompt += `\n\n## Reading-note context\n${noteContext}\nThe source-grounded mathematical target in the plan drives this question; write it in English and ground equations/variables/conditions in the Source Context. The Chinese note is scope context only, never a quote source.`;
    }
  }
  if (promptText) prompt += `\n\n## Retry feedback\n${promptText}\nGenerate a corrected question for the supplied plan only. Do not change other plans.\n`;
  const raw = await ctx.llm.call({
    role,
    prompt,
    meta: {
      artifact: "question-generation",
      questionType,
      planId: plan.plan_id,
      knowledgeId: knowledge.knowledgeId,
    },
  });
  const parsed = ctx.prompts.extractJson(raw);
  const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.questions) ? parsed.questions : null;
  if (!list) throw new Error("question generation did not return a JSON array");
  const item = list.find((x) => x && String(x.plan_id || x.planId || "") === plan.plan_id);
  if (!item || !String(item.question || "").trim()) throw new Error(`question generation did not return a question for plan ${plan.plan_id}`);
  const counterexample = isCounterexample ? normalizeCounterexample(item.counterexample) : null;
  if (isCounterexample && !counterexample) {
    throw new Error(`question generation did not return a valid counterexample annotation for plan ${plan.plan_id}`);
  }
  const metaLeak = isCounterexample ? counterexampleMetaLeak(item.question) : null;
  if (metaLeak) {
    throw new Error(`counterexample question text reveals its role: "${metaLeak}"`);
  }
  return {
    question: String(item.question).trim(),
    counterexample,
    evidenceQuotes: (Array.isArray(item.evidence_quotes) ? item.evidence_quotes : Array.isArray(item.evidenceQuotes) ? item.evidenceQuotes : [])
      .map((x) => String(x || "").trim())
      .filter(Boolean)
      .slice(0, 4),
  };
}

function questionRecord({ knowledge, chunk, plan, questionType, question, evidenceQuotes, counterexample, attempt, basePlanId, book }) {
  const sourceParagraphs = (plan.mathTargetId && Array.isArray(plan.sourceParagraphs) && plan.sourceParagraphs.length
    ? plan.sourceParagraphs
    : knowledge.sourceParagraphs || []);
  const record = {
    questionId: `${basePlanId}::a${attempt}`,
    id: `${basePlanId}::a${attempt}`,
    planId: basePlanId,
    questionType,
    generationType: counterexample ? "individual_counterexample" : questionType === "basic" ? "individual_basic" : "individual",
    question,
    evidenceQuotes,
    label: "",
    gaPair: questionType === "basic" ? "basic" : "descriptive",
    questionLevel: questionType === "basic" ? "basic" : "advanced",
    scope: "single_document",
    bookId: book.id,
    canonicalBookId: book.id,
    canonicalSpaceId: book.id,
    bookIds: [book.id],
    chunkId: chunk.chunkId,
    chunkIndex: chunk.order,
    chunkTitle: chunk.title || null,
    knowledgeId: knowledge.knowledgeId,
    knowledgeTargets: [{
      knowledgeId: knowledge.knowledgeId,
      proposition: isReadingNotesKnowledge(knowledge)
        ? [
            knowledge.noteTitle ? `标题：${knowledge.noteTitle}` : "",
            knowledge.passageSummary ? `这段话讲了什么：${knowledge.passageSummary}` : "",
            (knowledge.learnings || []).length ? `可以学到什么：${knowledge.learnings.join("；")}` : "",
            (knowledge.keyEntities || []).length ? `原文关键概念（英文）：${knowledge.keyEntities.join("、")}` : "",
          ].filter(Boolean).join("；")
        : knowledge.proposition,
    }],
    ...(isReadingNotesKnowledge(knowledge) ? {
      noteTitle: knowledge.noteTitle || null,
      noteSummary: knowledge.passageSummary || null,
      learnings: Array.isArray(knowledge.learnings) ? knowledge.learnings : [],
      groundedConcepts: Array.isArray(knowledge.keyEntities) ? knowledge.keyEntities : [],
      noteLearningObjective: plan.learningObjective || null,
    } : {}),
    sourceParagraphs: sourceParagraphs.map((p) => ({
      paragraphId: p.paragraphId,
      text: p.text,
      startOffset: p.startOffset,
      endOffset: p.endOffset,
    })),
    sourceContexts: [
      {
        chunkId: chunk.chunkId,
        bookId: book.id,
        chunkTitle: chunk.title || null,
        knowledgeId: knowledge.knowledgeId,
        paragraphIds: sourceParagraphs.map((p) => p.paragraphId),
      },
    ],
    track: plan.aspect ? "math" : "non-math",
    aspect: plan.aspect || null,
    mathTargetId: plan.mathTargetId || null,
    concept: plan.concept || null,
    basicConcept: plan.concept || null,
    mathTargetFocus: plan.focusDirective || null,
    counterexample: counterexample || null,
    counterexampleCheck: null,
    attempt,
    status: "pending",
    businessStatus: "generated",
    valueCheck: null,
    groundingCheck: null,
    formatCheck: null,
    dedup: null,
    classification: null,
    createdAt: new Date().toISOString(),
  };
  return record;
}

async function judgeQuestionValue(ctx, record, contextText) {
  if (ctx.config.question?.valueCheck === false) {
    return { keep: true, reason: "question value check disabled by configuration", attempt: record.attempt };
  }
  const payload = [
    {
      index: 1,
      question: record.question,
      ga: record.gaPair,
      turn: 1,
      knowledge_targets: [record.knowledgeId],
      question_type: record.questionType,
      target_concept: record.basicConcept || null,
      evidence_quotes: record.evidenceQuotes || [],
      proposition: (record.knowledgeTargets && record.knowledgeTargets[0] && record.knowledgeTargets[0].proposition) || "",
      ...(record.noteTitle ? {
        reading_note: {
          title: record.noteTitle,
          summary: record.noteSummary,
          learnings: record.learnings || [],
          grounded_key_concepts: record.groundedConcepts || [],
          learning_objective: record.noteLearningObjective || null,
        },
      } : {}),
      ...(record.mathTargetFocus ? { math_target_focus: record.mathTargetFocus } : {}),
      context_excerpt: String(contextText || "").slice(0, 12000),
    },
  ];
  const prompt = ctx.prompts.questionValue({ questions: JSON.stringify(payload, null, 1) });
  const raw = await ctx.llm.call({
    role: "questionValueJudge",
    prompt,
    meta: { artifact: "question-value", questionId: record.questionId, questionType: record.questionType },
  });
  const parsed = ctx.prompts.extractJson(raw);
  if (!Array.isArray(parsed)) throw new Error("question value judge did not return an array");
  const verdict = parsed.find((x) => Number(x.index) === 1) || parsed[0];
  if (!verdict || typeof verdict.keep !== "boolean") throw new Error("question value judge response lacks keep");
  return {
    keep: verdict.keep === true,
    reason: String(verdict.reason || ""),
    attempt: record.attempt,
  };
}

async function judgeCounterexampleQuestion(ctx, record, contextText) {
  if (ctx.config.question?.counterexampleCheck === false) {
    return { keep: true, reason: "counterexample construction check disabled by configuration", attempt: record.attempt };
  }
  const payload = [
    {
      index: 1,
      plan_id: record.planId,
      question: record.question,
      counterexample: record.counterexample,
      context_excerpt: String(contextText || "").slice(0, 6000),
    },
  ];
  const prompt = ctx.prompts.questionCounterexampleCheck({
    questions: JSON.stringify(payload, null, 1),
  });
  const raw = await ctx.llm.call({
    role: "questionValueJudge",
    prompt,
    cache: false,
    meta: {
      artifact: "question-counterexample-check",
      questionId: record.questionId,
      questionType: record.questionType,
    },
  });
  const parsed = ctx.prompts.extractJson(raw);
  const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.questions) ? parsed.questions : null;
  if (!list) throw new Error("counterexample question auditor did not return an array");
  const verdict = list.find((x) => Number(x.index) === 1) || list[0];
  if (!verdict || typeof verdict.keep !== "boolean") {
    throw new Error("counterexample question auditor response lacks keep");
  }
  return {
    keep: verdict.keep === true,
    reason: String(verdict.reason || ""),
    attempt: record.attempt,
  };
}

async function validateQuestionFormat(ctx, record, contextText) {
  const artifactType = record.questionType === "basic" ? "basic-question" : "single-question";
  const llmChecks = [];
  if (ctx.config.question?.formatCheck !== false) {
    llmChecks.push({
      name: "question-format",
      role: "questionFormatJudge",
      parse: (raw) => ctx.prompts.extractJson(raw),
      prompt: (input, context) =>
        context.prompts.questionFormat({
          questions: JSON.stringify([{ index: 1, question: input.question, turn: 1 }], null, 1),
        }),
      normalize: (parsed) => {
        const item = Array.isArray(parsed) ? parsed[0] : parsed;
        if (!item || typeof item.keep !== "boolean") return { passed: false, issues: ["format validator returned invalid output"], retryable: true };
        return { passed: item.keep === true, issues: item.keep ? [] : [String(item.reason || "question independence/format check failed")], retryable: true };
      },
    });
  }
  if (ctx.config.question?.leakageCheck !== false) {
    llmChecks.push({
      name: "question-leakage",
      role: "questionFormatJudge",
      parse: (raw) => ctx.prompts.extractJson(raw),
      prompt: (input, context) =>
        context.prompts.newPrompt("question-leakage", {
          payload: JSON.stringify({ question: input.question, source: contextText }, null, 1),
        }),
    });
  }
  const result = await validateArtifact(artifactType, record, ctx, {
    attempt: record.attempt,
    llmChecks,
  });
  return result;
}

async function batchQuestionValueCheck(ctx, records, type) {
  if (!records.length) return records;
  if (ctx.config.question?.valueCheck === false) return records;
  const batchSize = Math.max(10, Number(ctx.config.questionDedup?.batchSize) || 24);
  const kept = [];
  for (let offset = 0; offset < records.length; offset += batchSize) {
    const batch = records.slice(offset, offset + batchSize);
    const payload = batch.map((r, i) => ({
      index: i + 1,
      question: r.question,
      ga: r.gaPair,
      turn: 1,
      knowledge_targets: [r.knowledgeId],
      question_type: r.questionType,
      target_concept: r.basicConcept || null,
      evidence_quotes: r.evidenceQuotes || [],
      proposition: (r.knowledgeTargets && r.knowledgeTargets[0] && r.knowledgeTargets[0].proposition) || "",
      ...(r.noteTitle ? {
        reading_note: {
          title: r.noteTitle,
          summary: r.noteSummary,
          learnings: r.learnings || [],
          grounded_key_concepts: r.groundedConcepts || [],
          learning_objective: r.noteLearningObjective || null,
        },
      } : {}),
      ...(r.mathTargetFocus ? { math_target_focus: r.mathTargetFocus } : {}),
      context_excerpt: (r.sourceParagraphs || []).map((p) => p.text).join("\n\n").slice(0, 8000),
    }));
    let verdicts;
    try {
      const raw = await ctx.llm.call({
        role: "questionValueJudge",
        prompt: ctx.prompts.questionValue({ questions: JSON.stringify(payload, null, 1) }),
        meta: { artifact: "question-batch-value", questionType: type, batchOffset: offset },
      });
      verdicts = ctx.prompts.extractJson(raw);
    } catch (error) {
      ctx.logger.warn(`batch question value check failed for ${type}; keeping all: ${error.message}`);
      kept.push(...batch);
      continue;
    }
    if (!Array.isArray(verdicts)) {
      kept.push(...batch);
      continue;
    }
    const byIndex = new Map(verdicts.map((v) => [Number(v.index), v]));
    for (let i = 0; i < batch.length; i++) {
      const rec = batch[i];
      const verdict = byIndex.get(i + 1);
      if (!verdict || verdict.keep !== false) {
        kept.push(rec);
        continue;
      }
      const updated = {
        ...rec,
        status: "rejected",
        businessStatus: "question-batch-value-rejected",
        valueCheck: { ...(rec.valueCheck || {}), final: false, reason: String(verdict.reason || "batch value check rejected"), batchCheck: true },
      };
      artifacts.append(ctx.bookSpace(rec.bookId), ctx.runId, "question", updated);
    }
  }
  return kept;
}

async function processPlan(ctx, { book, chunk, knowledge, plan, contextText, questionType, basePlanId }) {
  const attemptsMax = validationAttempts(ctx, "question");
  // A math target may draw on paragraphs beyond the source paragraph subset
  // attached to the parent reading note. Include the target's own verified
  // source paragraphs so generation and value/format judges see the same
  // authoritative material for equations, variables and conditions.
  const extraTargetTexts = plan.mathTargetId && Array.isArray(plan.sourceParagraphs)
    ? plan.sourceParagraphs.map((p) => String((p && p.text) || "").trim()).filter(Boolean)
    : [];
  const planContextText = extraTargetTexts.length
    ? [contextText, ...extraTargetTexts.filter((t) => !String(contextText || "").includes(t))].join("\n\n")
    : contextText;
  let feedback = "";
  let attempt = 0;
  let finalRecord = null;
  for (let round = 1; round <= attemptsMax; round++) {
    attempt++;
    let generated;
    try {
      generated = await generateQuestion(ctx, knowledge, plan, questionType, planContextText, feedback);
    } catch (error) {
      appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
        bookId: book.id,
        chunkId: chunk.chunkId,
        knowledgeId: knowledge.knowledgeId,
        planId: basePlanId,
        questionType,
        attempt,
        stage: "generation",
        status: "failed",
        error: error.message,
        at: new Date().toISOString(),
      });
      feedback = error.message;
      if (round === attemptsMax) return { accepted: null, stats: { generationFailures: 1 } };
      continue;
    }
    const record = questionRecord({
      knowledge,
      chunk,
      plan,
      questionType,
      question: generated.question,
      evidenceQuotes: generated.evidenceQuotes,
      counterexample: generated.counterexample,
      attempt,
      basePlanId,
      book,
    });
    // Deterministic source-grounding gate for Basic questions. This runs before
    // any LLM value/format check so a plausible outside-knowledge definition
    // cannot smuggle in a term that is absent from the source or proposition.
    if (record.questionType === "basic" && !record.counterexample) {
      const noteMode = isReadingNotesKnowledge(knowledge);
      const grounding = validateBasicQuestionGrounding({
        question: record.question,
        concept: record.basicConcept,
        evidenceQuotes: record.evidenceQuotes,
        proposition: knowledge.proposition,
        contextText: planContextText,
        allowedConcepts: noteMode ? knowledge.keyEntities || [] : null,
        noteMode,
      });
      record.groundingCheck = grounding;
      appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
        ...record,
        stage: "grounding",
        status: grounding.passed ? "passed" : "rejected",
        at: new Date().toISOString(),
      });
      if (!grounding.passed) {
        feedback = `Question failed source-grounding validation. Issues: ${grounding.issues.join("; ")}. Use only the plan's exact grounded concept "${plan.concept}" in the form "What is/are <concept>?" or "What does <concept> mean?"; add no new technical terms; include one verbatim source quote containing that exact concept.`;
        if (round === attemptsMax) {
          record.status = "invalid";
          record.businessStatus = "grounding-invalid";
          artifacts.append(book, ctx.runId, "question", record);
          return { accepted: null, stats: { invalid: 1 } };
        }
        continue;
      }
    }
    let value;
    try {
      value = record.counterexample
        ? await judgeCounterexampleQuestion(ctx, record, planContextText)
        : await judgeQuestionValue(ctx, record, planContextText);
    } catch (error) {
      appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
        bookId: book.id,
        chunkId: chunk.chunkId,
        knowledgeId: knowledge.knowledgeId,
        planId: basePlanId,
        questionType,
        attempt,
        stage: record.counterexample ? "counterexample-check" : "value",
        status: "failed",
        question: record.question,
        error: error.message,
        at: new Date().toISOString(),
      });
      feedback = `${record.counterexample ? "Counterexample construction check" : "Question value check"} failed: ${error.message}`;
      if (round === attemptsMax) return { accepted: null, stats: { generationFailures: 1 } };
      continue;
    }
    record.valueCheck = value;
    if (record.counterexample && !value.keep) {
      record.counterexampleCheck = value;
      appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
        ...record,
        stage: "counterexample-check",
        status: "invalid",
        at: new Date().toISOString(),
      });
      feedback = `Counterexample construction check failed: ${value.reason}. Redesign a normal-looking question with one clear false premise; do not reveal the error in the question.`;
      if (round === attemptsMax) {
        record.status = "invalid";
        record.businessStatus = "counterexample-invalid";
        artifacts.append(book, ctx.runId, "question", record);
        return { accepted: null, stats: { invalid: 1 } };
      }
      continue;
    }
    if (!record.counterexample && !value.keep) {
      record.status = "rejected";
      record.businessStatus = "value-rejected";
      artifacts.append(book, ctx.runId, "question", record);
      appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
        ...record,
        stage: "value",
        status: "rejected",
        at: new Date().toISOString(),
      });
      return { accepted: null, stats: { rejected: 1 } };
    }
    if (record.counterexample) record.counterexampleCheck = value;
    let format;
    try {
      format = await validateQuestionFormat(ctx, record, planContextText);
    } catch (error) {
      format = {
        passed: false,
        issues: [error.message],
        retryable: true,
        hardChecks: { passed: false, issues: [error.message] },
        llmChecks: [],
      };
    }
    record.formatCheck = format;
    appendJsonl(stepFile(book, "knowledgeQuestions", ctx.runId, "question-attempts.jsonl"), {
      ...record,
      stage: "format",
      status: format.passed ? "accepted" : "invalid",
      at: new Date().toISOString(),
    });
    finalRecord = record;
    if (format.passed) {
      record.status = "accepted";
      record.businessStatus = "accepted";
      artifacts.append(book, ctx.runId, "question", record);
      return { accepted: record, stats: { accepted: 1 } };
    }
    feedback = `Question failed format/leakage validation. Issues: ${(format.issues || []).join("; ")}. Redesign the question for the same knowledge point and plan.`;
    if (round === attemptsMax) {
      record.status = "invalid";
      record.businessStatus = "format-invalid";
      artifacts.append(book, ctx.runId, "question", record);
      return { accepted: null, stats: { invalid: 1 } };
    }
  }
  return { accepted: null, stats: { generationFailures: 1 } };
}

async function questionChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkIdValue = task.payload.chunkId;
  const logger = ctx.logger.withStage("step04-questions");
  const chunks = artifacts.readChunks(book, ctx.runId);
  const chunk = chunks.find((c) => c.chunkId === chunkIdValue);
  if (!chunk) throw new Error(`Chunk not found for question generation: ${chunkIdValue}`);
  if (chunk.previewOnly === true || chunk.processable === false) throw new Error(`Chunk ${chunkIdValue} is preview-only and must not be processed.`);
  // A chunk-scoped rerun replaces the previous accepted questions for this chunk.
  // Append explicit tombstones so older accepted attempts (which may have a different
  // attempt-numbered questionId) cannot leak into reviews, overviews or statistics.
  const supersededAt = new Date().toISOString();
  for (const previous of artifacts.readQuestions(book, ctx.runId)) {
    if (previous.questionType === "cross" || previous.chunkId !== chunkIdValue || previous.status !== "accepted") continue;
    artifacts.append(book, ctx.runId, "question", {
      ...previous,
      status: "rejected",
      businessStatus: "superseded-by-rerun",
      supersededBy: task.id,
      supersededAt,
    });
  }
  const knowledge = artifacts
    .readKnowledge(book, ctx.runId)
    .filter((k) => k.chunkId === chunkIdValue && k.status === "accepted");
  if (!knowledge.length) {
    logger.warn(`no accepted knowledge for ${chunkIdValue}; producing no questions`);
  }
  const mathTargets = artifacts
    .readMathTargets(book, ctx.runId)
    .filter((mt) => mt.chunkId === chunkIdValue && mt.status === "active");
  let nonProseResources = [];
  try {
    const cleanMeta = readJson(path.join(book.outputDir, "step 01-clean", ctx.runId, "clean.json"), null);
    if (cleanMeta && cleanMeta.resourcesPath) nonProseResources = loadBookResources(cleanMeta);
  } catch {
    nonProseResources = [];
  }
  const stats = {
    acceptedBasic: 0,
    acceptedSingle: 0,
    acceptedCounterexample: 0,
    acceptedMath: 0,
    rejected: 0,
    invalid: 0,
    generationFailures: 0,
  };
  const acceptedBasic = [];
  const acceptedSingle = [];
  const model = ctx.prompts;
  const perChunkLimit = Number(ctx.config.question?.maxQuestionsPerChunk);
  const reachedLimit = () =>
    Number.isFinite(perChunkLimit) && perChunkLimit > 0 && acceptedBasic.length + acceptedSingle.length >= perChunkLimit;
  for (const kp of knowledge) {
    if (reachedLimit()) break;
    const contextText = contextTextFor(kp, chunk, nonProseResources);
    const kpMathTargets = mathTargets.filter((mt) => mt.linkedKnowledgeId === kp.knowledgeId);
    const planGroups = [
      ...(ctx.config.question?.basic !== false ? [{ type: "basic", plans: basicPlansFor(kp, ctx) }] : []),
      ...(ctx.config.question?.single !== false
        ? [{
            type: "single",
            plans: [
              ...singlePlansFor(kp, ctx),
              ...mathAspectPlansFor(kp, kpMathTargets, ctx),
              ...counterexamplePlansFor(kp, ctx),
            ],
          }]
        : []),
    ];
    for (const group of planGroups) {
      if (reachedLimit()) break;
      for (const plan of group.plans) {
        if (reachedLimit()) break;
        const basePlanId = plan.plan_id;
        const result = await processPlan(ctx, {
          book,
          chunk,
          knowledge: kp,
          plan,
          contextText,
          questionType: group.type,
          basePlanId,
        });
        if (result.accepted) {
          if (group.type === "basic") {
            acceptedBasic.push(result.accepted);
            stats.acceptedBasic++;
          } else {
            acceptedSingle.push(result.accepted);
            stats.acceptedSingle++;
            if (result.accepted.counterexample) stats.acceptedCounterexample++;
            if (result.accepted.aspect) stats.acceptedMath++;
          }
        }
        stats.rejected += result.stats.rejected || 0;
        stats.invalid += result.stats.invalid || 0;
        stats.generationFailures += result.stats.generationFailures || 0;
      }
    }
  }

  // Extra value/duplicate pass over accepted questions of the same strategy in this chunk.
  // This reuses QCHECK_PROMPT's cross-question duplicate criteria while keeping per-plan retries local.
  const normalSingle = acceptedSingle.filter((q) => !q.counterexample);
  const finalCounterexamples = acceptedSingle.filter((q) => q.counterexample);
  const finalNormalSingle = await batchQuestionValueCheck(ctx, normalSingle, "single");
  const finalSingle = [...finalNormalSingle, ...finalCounterexamples];
  const finalBasic = await batchQuestionValueCheck(ctx, acceptedBasic, "basic");
  const acceptedSingleIds = new Set(finalSingle.map((r) => r.questionId));
  const acceptedBasicIds = new Set(finalBasic.map((r) => r.questionId));
  stats.acceptedSingle = finalSingle.length;
  // Recompute after the batch duplicate/value pass so the summary matches the
  // final accepted artifact set (some per-plan accepted math questions are
  // removed as near-duplicates here).
  stats.acceptedMath = finalSingle.filter((q) => q.aspect).length;
  stats.acceptedCounterexample = finalCounterexamples.length;
  stats.acceptedBasic = finalBasic.length;

  for (const rec of finalSingle) {
    addQuestionDownstreamTasks(ctx, task.id, rec, book.id);
  }
  // Basic questions wait for Step 4-7 (whole-book basic dedup).
  // Update overview/stats for the book once.
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  logger.success(
    `questions for ${chunkIdValue}: basic accepted ${stats.acceptedBasic}, single accepted ${stats.acceptedSingle} (counterexample ${stats.acceptedCounterexample}, math aspects ${stats.acceptedMath}), rejected ${stats.rejected}, invalid ${stats.invalid}, failures ${stats.generationFailures}`
  );
  return {
    stats,
    acceptedIds: [...new Set([...acceptedBasicIds, ...acceptedSingleIds])],
    acceptedBasicIds: [...acceptedBasicIds],
    acceptedSingleIds: [...acceptedSingleIds],
  };
}

async function basicDedupBook(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const logger = ctx.logger.withStage("step04-basic-dedup");
  const questions = artifacts.readQuestions(book, ctx.runId).filter(
    (q) => q.questionType === "basic" && q.status === "accepted"
  );
  const dedup = ctx.prompts.qBasicDedup;
  const model = modelConfigFor(ctx, "basicQuestionDedup");
  const settings = {
    taskConfig: {
      basicDedup: {
        batchSize: Number(ctx.config.questionDedup?.batchSize) || 40,
      },
    },
  };
  const chunks = new Map(artifacts.readChunks(book, ctx.runId).map((c) => [c.chunkId, c]));
  const rows = questions.map((q) => ({
    id: q.questionId,
    question: q.question,
    chunkIndex: Number.isFinite(Number(q.chunkIndex)) ? Number(q.chunkIndex) : Number(chunks.get(q.chunkId)?.order) || 0,
    chunkKey: q.chunkId,
    basicConcept: q.basicConcept || q.concept || "",
    excluded: false,
  }));
  const rowsByChunk = new Map();
  for (const row of rows) {
    if (!rowsByChunk.has(row.chunkKey)) rowsByChunk.set(row.chunkKey, []);
    rowsByChunk.get(row.chunkKey).push(row);
  }
  if (ctx.config.question?.basicDedup === false) {
    const kept = [];
    for (const row of rows) {
      const base = questions.find((q) => q.questionId === row.id);
      if (!base) continue;
      const updated = {
        ...base,
        dedup: { excluded: false, excludedBy: null, exclusionReason: null, duplicateOf: null, reason: "disabled" },
      };
      artifacts.append(book, ctx.runId, "question", updated);
      kept.push(updated);
      addQuestionDownstreamTasks(ctx, task.id, updated, book.id);
    }
    const summary = {
      bookId: book.id,
      runId: ctx.runId,
      totalBasic: rows.length,
      kept: kept.length,
      dropped: 0,
      droppedInfo: [],
      disabled: true,
      updatedAt: new Date().toISOString(),
    };
    writeJson(stepFile(book, "knowledgeQuestions", ctx.runId, "basic-dedup.json"), summary);
    ctx.outputs?.overview?.refreshBook(book.id);
    ctx.outputs?.stats?.refreshSpace(book.id);
    ctx.outputs?.stats?.refreshOverall();
    logger.success(`basic dedup disabled; kept ${kept.length}/${rows.length}`);
    return { stats: { total: rows.length, kept: kept.length, dropped: 0 } };
  }
  const dropped = [];
  try {
    const r1 = await dedup.dedupWithinChunk({
      rowsByChunk,
      model,
      settings,
      tokens: undefined,
      log: (line) => logger.info(String(line)),
      stop: { stopped: false },
    });
    dropped.push(...(r1.droppedInfo || []));
  } catch (error) {
    logger.warn(`within-chunk basic dedup failed; keeping all: ${error.message}`);
  }
  try {
    const r2 = await dedup.dedupWholeBook({
      rows,
      model,
      settings,
      tokens: undefined,
      log: (line) => logger.info(String(line)),
      stop: { stopped: false },
    });
    dropped.push(...(r2.droppedInfo || []));
  } catch (error) {
    logger.warn(`whole-book basic dedup failed; keeping all: ${error.message}`);
  }
  const droppedBy = new Map();
  for (const d of dropped) {
    if (d && d.droppedId) droppedBy.set(d.droppedId, d);
  }
  const byId = new Map(questions.map((q) => [q.questionId, q]));
  const kept = [];
  for (const row of rows) {
    const base = byId.get(row.id);
    if (!base) continue;
    const info = droppedBy.get(row.id);
    const updated = {
      ...base,
      dedup: {
        excluded: row.excluded === true,
        excludedBy: row.excludedBy || null,
        exclusionReason: row.exclusionReason || null,
        duplicateOf: info ? info.keptId || null : null,
        reason: info ? info.reason || null : null,
      },
    };
    if (row.excluded) {
      updated.status = row.excludedBy === "basic_low_value" ? "rejected" : "duplicate";
      updated.businessStatus = row.excludedBy || "basic-dedup";
    } else {
      updated.status = "accepted";
      updated.businessStatus = "accepted";
      kept.push(updated);
    }
    artifacts.append(book, ctx.runId, "question", updated);
  }
  for (const record of kept) {
    addQuestionDownstreamTasks(ctx, task.id, record, book.id);
  }
  const summary = {
    bookId: book.id,
    runId: ctx.runId,
    totalBasic: rows.length,
    kept: kept.length,
    dropped: rows.length - kept.length,
    droppedInfo: dropped,
    updatedAt: new Date().toISOString(),
  };
  writeJson(stepFile(book, "knowledgeQuestions", ctx.runId, "basic-dedup.json"), summary);
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  logger.success(`basic dedup kept ${kept.length}/${rows.length}`);
  return { stats: { total: rows.length, kept: kept.length, dropped: rows.length - kept.length } };
}

module.exports = { questionChunk, basicDedupBook, mathAspectPlansFor, isReadingNotesKnowledge };

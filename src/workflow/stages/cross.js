"use strict";

const artifacts = require("./artifacts");
const { appendJsonl, shortHash, writeJson, readJson } = require("../services/store");
const { stepFile } = require("../paths");
const { validateArtifact } = require("../services/validation");
const { addQuestionDownstreamTasks } = require("./task-helpers");
const { TASK_IDS } = require("../engine/task-types");
const { validationAttempts } = require("../services/retry-policy");

function chunkAndKnowledgeMap(ctx) {
  const chunks = new Map();
  const knowledgeByChunk = new Map();
  for (const book of ctx.books) {
    for (const chunk of artifacts.readChunks(book, ctx.runId)) {
      if (chunk.previewOnly === true || chunk.processable === false) continue;
      chunks.set(chunk.chunkId, { chunk, space: book });
    }
    for (const k of artifacts.readKnowledge(book, ctx.runId)) {
      if (!knowledgeByChunk.has(k.chunkId)) knowledgeByChunk.set(k.chunkId, []);
      knowledgeByChunk.get(k.chunkId).push(k);
    }
  }
  return { chunks, knowledgeByChunk };
}

function acceptedKnowledgeFor(knowledgeByChunk, chunkId) {
  return (knowledgeByChunk.get(chunkId) || []).filter((k) => k.status === "accepted");
}

function unique(values) {
  return [...new Set(values.filter(Boolean).map(String))];
}

function knowledgePayload(k) {
  return {
    knowledge_id: k.knowledgeId,
    proposition: k.proposition,
    knowledge_type: k.knowledgeType,
    key_variables: k.keyVariables || [],
    key_processes: k.keyProcesses || [],
    key_entities: k.keyEntities || [],
  };
}

function tagKnowledge(k, side) {
  return { ...knowledgePayload(k), side };
}

function sourceParagraphPayload(p) {
  return { paragraph_id: p.paragraphId, text: p.text, start_offset: p.startOffset, end_offset: p.endOffset };
}

function refreshCrossViews(ctx, bookIds) {
  for (const bookId of unique(bookIds)) {
    if (ctx.spacesById.has(bookId)) ctx.outputs?.overview?.refreshCross(bookId);
  }
  if (bookIds.length > 1 && bookIds.some((b) => b !== bookIds[0])) {
    ctx.outputs?.overview?.refreshCrossGlobal();
  }
}

function refreshCrossStats(ctx, spaceId, bookIds) {
  if (!ctx.outputs?.stats) return;
  ctx.outputs.stats.refreshSpace(spaceId);
  for (const bookId of unique(bookIds)) {
    if (ctx.spacesById.has(bookId)) ctx.outputs.stats.refreshSpace(bookId);
  }
  ctx.outputs.stats.refreshOverall();
}

async function pairScreen(task, ctx) {
  const { pairId, chunkAId, chunkBId, spaceId } = task.payload;
  const { chunks } = chunkAndKnowledgeMap(ctx);
  const A = chunks.get(chunkAId);
  const B = chunks.get(chunkBId);
  if (!A || !B) throw new Error(`Pair chunk(s) missing for ${pairId}`);
  const prompt = ctx.prompts.newPrompt("pair-screening", {
    pair_payload: JSON.stringify(
      {
        pair_id: pairId,
        chunk_a: { chunk_id: chunkAId, book_id: A.chunk.bookId, title: A.chunk.title },
        chunk_b: { chunk_id: chunkBId, book_id: B.chunk.bookId, title: B.chunk.title },
      },
      null,
      1
    ),
  });
  const raw = await ctx.llm.call({
    role: "pairScreening",
    prompt,
    meta: { artifact: "pair-screen", pairId },
  });
  const parsed = ctx.prompts.extractJson(raw);
  if (!parsed || typeof parsed !== "object" || typeof parsed.potentially_related !== "boolean") {
    throw new Error(`pair screening returned invalid JSON for ${pairId}`);
  }
  const space = ctx.space(spaceId);
  const record = {
    pairId,
    chunkAId,
    chunkBId,
    bookIds: task.payload.bookIds || [A.chunk.bookId, B.chunk.bookId],
    spaceId,
    titleA: A.chunk.title,
    titleB: B.chunk.title,
    potentially_related: parsed.potentially_related,
    reason: String(parsed.reason || ""),
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  artifacts.append(space, ctx.runId, "pairScreen", record);
  if (parsed.potentially_related) {
    ctx.tasks.add({
      id: TASK_IDS.pairRelation(pairId),
      type: "pairRelation",
      bookId: A.chunk.bookId === B.chunk.bookId ? A.chunk.bookId : null,
      spaceId,
      payload: {
        pairId,
        chunkAId,
        chunkBId,
        spaceId,
        bookIds: record.bookIds,
        screenReason: record.reason,
      },
      deps: [task.id, TASK_IDS.knowledgeChunk(chunkAId), TASK_IDS.knowledgeChunk(chunkBId)],
      depPolicy: "all_success",
    });
  }
  return { stats: { potentiallyRelated: parsed.potentially_related } };
}

async function pairRelation(task, ctx) {
  const { pairId, chunkAId, chunkBId, spaceId } = task.payload;
  const { chunks, knowledgeByChunk } = chunkAndKnowledgeMap(ctx);
  const screen = artifacts
    .readPairScreens(ctx.space(spaceId), ctx.runId)
    .find((r) => r.pairId === pairId);
  if (screen && screen.potentially_related === false) {
    return { stats: { skipped: true, reason: "title-only screening rejected the pair" } };
  }
  const A = chunks.get(chunkAId);
  const B = chunks.get(chunkBId);
  if (!A || !B) throw new Error(`Pair chunk(s) missing for relation analysis: ${pairId}`);
  const knowledgeA = acceptedKnowledgeFor(knowledgeByChunk, chunkAId);
  const knowledgeB = acceptedKnowledgeFor(knowledgeByChunk, chunkBId);
  if (!knowledgeA.length || !knowledgeB.length) {
    throw new Error(`Cannot analyze pair ${pairId}: one side has no accepted knowledge points`);
  }
  const prompt = ctx.prompts.newPrompt("relation-variables", {
    pair_payload: JSON.stringify(
      {
        pair_id: pairId,
        chunk_a: {
          chunk_id: chunkAId,
          book_id: A.chunk.bookId,
          title: A.chunk.title,
          knowledge_points: knowledgeA.map((k) => knowledgePayload(k)),
        },
        chunk_b: {
          chunk_id: chunkBId,
          book_id: B.chunk.bookId,
          title: B.chunk.title,
          knowledge_points: knowledgeB.map((k) => knowledgePayload(k)),
        },
      },
      null,
      1
    ),
  });
  const raw = await ctx.llm.call({
    role: "relationAnalysis",
    prompt,
    meta: { artifact: "pair-relation", pairId },
  });
  const parsed = ctx.prompts.extractJson(raw);
  if (!parsed || typeof parsed !== "object" || typeof parsed.has_relation !== "boolean") {
    throw new Error(`relation analysis returned invalid JSON for ${pairId}`);
  }
  const record = {
    pairId,
    chunkAId,
    chunkBId,
    bookIds: task.payload.bookIds || [...new Set([A.chunk.bookId, B.chunk.bookId])],
    spaceId,
    titleA: A.chunk.title,
    titleB: B.chunk.title,
    has_relation: parsed.has_relation,
    variables: Array.isArray(parsed.variables) ? parsed.variables : [],
    relations: Array.isArray(parsed.relations) ? parsed.relations : [],
    knowledgeIdsA: knowledgeA.map((k) => k.knowledgeId),
    knowledgeIdsB: knowledgeB.map((k) => k.knowledgeId),
    reason: String(parsed.reason || ""),
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  const space = ctx.space(spaceId);
  artifacts.append(space, ctx.runId, "pairRelation", record);
  if (parsed.has_relation === true) {
    ctx.tasks.add({
      id: TASK_IDS.crossSynthesis(pairId),
      type: "crossSynthesis",
      bookId: A.chunk.bookId === B.chunk.bookId ? A.chunk.bookId : null,
      spaceId,
      payload: {
        pairId,
        chunkAId,
        chunkBId,
        spaceId,
        bookIds: record.bookIds,
      },
      deps: [task.id],
      depPolicy: "all_success",
    });
  }
  return { stats: { hasRelation: parsed.has_relation } };
}

function selectSourceParagraphs(sideKnowledge, requestedIds) {
  const requested = new Set((requestedIds || []).map(String));
  const byPara = new Map();
  for (const k of sideKnowledge) {
    for (const p of k.sourceParagraphs || []) {
      const id = p.paragraphId || p.paragraph_id;
      if (!byPara.has(id)) byPara.set(id, p);
    }
  }
  let list = requested.size ? [...byPara.entries()].filter(([id]) => requested.has(String(id))).map(([, p]) => p) : [];
  if (!list.length) list = [...byPara.values()];
  return list.map(sourceParagraphPayload);
}

async function crossSynthesis(task, ctx) {
  const { pairId, chunkAId, chunkBId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const relation = artifacts.readPairRelations(space, ctx.runId).find((r) => r.pairId === pairId);
  if (!relation) throw new Error(`Missing pair relation for ${pairId}`);
  if (!relation.has_relation) return { stats: { skipped: true, reason: "no relation" } };
  const { chunks, knowledgeByChunk } = chunkAndKnowledgeMap(ctx);
  const A = chunks.get(chunkAId);
  const B = chunks.get(chunkBId);
  if (!A || !B) throw new Error(`Pair chunks missing for synthesis: ${pairId}`);
  const knowledgeA = acceptedKnowledgeFor(knowledgeByChunk, chunkAId);
  const knowledgeB = acceptedKnowledgeFor(knowledgeByChunk, chunkBId);
  const attemptsMax = validationAttempts(ctx, "cross");
  const accepted = [];
  const acceptedHashes = new Set();
  const allRecords = [];
  let lastFeedback = "";
  let callFailures = 0;
  for (let attempt = 1; attempt <= attemptsMax; attempt++) {
    const prompt = ctx.prompts.newPrompt("cross-synthesis", {
      pair_payload: JSON.stringify(
        {
          pair_id: pairId,
          chunk_a: {
            chunk_id: chunkAId,
            book_id: A.chunk.bookId,
            title: A.chunk.title,
            knowledge_points: knowledgeA.map((k) => knowledgePayload(k)),
            source_paragraphs: selectSourceParagraphs(knowledgeA, []),
          },
          chunk_b: {
            chunk_id: chunkBId,
            book_id: B.chunk.bookId,
            title: B.chunk.title,
            knowledge_points: knowledgeB.map((k) => knowledgePayload(k)),
            source_paragraphs: selectSourceParagraphs(knowledgeB, []),
          },
          relation_variables: relation.variables || [],
          relation_candidates: relation.relations || [],
          mode: spaceId === "cross-book" ? "cross_document" : "within_document",
          feedback: attempt > 1 ? lastFeedback : "",
        },
        null,
        1
      ),
    });
    let parsed;
    try {
      const raw = await ctx.llm.call({
        role: "crossKnowledgeSynthesis",
        prompt,
        meta: { artifact: "cross-synthesis", pairId, attempt },
      });
      parsed = ctx.prompts.extractJson(raw);
    } catch (error) {
      lastFeedback = `Synthesis call failed: ${error.message}`;
      callFailures++;
      continue;
    }
    const syntheses = parsed && Array.isArray(parsed.syntheses) ? parsed.syntheses : [];
    const formatFailures = [];
    for (const candidate of syntheses) {
      if (!candidate || !String(candidate.proposition || "").trim()) {
        formatFailures.push("empty synthesis proposition");
        continue;
      }
      const idsA = unique(candidate.knowledge_ids_a || candidate.knowledgeIdsA || []);
      const idsB = unique(candidate.knowledge_ids_b || candidate.knowledgeIdsB || []);
      const recordsA = knowledgeA.filter((k) => idsA.includes(k.knowledgeId));
      const recordsB = knowledgeB.filter((k) => idsB.includes(k.knowledgeId));
      if (!recordsA.length || !recordsB.length) {
        formatFailures.push("synthesis does not map both sides to accepted knowledge IDs");
        continue;
      }
      const crossKnowledgeId = `${pairId}::a${attempt}::ck${allRecords.length + 1}::${shortHash(candidate.proposition, 6)}`;
      const record = {
        crossKnowledgeId,
        pairId,
        chunkAId,
        chunkBId,
        bookIds: unique(task.payload.bookIds || [A.chunk.bookId, B.chunk.bookId]),
        canonicalSpaceId: spaceId,
        canonicalBookId: unique([A.chunk.bookId, B.chunk.bookId]).sort()[0],
        titleA: A.chunk.title,
        titleB: B.chunk.title,
        proposition: String(candidate.proposition).trim(),
        knowledgeIdsA: idsA,
        knowledgeIdsB: idsB,
        relation_variables: candidate.relation_variables || candidate.relationVariables || relation.variables || [],
        integrationMechanism: candidate.integration_mechanism || candidate.integrationMechanism || "",
        sourceParagraphsA: selectSourceParagraphs(recordsA, candidate.source_paragraph_ids_a || candidate.sourceParagraphIdsA || []),
        sourceParagraphsB: selectSourceParagraphs(recordsB, candidate.source_paragraph_ids_b || candidate.sourceParagraphIdsB || []),
        scopeLimitations: candidate.scope_limitations || candidate.scopeLimitations || [],
        confidence: candidate.confidence || null,
        attempt,
        status: "pending",
        businessStatus: "generated",
        valueCheck: null,
        formatCheck: null,
        createdAt: new Date().toISOString(),
      };
      let value;
      if (ctx.config.cross?.knowledgeValueCheck === false) {
        value = { passed: true, reason: "disabled by configuration", issues: [] };
      } else {
        try {
          const rawValue = await ctx.llm.call({
            role: "crossKnowledgeValueJudge",
            prompt: ctx.prompts.newPrompt("cross-knowledge-value", { payload: JSON.stringify(record, null, 1) }),
            meta: { artifact: "cross-knowledge-value", crossKnowledgeId, attempt },
          });
          value = ctx.prompts.extractJson(rawValue);
        } catch (error) {
          lastFeedback = `Cross knowledge value check failed: ${error.message}`;
          formatFailures.push(lastFeedback);
          record.status = "invalid";
          record.businessStatus = "value-check-error";
          allRecords.push(record);
          artifacts.append(space, ctx.runId, "crossKnowledge", record);
          continue;
        }
      }
      record.valueCheck = {
        passed: value && value.passed === true,
        reason: value && value.reason ? String(value.reason) : "",
        issues: value && Array.isArray(value.issues) ? value.issues : [],
      };
      if (record.valueCheck.passed !== true) {
        record.status = "rejected";
        record.businessStatus = "value-rejected";
        allRecords.push(record);
        artifacts.append(space, ctx.runId, "crossKnowledge", record);
        continue;
      }
      let format;
      const crossKnowledgeLlmChecks =
        ctx.config.cross?.knowledgeFormatCheck === false
          ? []
          : [
              {
                role: "crossKnowledgeFormatJudge",
                prompt: (input, context) =>
                  context.prompts.newPrompt("cross-knowledge-format", { payload: JSON.stringify(input, null, 1) }),
              },
            ];
      try {
        format = await validateArtifact("cross-knowledge-point", record, ctx, {
          attempt,
          llmChecks: crossKnowledgeLlmChecks,
        });
      } catch (error) {
        format = { passed: false, issues: [error.message], retryable: true };
      }
      record.formatCheck = format;
      if (format.passed) {
        const h = shortHash(record.proposition, 12);
        if (acceptedHashes.has(h)) {
          record.status = "duplicate";
          record.businessStatus = "duplicate";
        } else {
          record.status = "accepted";
          record.businessStatus = "accepted";
          acceptedHashes.add(h);
          accepted.push(record);
        }
      } else {
        record.status = "invalid";
        record.businessStatus = "format-invalid";
        formatFailures.push(...(format.issues || ["cross knowledge format check failed"]));
      }
      allRecords.push(record);
      artifacts.append(space, ctx.runId, "crossKnowledge", record);
    }
    if (accepted.length > 0 && formatFailures.length === 0) {
      break;
    }
    if (formatFailures.length === 0) {
      // No accepted and no format failures means no synthesis candidates.
      break;
    }
    lastFeedback = formatFailures.slice(0, 12).join("; ");
    if (attempt === attemptsMax) break;
  }
  if (allRecords.length === 0 && callFailures > 0) {
    throw new Error(`Cross synthesis failed for ${pairId} after ${callFailures} LLM call failure(s): ${lastFeedback}`);
  }
  for (const record of accepted) {
    ctx.tasks.add({
      id: TASK_IDS.crossQuestion(record.crossKnowledgeId),
      type: "crossQuestion",
      bookId: record.canonicalBookId,
      spaceId,
      payload: {
        crossKnowledgeId: record.crossKnowledgeId,
        pairId,
        chunkAId,
        chunkBId,
        spaceId,
        bookIds: record.bookIds,
      },
      deps: [task.id],
      depPolicy: "all_success",
    });
  }
  if (accepted.length) {
    refreshCrossViews(ctx, relation.bookIds || task.payload.bookIds || []);
    refreshCrossStats(ctx, spaceId, relation.bookIds || task.payload.bookIds || []);
  }
  ctx.logger
    .withStage("step05-cross")
    .info(`cross synthesis ${pairId}: accepted ${accepted.length}, total attempts ${allRecords.length}`);
  return { stats: { accepted: accepted.length, attempts: allRecords.length } };
}

function crossKnowledgeForSpace(ctx, space, crossKnowledgeId) {
  return artifacts.readCrossKnowledge(space, ctx.runId).find((c) => c.crossKnowledgeId === crossKnowledgeId);
}

async function crossQuestion(task, ctx) {
  const { crossKnowledgeId, pairId, chunkAId, chunkBId, spaceId } = task.payload;
  const space = ctx.space(spaceId);
  const cross = crossKnowledgeForSpace(ctx, space, crossKnowledgeId);
  if (!cross) throw new Error(`Cross knowledge not found: ${crossKnowledgeId}`);
  if (cross.status !== "accepted") throw new Error(`Cross knowledge is not accepted: ${crossKnowledgeId}`);
  const { chunks, knowledgeByChunk } = chunkAndKnowledgeMap(ctx);
  const A = chunks.get(chunkAId);
  const B = chunks.get(chunkBId);
  if (!A || !B) throw new Error(`Chunk sources missing for cross question: ${crossKnowledgeId}`);
  if (A.chunk.previewOnly === true || A.chunk.processable === false || B.chunk.previewOnly === true || B.chunk.processable === false) {
    throw new Error(`Preview-only chunk cannot participate in cross question ${crossKnowledgeId}`);
  }
  const knowledgeA = acceptedKnowledgeFor(knowledgeByChunk, chunkAId);
  const knowledgeB = acceptedKnowledgeFor(knowledgeByChunk, chunkBId);
  const contextText = [
    `# Chunk A: ${A.chunk.title || chunkAId} (${A.chunk.bookId} / ${chunkAId})`,
    ...(cross.sourceParagraphsA || []).map((p) => p.text),
    "",
    `# Chunk B: ${B.chunk.title || chunkBId} (${B.chunk.bookId} / ${chunkBId})`,
    ...(cross.sourceParagraphsB || []).map((p) => p.text),
  ].join("\n\n");
  const plans = [
    {
      plan_id: `${crossKnowledgeId}::plan:cross`,
      group_id: crossKnowledgeId,
      knowledge_targets: [...(cross.knowledgeIdsA || []), ...(cross.knowledgeIdsB || [])],
      integrated_understanding: cross.proposition,
      central_mechanism: cross.integrationMechanism,
      relation_variables: cross.relation_variables || [],
      upstream_decision: "accepted",
      source_chunk_a: { chunk_id: chunkAId, book_id: A.chunk.bookId, title: A.chunk.title },
      source_chunk_b: { chunk_id: chunkBId, book_id: B.chunk.bookId, title: B.chunk.title },
    },
  ];
  const inventory = [
    ...knowledgeA.map((k) => ({ ...knowledgePayload(k), document_id: A.chunk.bookId, chunk_id: chunkAId })),
    ...knowledgeB.map((k) => ({ ...knowledgePayload(k), document_id: B.chunk.bookId, chunk_id: chunkBId })),
  ];
  const attemptsMax = validationAttempts(ctx, "cross");
  let feedback = "";
  let finalAccepted = null;
  for (let attempt = 1; attempt <= attemptsMax; attempt++) {
    let prompt = ctx.prompts.crossQuestions({
      plans: JSON.stringify(plans, null, 1),
      inventory: JSON.stringify(inventory, null, 1),
      contextText,
      language: ctx.config.text?.language || "English",
    });
    if (feedback) prompt += `\n\n## Retry feedback\n${feedback}\nRegenerate the question for the same plan while preserving the cross-chunk requirement.\n`;
    let generated;
    try {
      const raw = await ctx.llm.call({
        role: "crossQuestionGeneration",
        prompt,
        meta: { artifact: "cross-question", crossKnowledgeId, attempt },
      });
      const parsed = ctx.prompts.extractJson(raw);
      const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.questions) ? parsed.questions : [];
      const item = list.find((x) => x && String(x.plan_id || x.planId || "") === plans[0].plan_id) || list[0];
      if (!item || !String(item.question || "").trim()) throw new Error("cross question generation returned no question");
      generated = {
        question: String(item.question).trim(),
        evidenceQuotes: (Array.isArray(item.evidence_quotes) ? item.evidence_quotes : []).map(String).filter(Boolean).slice(0, 4),
      };
    } catch (error) {
      feedback = `Cross question generation failed: ${error.message}`;
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), {
        crossKnowledgeId,
        pairId,
        attempt,
        status: "generation-failed",
        error: error.message,
      });
      if (attempt === attemptsMax) break;
      continue;
    }
    const questionId = `${crossKnowledgeId}::q:cross::a${attempt}`;
    const record = {
      questionId,
      id: questionId,
      planId: plans[0].plan_id,
      questionType: "cross",
      generationType: "cross_document_group",
      scope: "cross_document",
      question: generated.question,
      evidenceQuotes: generated.evidenceQuotes,
      label: "",
      gaPair: "cross",
      questionLevel: "advanced",
      bookId: cross.canonicalBookId,
      canonicalBookId: cross.canonicalBookId,
      canonicalSpaceId: spaceId,
      bookIds: cross.bookIds,
      pairId,
      chunkAId,
      chunkBId,
      chunkAIndex: A.chunk.order,
      chunkBIndex: B.chunk.order,
      chunkTitleA: A.chunk.title,
      chunkTitleB: B.chunk.title,
      chunkId: chunkAId,
      chunkIndex: A.chunk.order,
      chunkTitle: A.chunk.title,
      crossKnowledgeId,
      crossKnowledgeProposition: cross.proposition,
      knowledgeIdsA: cross.knowledgeIdsA || [],
      knowledgeIdsB: cross.knowledgeIdsB || [],
      knowledgeTargets: [
        ...(cross.knowledgeIdsA || []).map((id) => ({ knowledgeId: id, side: "A" })),
        ...(cross.knowledgeIdsB || []).map((id) => ({ knowledgeId: id, side: "B" })),
      ],
      sourceParagraphsA: cross.sourceParagraphsA || [],
      sourceParagraphsB: cross.sourceParagraphsB || [],
      sourceParagraphs: [...(cross.sourceParagraphsA || []), ...(cross.sourceParagraphsB || [])],
      sourceContexts: [
        { bookId: A.chunk.bookId, chunkId: chunkAId, title: A.chunk.title, paragraphs: (cross.sourceParagraphsA || []).map((p) => p.paragraphId) },
        { bookId: B.chunk.bookId, chunkId: chunkBId, title: B.chunk.title, paragraphs: (cross.sourceParagraphsB || []).map((p) => p.paragraphId) },
      ],
      attempt,
      status: "pending",
      businessStatus: "generated",
      valueCheck: null,
      necessityCheck: null,
      formatCheck: null,
      classification: null,
      createdAt: new Date().toISOString(),
    };
    // 5-7 question value judge
    let value;
    if (ctx.config.cross?.questionValueCheck === false) {
      value = { keep: true, reason: "disabled by configuration" };
    } else {
      try {
        const rawValue = await ctx.llm.call({
          role: "crossQuestionValueJudge",
          prompt: ctx.prompts.questionValue({
            questions: JSON.stringify(
              [
                {
                  index: 1,
                  question: record.question,
                  ga: "cross",
                  turn: 1,
                  knowledge_targets: [...record.knowledgeIdsA, ...record.knowledgeIdsB],
                  context_excerpt: contextText.slice(0, 6000),
                },
              ],
              null,
              1
            ),
          }),
          meta: { artifact: "cross-question-value", questionId, attempt },
        });
        const parsedValue = ctx.prompts.extractJson(rawValue);
        const verdict = Array.isArray(parsedValue) ? parsedValue[0] : null;
        value = verdict && typeof verdict.keep === "boolean" ? verdict : null;
      } catch (error) {
        value = null;
      }
    }
    if (!value) {
      feedback = "Cross question value check failed; redesign the question.";
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), {
        ...record,
        status: "value-check-failed",
      });
      if (attempt === attemptsMax) break;
      continue;
    }
    record.valueCheck = value;
    if (value.keep !== true) {
      record.status = "rejected";
      record.businessStatus = "value-rejected";
      artifacts.append(space, ctx.runId, "crossQuestion", record);
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), { ...record, status: "value-rejected" });
      return { stats: { rejected: 1 } };
    }
    // 5-8 two-chunk necessity
    let necessity;
    if (ctx.config.cross?.necessityCheck === false) {
      necessity = { necessary: true, reason: "disabled by configuration" };
    } else {
      try {
        const rawNecessity = await ctx.llm.call({
          role: "crossNecessityJudge",
          prompt: ctx.prompts.newPrompt("cross-necessity", {
            payload: JSON.stringify(
              {
                question: record.question,
                chunk_a: {
                  chunk_id: chunkAId,
                  book_id: A.chunk.bookId,
                  title: A.chunk.title,
                  source_paragraphs: record.sourceParagraphsA,
                  knowledge_points: knowledgeA.filter((k) => record.knowledgeIdsA.includes(k.knowledgeId)),
                },
                chunk_b: {
                  chunk_id: chunkBId,
                  book_id: B.chunk.bookId,
                  title: B.chunk.title,
                  source_paragraphs: record.sourceParagraphsB,
                  knowledge_points: knowledgeB.filter((k) => record.knowledgeIdsB.includes(k.knowledgeId)),
                },
              },
              null,
              1
            ),
          }),
          meta: { artifact: "cross-necessity", questionId, attempt },
        });
        necessity = ctx.prompts.extractJson(rawNecessity);
      } catch (error) {
        necessity = null;
      }
    }
    if (!necessity || typeof necessity.necessary !== "boolean") {
      feedback = "Two-chunk necessity check returned invalid output; redesign the question.";
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), {
        ...record,
        status: "necessity-check-failed",
      });
      if (attempt === attemptsMax) break;
      continue;
    }
    record.necessityCheck = {
      necessary: necessity.necessary,
      reason: String(necessity.reason || ""),
      side_a_contribution: necessity.side_a_contribution || null,
      side_b_contribution: necessity.side_b_contribution || null,
    };
    if (necessity.necessary !== true) {
      record.status = "rejected";
      record.businessStatus = "cross-necessity-failed";
      artifacts.append(space, ctx.runId, "crossQuestion", record);
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), { ...record, status: "necessity-rejected" });
      return { stats: { rejected: 1 } };
    }
    // 5-9 format check
    let format;
    const crossQuestionLlmChecks = [];
    if (ctx.config.cross?.questionFormatCheck !== false) {
      crossQuestionLlmChecks.push({
        name: "question-format",
        role: "crossQuestionFormatJudge",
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
    if (ctx.config.cross?.questionLeakageCheck !== false) {
      crossQuestionLlmChecks.push({
        name: "question-leakage",
        role: "crossQuestionFormatJudge",
        parse: (raw) => ctx.prompts.extractJson(raw),
        prompt: (input, context) =>
          context.prompts.newPrompt("question-leakage", {
            payload: JSON.stringify({ question: input.question, source: contextText }, null, 1),
          }),
      });
    }
    try {
      format = await validateArtifact("cross-question", record, ctx, {
        attempt,
        llmChecks: crossQuestionLlmChecks,
      });
    } catch (error) {
      format = { passed: false, issues: [error.message], retryable: true };
    }
    record.formatCheck = format;
    if (format.passed) {
      record.status = "accepted";
      record.businessStatus = "accepted";
      artifacts.append(space, ctx.runId, "crossQuestion", record);
      appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), { ...record, status: "accepted" });
      addQuestionDownstreamTasks(ctx, task.id, record, spaceId);
      finalAccepted = record;
      break;
    }
    feedback = `Cross question failed format/leakage validation. Issues: ${(format.issues || []).join("; ")}`;
    record.status = "invalid";
    record.businessStatus = "format-invalid";
    if (attempt === attemptsMax) artifacts.append(space, ctx.runId, "crossQuestion", record);
    appendJsonl(stepFile(space, "crossChunks", ctx.runId, "cross-question-attempts.jsonl"), { ...record, status: "format-invalid" });
  }
  if (finalAccepted) {
    if (ctx.outputs?.overview) ctx.outputs.overview.refreshForQuestion(finalAccepted);
    if (ctx.outputs?.stats) {
      ctx.outputs.stats.refreshSpace(spaceId);
      ctx.outputs.stats.refreshOverall();
    }
  }
  return { stats: { accepted: finalAccepted ? 1 : 0 } };
}

module.exports = { pairScreen, pairRelation, crossSynthesis, crossQuestion, chunkAndKnowledgeMap };

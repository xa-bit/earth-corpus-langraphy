"use strict";

const path = require("path");
const artifacts = require("./artifacts");
const { TASK_IDS } = require("../engine/task-types");
const { addQuestionDownstreamTasks } = require("./task-helpers");
const { validationAttempts } = require("../services/retry-policy");
const { readJson, writeJson, safeFilename } = require("../services/store");
const { stepDir, stepFile } = require("../paths");
const { buildWindows } = require("./knowledge");

function string(value) {
  return String(value == null ? "" : value).trim();
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

async function callJson(ctx, { role, prompt, meta, maxTokens = 12288, cache = true }) {
  const raw = await ctx.llm.call({ role, prompt, meta, maxTokens, cache });
  const parsed = ctx.prompts.extractJson(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${role} returned invalid JSON`);
  }
  return parsed;
}

function titleInventory(book, runId) {
  const titlesFile = stepFile(book, "titles", runId, "titles.json");
  const saved = readJson(titlesFile, null);
  const chunks = artifacts.readChunks(book, runId).filter((chunk) => chunk.processable !== false && chunk.previewOnly !== true);
  const byId = new Map(chunks.map((chunk) => [chunk.chunkId, chunk]));
  const titles = Array.isArray(saved?.titles) && saved.titles.length
    ? saved.titles
    : chunks.map((chunk) => ({
        chunkId: chunk.chunkId,
        order: chunk.order,
        title: chunk.title,
        titlePath: chunk.titlePath,
        chapterPath: chunk.chapterPath,
      }));
  return titles
    .filter((row) => byId.has(row.chunkId))
    .map((row) => {
      const chunk = byId.get(row.chunkId);
      return {
        chunkId: row.chunkId,
        order: Number(row.order || chunk?.order || 0),
        title: row.title || chunk?.title || row.chunkId,
        titlePath: row.titlePath || chunk?.titlePath || [],
        chapterPath: row.chapterPath || chunk?.chapterPath || [],
      };
    })
    .sort((a, b) => a.order - b.order);
}

function normalizeSectionLogic(raw) {
  return list(raw).map((item) => {
    if (typeof item === "string") return { section: "", logic: string(item) };
    return { section: string(item.section || item.title), logic: string(item.logic || item.summary) };
  }).filter((item) => item.logic);
}

function normalizeChapters(rawChapters, inventory, { requireCompleteCover = true } = {}) {
  const expected = new Set(inventory.map((row) => row.chunkId));
  const seenChunks = new Set();
  const chapters = list(rawChapters).map((chapter) => {
    const role = string(chapter.role || chapter.purpose);
    const chunkIds = list(chapter.chunk_ids || chapter.chunkIds).map(string).filter((id) => expected.has(id));
    for (const id of chunkIds) {
      if (seenChunks.has(id)) throw new Error(`book framework duplicated chunk ${id} across chapters`);
      seenChunks.add(id);
    }
    return {
      chapter: string(chapter.chapter),
      role,
      sectionLogic: normalizeSectionLogic(chapter.section_logic || chapter.sectionLogic),
      chunkIds,
    };
  }).filter((chapter) => chapter.chapter);
  if (!chapters.length) throw new Error("book framework lacks chapter framework");
  for (const chapter of chapters) {
    if (!chapter.role) throw new Error(`chapter ${chapter.chapter} lacks merged role`);
    if (!chapter.sectionLogic.length) throw new Error(`chapter ${chapter.chapter} lacks section_logic`);
    if (!chapter.chunkIds.length) throw new Error(`chapter ${chapter.chapter} has no chunk_ids`);
  }
  if (requireCompleteCover) {
    const missing = [...expected].filter((id) => !seenChunks.has(id));
    if (missing.length) throw new Error(`chapter framework omitted ${missing.length} chunks: ${missing.slice(0, 8).join(", ")}`);
  }
  return chapters;
}

function normalizeChunkRoles(rawRoles, expectedInventory) {
  const expected = new Map(expectedInventory.map((row) => [row.chunkId, row]));
  const seen = new Set();
  const chunkRoles = list(rawRoles).map((role) => {
    const chunkId = string(role.chunk_id || role.chunkId);
    const item = expected.get(chunkId);
    return {
      chunkId,
      order: Number(role.order || item?.order || 0),
      title: string(role.title || item?.title),
      chapter: string(role.chapter),
      roleInChapter: string(role.role_in_chapter || role.roleInChapter),
      roleInBook: string(role.role_in_book || role.roleInBook),
      mainThread: string(role.main_thread || role.mainThread || role.role_in_chapter || role.roleInChapter),
    };
  }).filter((role) => role.chunkId);
  for (const role of chunkRoles) {
    if (!expected.has(role.chunkId)) throw new Error(`book framework returned unknown chunk ${role.chunkId}`);
    if (seen.has(role.chunkId)) throw new Error(`book framework duplicated chunk ${role.chunkId}`);
    seen.add(role.chunkId);
    if (!role.roleInChapter || !role.roleInBook || !role.mainThread) {
      throw new Error(`book framework has an incomplete role for ${role.chunkId}`);
    }
  }
  const missing = expectedInventory.filter((row) => !seen.has(row.chunkId)).map((row) => row.chunkId);
  if (missing.length) throw new Error(`book framework omitted ${missing.length} batch chunks: ${missing.slice(0, 8).join(", ")}`);
  chunkRoles.sort((a, b) => (expected.get(a.chunkId).order || 0) - (expected.get(b.chunkId).order || 0));
  return chunkRoles;
}

function narrativeLanguageOf(ctx) {
  return string(ctx.config.logicFirst?.narrativeLanguage) || "Chinese";
}

async function frameworkBook(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const logger = ctx.logger.withStage("step03-book-framework");
  const inventory = titleInventory(book, ctx.runId);
  if (!inventory.length) throw new Error(`No title inventory for book framework: ${book.id}`);
  const maxAttempts = validationAttempts(ctx, "knowledge");
  const outputLanguage = narrativeLanguageOf(ctx);
  let globalRaw = null;
  let chapters = [];
  let feedback = "";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const payload = {
        book_id: book.id,
        output_language: outputLanguage,
        instruction: "Infer purpose-driven global logic steps, merged chapter roles and per-section logic from titles only. Per-chunk role/main-thread cards are generated separately.",
        chunk_title_inventory: inventory,
      };
      let prompt = ctx.prompts.newPrompt("book-framework", { payload: JSON.stringify(payload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nReturn the complete corrected global framework as valid JSON.`;
      globalRaw = await callJson(ctx, {
        role: "bookFramework",
        prompt,
        maxTokens: 16384,
        meta: { artifact: "book-framework-global", bookId: book.id, attempt },
      });
      if (!string(globalRaw.book_purpose) || list(globalRaw.global_logic).map(string).filter(Boolean).length < 3) {
        throw new Error("global framework lacks book_purpose or purpose-driven global_logic steps");
      }
      chapters = normalizeChapters(globalRaw.chapter_framework, inventory, { requireCompleteCover: true });
      break;
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw error;
    }
  }

  const configuredBatch = Number(ctx.config.logicFirst?.bookRoleBatchSize);
  const batchSize = Number.isFinite(configuredBatch) && configuredBatch > 0 ? Math.min(60, Math.floor(configuredBatch)) : 30;
  const batches = [];
  for (let offset = 0; offset < inventory.length; offset += batchSize) batches.push(inventory.slice(offset, offset + batchSize));
  const publicChapters = chapters.map((c) => ({ chapter: c.chapter, role: c.role, section_logic: c.sectionLogic, chunk_ids: c.chunkIds }));
  const roleParts = await Promise.all(batches.map(async (batch, batchIndex) => {
    let batchFeedback = "";
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const payload = {
          book_id: book.id,
          output_language: outputLanguage,
          book_purpose: string(globalRaw.book_purpose),
          global_logic: list(globalRaw.global_logic).map(string).filter(Boolean),
          chapter_framework: publicChapters,
          batch: { index: batchIndex + 1, total: batches.length, size: batch.length },
          chunk_title_inventory: batch,
        };
        let prompt = ctx.prompts.newPrompt("book-chunk-roles", { payload: JSON.stringify(payload, null, 1) });
        if (batchFeedback) prompt += `\n\n## Previous attempt repair\n${batchFeedback}\nReturn every role in this batch exactly once as valid JSON.`;
        const raw = await callJson(ctx, {
          role: "bookFramework",
          prompt,
          maxTokens: 12288,
          meta: { artifact: "book-framework-chunk-role-batch", bookId: book.id, batchIndex: batchIndex + 1, attempt },
        });
        return normalizeChunkRoles(raw.chunk_roles, batch);
      } catch (error) {
        batchFeedback = error.message;
        if (attempt === maxAttempts) throw new Error(`Book chunk-role batch ${batchIndex + 1}/${batches.length} failed: ${batchFeedback}`);
      }
    }
    return [];
  }));
  const allRoles = roleParts.flat();
  normalizeChunkRoles(allRoles, inventory);
  const framework = {
    bookPurpose: string(globalRaw.book_purpose),
    readerCapability: string(globalRaw.reader_capability),
    globalLogic: list(globalRaw.global_logic).map(string).filter(Boolean),
    chapterFramework: chapters,
    chunkRoles: allRoles,
  };
  const record = {
    frameworkId: `framework:${book.id}`,
    id: `framework:${book.id}`,
    bookId: book.id,
    runId: ctx.runId,
    schemaVersion: "book-framework-v3-narrative",
    evidenceMode: "titles-only-abstract-logic",
    narrativeLanguage: outputLanguage,
    ...framework,
    generation: { globalCall: 1, roleBatches: batches.length, roleBatchSize: batchSize },
    status: "accepted",
    createdAt: new Date().toISOString(),
  };
  artifacts.append(book, ctx.runId, "bookFramework", record);
  writeJson(stepFile(book, "titles", ctx.runId, "book-framework.json"), record);
  const tasks = artifacts.readChunks(book, ctx.runId)
    .filter((chunk) => chunk.processable !== false && chunk.previewOnly !== true)
    .map((chunk) => ({
      id: TASK_IDS.logicChunk(chunk.chunkId),
      type: "logicChunk",
      bookId: book.id,
      spaceId: book.id,
      payload: { bookId: book.id, chunkId: chunk.chunkId },
      deps: [task.id],
    }));
  ctx.tasks.addMany(tasks);
  logger.success(`book narrative framework accepted: ${record.chapterFramework.length} chapters (role + sectionLogic), ${record.chunkRoles.length} chunk main threads in ${batches.length} batches`);
  return { stats: { chapters: record.chapterFramework.length, chunkRoles: record.chunkRoles.length, roleBatches: batches.length }, logicChunkIds: tasks.map((t) => t.id) };
}

function frameworkRoleFor(framework, chunkId) {
  return framework?.chunkRoles?.find((role) => role.chunkId === chunkId) || null;
}

function chapterFor(framework, chunkId) {
  return framework?.chapterFramework?.find((chapter) => chapter.chunkIds.includes(chunkId)) || null;
}

function normalizeNarrativeLogic(raw, windows) {
  const chunkRoleConfirmed = string(raw.chunk_role_confirmed || raw.chunkRoleConfirmed);
  const mainTheme = string(raw.main_theme || raw.mainTheme);
  const narrativeChain = list(raw.narrative_chain || raw.narrativeChain).map(string).filter(Boolean);
  const narrativeFeatures = list(raw.narrative_features || raw.narrativeFeatures).map(string).filter(Boolean);
  if (!chunkRoleConfirmed || !mainTheme || narrativeChain.length < 2) {
    throw new Error("chunk narrative logic lacks chunk_role_confirmed, main_theme or a multi-step narrative_chain");
  }
  const rawSegments = list(raw.segment_map || raw.segmentMap);
  const byId = new Map();
  for (const row of rawSegments) {
    const sid = string(row.segment_id || row.segmentId);
    if (!sid || byId.has(sid)) throw new Error(`segment_map missing or duplicated segment_id ${sid}`);
    byId.set(sid, row);
  }
  const segmentMap = windows.map((w, index) => {
    const expectedId = `S${index + 1}`;
    const row = byId.get(expectedId);
    if (!row) throw new Error(`segment_map omitted ${expectedId}`);
    const startParagraphId = w.sourceParagraphs[0].paragraphId;
    const givenStart = string(row.start_paragraph_id || row.startParagraphId);
    if (givenStart !== startParagraphId) {
      throw new Error(`${expectedId} start_paragraph_id must be exact segment start ${startParagraphId}, got ${givenStart || "empty"}`);
    }
    const role = string(row.role);
    const summary = string(row.summary);
    if (!role || !summary) throw new Error(`${expectedId} requires non-empty role and summary`);
    const first = w.sourceParagraphs[0];
    const last = w.sourceParagraphs[w.sourceParagraphs.length - 1];
    return {
      segmentId: expectedId,
      windowId: w.windowId,
      startParagraphId,
      endParagraphId: last.paragraphId,
      startOrder: Number(first.order),
      endOrder: Number(last.order),
      paragraphIds: w.sourceParagraphs.map((p) => p.paragraphId),
      charLen: w.charLen,
      role,
      summary,
      transition: string(row.transition),
    };
  });
  if (byId.size !== windows.length) throw new Error(`segment_map returned ${byId.size} segments, expected ${windows.length}`);
  return { chunkRoleConfirmed, mainTheme, narrativeChain, segmentMap, narrativeFeatures };
}

function sourceParagraphsForChain(chunk, logic, chain) {
  const nodeById = new Map((logic.logicNodes || []).map((node) => [node.nodeId, node]));
  const ids = unique(list(chain.nodeIds).flatMap((id) => nodeById.get(id)?.paragraphIds || []));
  const paragraphs = chunk.paragraphs.filter((p) => ids.includes(p.paragraphId));
  return paragraphs.length ? paragraphs : chunk.paragraphs;
}

async function logicChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkId = task.payload.chunkId;
  const chunk = artifacts.readChunks(book, ctx.runId).find((row) => row.chunkId === chunkId);
  if (!chunk) throw new Error(`Chunk not found for narrative logic mapping: ${chunkId}`);
  if (chunk.previewOnly === true || chunk.processable === false) throw new Error(`Chunk ${chunkId} is preview-only and must not be processed.`);
  const framework = artifacts.readBookFramework(book, ctx.runId);
  if (!framework) throw new Error(`Book framework missing for ${book.id}`);
  const logger = ctx.logger.withStage("step04-chunk-narrative-logic");
  const role = frameworkRoleFor(framework, chunkId);
  const chapter = chapterFor(framework, chunkId);
  const outputLanguage = narrativeLanguageOf(ctx);

  // Reuse the original project's knowledge-window segmentation. Each segment's
  // first paragraph is its anchor ("起分段落") instead of one role per paragraph.
  const interval = Math.max(200, Number(ctx.config.knowledge?.knowledgePointInterval) || 2000);
  const overlap = Math.max(0, Number(ctx.config.knowledge?.windowOverlapParagraphs) || 0);
  const maxChars = Math.max(interval, Number(ctx.config.knowledge?.maxWindowChars) || 16000);
  const windows = buildWindows(chunk, interval, overlap, maxChars);
  const sourceSegments = windows.map((w, index) => ({
    segment_id: `S${index + 1}`,
    start_paragraph_id: w.sourceParagraphs[0].paragraphId,
    end_paragraph_id: w.sourceParagraphs[w.sourceParagraphs.length - 1].paragraphId,
    start_order: Number(w.sourceParagraphs[0].order),
    end_order: Number(w.sourceParagraphs[w.sourceParagraphs.length - 1].order),
    text: w.text,
  }));

  const basePayload = {
    output_language: outputLanguage,
    book_purpose: framework.bookPurpose,
    global_logic: framework.globalLogic,
    chapter_context: chapter
      ? { chapter: chapter.chapter, role: chapter.role, section_logic: chapter.sectionLogic }
      : null,
    chunk_main_thread: {
      title: chunk.title,
      role_in_chapter: role?.roleInChapter || "",
      role_in_book: role?.roleInBook || "",
      main_thread: role?.mainThread || role?.roleInChapter || "",
    },
    source_segments: sourceSegments,
  };

  let feedback = "";
  let logic = null;
  const maxAttempts = validationAttempts(ctx, "knowledge");
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let prompt = ctx.prompts.newPrompt("chunk-logic-map", { payload: JSON.stringify(basePayload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nReturn the complete corrected narrative logic with every segment_id and its exact start_paragraph_id once.`;
      const raw = await callJson(ctx, {
        role: "chunkLogic",
        prompt,
        maxTokens: 16384,
        meta: { artifact: "chunk-narrative-logic", chunkId, attempt },
      });
      logic = normalizeNarrativeLogic(raw, windows);
      break;
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw error;
    }
  }

  const record = {
    logicId: `logic:${chunkId}`,
    id: `logic:${chunkId}`,
    bookId: book.id,
    chunkId,
    runId: ctx.runId,
    schemaVersion: "chunk-narrative-logic-v1",
    stage: "narrative-logic",
    frameworkId: framework.frameworkId,
    chunkTitle: chunk.title,
    chapter: chapter?.chapter || "",
    chapterRole: chapter?.role || "",
    assignedChunkRole: role
      ? { roleInChapter: role.roleInChapter, roleInBook: role.roleInBook, mainThread: role.mainThread }
      : null,
    mainThreadSource: "book-framework",
    ...logic,
    segmentation: { strategy: "buildWindows", interval, overlap, maxChars, segmentCount: windows.length },
    status: "accepted",
    createdAt: new Date().toISOString(),
  };
  artifacts.append(book, ctx.runId, "chunkLogic", record);
  writeJson(stepFile(book, "knowledgeQuestions", ctx.runId, "chunk-logic", `${safeFilename(chunkId)}.json`), record);

  const stopAfter = string(ctx.config.logicFirst?.stopAfter || "logicChunk");
  let dispatchedAssessment = false;
  if (stopAfter !== "logicChunk") {
    ctx.tasks.add({
      id: TASK_IDS.segmentChainsChunk(chunkId),
      type: "segmentChainsChunk",
      bookId: book.id,
      spaceId: book.id,
      payload: { bookId: book.id, chunkId },
      deps: [task.id],
      depPolicy: "all_success",
    });
    dispatchedAssessment = true;
  }

  logger.success(
    `chunk narrative logic accepted: ${windows.length} starting-paragraph segments (${chunk.paragraphs.length} source paragraphs), ${logic.narrativeChain.length} narrative steps; ` +
      (dispatchedAssessment ? `dispatching four-type assessment generation (stopAfter=${stopAfter})` : "stopping before question generation")
  );
  return {
    stats: { segments: windows.length, paragraphs: chunk.paragraphs.length, narrativeSteps: logic.narrativeChain.length, stoppedAfterLogicChunk: !dispatchedAssessment, dispatchedAssessment },
    chunkLogicId: record.logicId,
  };
}

function normalizeFamily(raw) {
  const normalQuestion = string(raw.normal?.question);
  const counterexampleQuestion = string(raw.counterexample?.question);
  const statement = string(raw.true_false?.statement);
  const mcStem = string(raw.multiple_choice?.question);
  const options = list(raw.multiple_choice?.options).map((option) => ({
    label: string(option.label).toUpperCase(),
    text: string(option.text),
  }));
  const correctOption = string(raw.multiple_choice?.correct_option).toUpperCase();
  const counterexample = {
    flawType: string(raw.counterexample?.flaw_type) || "false_premise",
    falsePremise: string(raw.counterexample?.false_premise),
    whyFalse: string(raw.counterexample?.why_false),
    expectedCorrection: string(raw.counterexample?.expected_correction),
  };
  if (!normalQuestion || !counterexampleQuestion || !statement || !mcStem) throw new Error("question family has an empty question form");
  if (!counterexample.falsePremise || !counterexample.whyFalse || !counterexample.expectedCorrection) throw new Error("counterexample annotation is incomplete");
  if (typeof raw.true_false?.expected_answer !== "boolean") throw new Error("true/false expected_answer must be boolean");
  if (options.length !== 4 || options.some((option) => !option.text) || unique(options.map((o) => o.label)).sort().join("") !== "ABCD") {
    throw new Error("multiple choice requires four distinct options A-D");
  }
  if (!options.some((option) => option.label === correctOption)) throw new Error("multiple-choice correct_option is invalid");
  if (/\b(counterexample|false premise|spot the error|find the error|deliberately false|intentionally wrong|why is (?:this|the claim|the premise) wrong)\b/i.test(counterexampleQuestion)) {
    throw new Error("counterexample wording reveals its hidden error role");
  }
  for (const question of [normalQuestion, counterexampleQuestion, statement, mcStem]) {
    if (/\b(according to the (?:passage|text|source|chunk)|in this (?:passage|chunk|section)|the (?:passage|chunk|source) (?:states|explains)|logic (?:chain|network)|book framework)\b/i.test(question)) {
      throw new Error(`question is not context-independent: ${question.slice(0, 100)}`);
    }
  }
  return {
    normal: {
      question: normalQuestion,
      evidenceQuotes: list(raw.normal?.evidence_quotes).map(string).filter(Boolean).slice(0, 4),
    },
    counterexample: {
      question: counterexampleQuestion,
      evidenceQuotes: list(raw.counterexample?.evidence_quotes).map(string).filter(Boolean).slice(0, 4),
      ...counterexample,
    },
    trueFalse: {
      statement,
      expectedAnswer: raw.true_false.expected_answer,
      rationale: string(raw.true_false?.rationale),
    },
    multipleChoice: {
      question: mcStem,
      options,
      correctOption,
      rationale: string(raw.multiple_choice?.rationale),
    },
  };
}

function familyQuestionText(family, kind) {
  if (kind === "normal") return family.normal.question;
  if (kind === "counterexample") return family.counterexample.question;
  if (kind === "trueFalse") return `Determine whether the following statement is true or false, and justify your judgment: ${family.trueFalse.statement}`;
  return `${family.multipleChoice.question}\n\n${family.multipleChoice.options.map((option) => `${option.label}. ${option.text}`).join("\n")}`;
}

function logicContextFor(framework, role, logic, chain) {
  return [
    "# Shared reasoning context",
    `Book purpose: ${framework.bookPurpose}`,
    `Chunk task: ${logic.actualChunkTask}`,
    `Chunk role: ${role?.roleInChapter || ""}`,
    `Core reasoning chain — ${chain.title}`,
    `Problem: ${chain.problem}`,
    `Reasoning: ${chain.reasoning}`,
    `Result: ${chain.result}`,
    `Conditions: ${chain.conditions.join("; ") || "As stated in the source."}`,
    `Why central: ${chain.importance}`,
  ].join("\n\n");
}

function variantQuestionRecord({ book, chunk, framework, role, logic, chain, family, kind, sourceParagraphs }) {
  const familyId = `${chunk.chunkId}::${chain.chainId}`;
  const questionId = `${familyId}::${kind}`;
  const counterexample = kind === "counterexample" ? {
    flawType: family.counterexample.flawType,
    falsePremise: family.counterexample.falsePremise,
    whyFalse: family.counterexample.whyFalse,
    expectedCorrection: family.counterexample.expectedCorrection,
  } : null;
  return {
    questionId,
    id: questionId,
    planId: questionId,
    familyId,
    chainId: chain.chainId,
    assessmentKind: kind,
    questionType: "single",
    generationType: "logic_family",
    question: familyQuestionText(family, kind),
    evidenceQuotes: kind === "normal" ? family.normal.evidenceQuotes : kind === "counterexample" ? family.counterexample.evidenceQuotes : [],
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
    knowledgeId: `${chunk.chunkId}::${chain.chainId}`,
    knowledgeTargets: [{ knowledgeId: `${chunk.chunkId}::${chain.chainId}`, proposition: `${chain.reasoning} Therefore: ${chain.result}` }],
    logicContext: logicContextFor(framework, role, logic, chain),
    sourceParagraphs,
    sourceContexts: [{ chunkId: chunk.chunkId, bookId: book.id, chunkTitle: chunk.title, knowledgeId: `${chunk.chunkId}::${chain.chainId}`, paragraphIds: sourceParagraphs.map((p) => p.paragraphId) }],
    track: "logic-chain",
    counterexample,
    counterexampleCheck: null,
    attempt: 1,
    status: "accepted",
    businessStatus: "accepted",
    valueCheck: { keep: true, reason: "accepted by logic-family audit" },
    formatCheck: { passed: true, reason: "accepted by logic-family audit" },
    createdAt: new Date().toISOString(),
  };
}

function addFamilyDownstream(ctx, parentTaskId, records, familyId, bookId) {
  for (const record of records) addQuestionDownstreamTasks(ctx, parentTaskId, record, bookId);
  const completionTasks = [];
  for (const record of records) {
    completionTasks.push({
      id: TASK_IDS.thinkingQuestion(record.questionId),
      type: "thinkingQuestion",
      bookId,
      spaceId: bookId,
      payload: { questionId: record.questionId, spaceId: bookId, bookId },
      deps: [TASK_IDS.answerQuestion(record.questionId)],
    });
    completionTasks.push({
      id: TASK_IDS.finalStatsQuestion(record.questionId),
      type: "finalStatsQuestion",
      bookId,
      spaceId: bookId,
      payload: { questionId: record.questionId, spaceId: bookId, bookId },
      deps: [TASK_IDS.classifyQuestion(record.questionId), TASK_IDS.thinkingQuestion(record.questionId)],
    });
  }
  ctx.tasks.addMany(completionTasks);
  ctx.tasks.add({
    id: TASK_IDS.finalFamily(familyId),
    type: "finalFamily",
    bookId,
    spaceId: bookId,
    payload: { familyId, bookId },
    deps: records.map((record) => TASK_IDS.finalStatsQuestion(record.questionId)),
  });
}

async function generateFamily({ ctx, book, chunk, framework, role, logic, chain, sourceParagraphs }) {
  const familyId = `${chunk.chunkId}::${chain.chainId}`;
  const payload = {
    book_purpose: framework.bookPurpose,
    chunk_task: logic.actualChunkTask,
    chunk_role: role,
    reasoning_chain: chain,
    source_paragraphs: sourceParagraphs.map((p) => ({ paragraphId: p.paragraphId, text: p.text })),
  };
  let feedback = "";
  const maxAttempts = validationAttempts(ctx, "question");
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let family;
    try {
      let prompt = ctx.prompts.newPrompt("logic-question-family", { payload: JSON.stringify(payload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nRegenerate the complete four-form family around the same chain.`;
      const raw = await callJson(ctx, {
        role: "questionFamilyGeneration",
        prompt,
        maxTokens: 12288,
        meta: { artifact: "logic-question-family", familyId, attempt },
      });
      family = normalizeFamily(raw);
      const auditPayload = { reasoning_chain: chain, source_paragraphs: payload.source_paragraphs, generated_family: raw };
      const audit = await callJson(ctx, {
        role: "questionFamilyJudge",
        prompt: ctx.prompts.newPrompt("logic-question-family-check", { payload: JSON.stringify(auditPayload, null, 1) }),
        maxTokens: 6144,
        cache: false,
        meta: { artifact: "logic-question-family-check", familyId, attempt },
      });
      if (audit.passed !== true) throw new Error(list(audit.issues).map(string).filter(Boolean).join("; ") || "family auditor rejected the family");
      return { family, audit, attempt };
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw new Error(`Logic family ${familyId} failed after ${maxAttempts} attempts: ${feedback}`);
    }
  }
  throw new Error(`Logic family ${familyId} was not generated`);
}

const ASSESSMENT_KINDS = ["qa", "trueFalse", "singleChoice", "multiChoice"];
const ASSESSMENT_LEAKAGE_RE = /\b(according to the (?:passage|text|source|chunk|section|excerpt)|in this (?:passage|chunk|section|excerpt)|the (?:passage|chunk|source|excerpt) (?:states|explains|mentions|provides)|logic (?:chain|network)|narrative (?:chain|logic)|book framework|segment\s+S\d+|起分段|主旋律|逻辑链)\b|根据原文|原文中/i;

function canonicalAssessmentKind(value) {
  const key = string(value).replace(/[\s_-]+/g, "").toLowerCase();
  if (["qa", "normal", "question", "openended", "openquestion"].includes(key)) return "qa";
  if (["truefalse", "judgment", "judgement", "boolean"].includes(key)) return "trueFalse";
  if (["singlechoice", "choice", "singleselect", "singleoption"].includes(key)) return "singleChoice";
  if (["multichoice", "multiplechoice", "multiselect", "multipleselect", "selectall"].includes(key)) return "multiChoice";
  return null;
}

function assertSelfContained(text, label) {
  if (!text || text.length < 12) throw new Error(`${label} is missing or too short`);
  if (ASSESSMENT_LEAKAGE_RE.test(text)) throw new Error(`${label} references source/chunk/logic metadata: ${text.slice(0, 100)}`);
}

function normalizeOptionLabel(value) {
  const raw = string(value).toUpperCase();
  if (/^[A-E]$/.test(raw)) return raw;
  const match = raw.match(/(?:^|[^A-Z])([A-E])(?:$|[^A-Z])/);
  return match ? match[1] : "";
}

function normalizeChoiceOptions(rawOptions, allowedCounts, label) {
  const raw = list(rawOptions);
  if (!allowedCounts.includes(raw.length)) throw new Error(`${label} requires ${allowedCounts.join(" or ")} options, got ${raw.length}`);
  const options = raw.map((option, index) => ({
    label: String.fromCharCode(65 + index),
    text: string(option && typeof option === "object" ? option.text || option.option || option.content : option),
  }));
  if (options.some((option) => !option.text)) throw new Error(`${label} has an empty option text`);
  if (new Set(options.map((option) => option.text.toLowerCase())).size !== options.length) {
    throw new Error(`${label} options must be distinct`);
  }
  return options;
}

function resolveAssessmentSegmentId(obj, segmentMap, chunk, evidenceQuotes) {
  const validIds = new Set(segmentMap.map((seg) => String(seg.segmentId)));
  const requested = string(obj.segment_id || obj.segmentId);
  if (validIds.has(requested)) return requested;
  if (chunk && Array.isArray(chunk.paragraphs) && evidenceQuotes.length) {
    let bestId = null;
    let bestScore = 0;
    for (const seg of segmentMap) {
      const pids = new Set(seg.paragraphIds || []);
      const text = chunk.paragraphs.filter((p) => pids.has(p.paragraphId)).map((p) => p.text).join("\n").toLowerCase();
      let score = 0;
      for (const quote of evidenceQuotes) {
        const needle = quote.toLowerCase().slice(0, 80);
        if (needle && text.includes(needle)) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        bestId = String(seg.segmentId);
      }
    }
    if (bestId) return bestId;
  }
  return String(segmentMap[Math.floor(segmentMap.length / 2)].segmentId);
}

function normalizeAssessmentSet(raw, logic, chunk = null) {
  const segmentMap = Array.isArray(logic.segmentMap) ? logic.segmentMap : [];
  if (!segmentMap.length) throw new Error("narrative logic has no segmentMap for assessment generation");
  const byKind = new Map();
  for (const item of list(raw.items)) {
    if (!item || typeof item !== "object") continue;
    const kind = canonicalAssessmentKind(item.kind || item.type || item.assessment_kind);
    if (kind && !byKind.has(kind)) byKind.set(kind, item);
  }
  const named = [
    ["qa", [raw.qa, raw.normal]],
    ["trueFalse", [raw.trueFalse, raw.true_false, raw.judgment]],
    ["singleChoice", [raw.singleChoice, raw.single_choice]],
    ["multiChoice", [raw.multiChoice, raw.multi_choice, raw.multipleChoice, raw.multiple_choice]],
  ];
  for (const [kind, candidates] of named) {
    if (byKind.has(kind)) continue;
    const hit = candidates.find((candidate) => candidate && typeof candidate === "object");
    if (hit) byKind.set(kind, hit);
  }

  const items = ASSESSMENT_KINDS.map((kind) => {
    const obj = byKind.get(kind);
    if (!obj) throw new Error(`assessment set is missing kind ${kind}`);
    const evidenceQuotes = list(obj.evidence_quotes || obj.evidenceQuotes).map(string).filter(Boolean).slice(0, 4);
    const segmentId = resolveAssessmentSegmentId(obj, segmentMap, chunk, evidenceQuotes);
    if (kind === "qa") {
      const question = string(obj.question);
      assertSelfContained(question, "qa question");
      return { kind, segmentId, question, evidenceQuotes, focusPoint: string(obj.focus_point || obj.focusPoint) };
    }
    if (kind === "trueFalse") {
      const statement = string(obj.statement || obj.question);
      assertSelfContained(statement, "true/false statement");
      const rawExpected = obj.expected_answer ?? obj.expectedAnswer;
      if (typeof rawExpected !== "boolean") throw new Error("true/false expected_answer must be boolean");
      const rationale = string(obj.rationale);
      if (!rationale) throw new Error("true/false rationale is missing");
      return { kind, segmentId, statement, expectedAnswer: rawExpected, rationale, evidenceQuotes };
    }
    if (kind === "singleChoice") {
      const stem = string(obj.question || obj.stem);
      assertSelfContained(stem, "single-choice stem");
      const options = normalizeChoiceOptions(obj.options, [4], "singleChoice");
      const correctOption = normalizeOptionLabel(obj.correct_option ?? obj.correctOption);
      if (!correctOption) throw new Error("singleChoice correct_option is invalid");
      const rationale = string(obj.rationale);
      if (!rationale) throw new Error("singleChoice rationale is missing");
      return { kind, segmentId, question: stem, options, correctOption, rationale, evidenceQuotes };
    }
    const stem = string(obj.question || obj.stem);
    assertSelfContained(stem, "multi-choice stem");
    const options = normalizeChoiceOptions(obj.options, [4, 5], "multiChoice");
    const rawCorrect = obj.correct_options ?? obj.correctOptions;
    const correctList = Array.isArray(rawCorrect)
      ? rawCorrect.map(normalizeOptionLabel)
      : typeof rawCorrect === "string"
        ? rawCorrect.toUpperCase().split(/[^A-E]+/).map(normalizeOptionLabel)
        : [];
    const wanted = new Set(correctList.filter(Boolean));
    const correctOptions = options.map((option) => option.label).filter((label) => wanted.has(label));
    if (correctOptions.length < 2 || correctOptions.length >= options.length) {
      throw new Error("multiChoice requires at least two correct options and at least one incorrect option");
    }
    const rationale = string(obj.rationale);
    if (!rationale) throw new Error("multiChoice rationale is missing");
    return { kind, segmentId, question: stem, options, correctOptions, rationale, evidenceQuotes };
  });

  return { setSummary: string(raw.set_summary || raw.setSummary), items };
}

function assessmentQuestionText(item) {
  if (item.kind === "qa") return item.question;
  if (item.kind === "trueFalse") {
    return `Determine whether the following statement is true or false, and justify your judgment: ${item.statement}`;
  }
  const instruction = item.kind === "multiChoice" ? "Select all correct options." : "Select the single correct option.";
  return `${item.question}\n\n${instruction}\n\n${item.options.map((option) => `${option.label}. ${option.text}`).join("\n\n")}`;
}

function narrativeLogicContext(framework, role, logic, seg) {
  return [
    "# Narrative reasoning context",
    `Book purpose: ${framework.bookPurpose || ""}`,
    `Chapter role: ${logic.chapterRole || ""}`,
    `Chunk main thread: ${role?.mainThread || logic.mainTheme || ""}`,
    `Confirmed chunk task: ${logic.chunkRoleConfirmed || logic.mainTheme || ""}`,
    `Chunk narrative chain:\n${(logic.narrativeChain || []).map((step, index) => `${index + 1}. ${step}`).join("\n")}`,
    `Focus segment ${seg.segmentId} narrative role: ${seg.role}`,
    `Focus segment summary: ${seg.summary}`,
  ].join("\n\n");
}

function assessmentQuestionRecord({ book, chunk, framework, role, logic, item, setIndex }) {
  const seg = logic.segmentMap.find((candidate) => candidate.segmentId === item.segmentId) || logic.segmentMap[0];
  const segPids = new Set(seg.paragraphIds || []);
  let sourceParagraphs = chunk.paragraphs.filter((paragraph) => segPids.has(paragraph.paragraphId));
  if (!sourceParagraphs.length) sourceParagraphs = chunk.paragraphs.filter((p) => p.paragraphId === seg.startParagraphId);
  if (!sourceParagraphs.length) sourceParagraphs = chunk.paragraphs.slice(0, 5);
  const familyId = `${chunk.chunkId}::assess${setIndex + 1}`;
  const questionId = `${familyId}::${item.kind}`;
  const knowledgeId = `${chunk.chunkId}::${seg.segmentId}`;
  const metaBase = { kind: item.kind, focusPoint: item.focusPoint || item.focus_point || "" };
  const assessmentMeta =
    item.kind === "qa"
      ? { ...metaBase }
      : item.kind === "trueFalse"
        ? { ...metaBase, statement: item.statement, expectedAnswer: item.expectedAnswer, rationale: item.rationale }
        : item.kind === "singleChoice"
          ? { ...metaBase, stem: item.question, options: item.options, correctOption: item.correctOption, rationale: item.rationale }
          : { ...metaBase, stem: item.question, options: item.options, correctOptions: item.correctOptions, rationale: item.rationale };
  return {
    questionId,
    id: questionId,
    planId: questionId,
    familyId,
    setIndex: setIndex + 1,
    segmentId: seg.segmentId,
    segmentIds: [seg.segmentId],
    assessmentKind: item.kind,
    questionType: "single",
    generationType: "logic_assessment",
    question: assessmentQuestionText(item),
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
    knowledgeId,
    knowledgeTargets: [{ knowledgeId, proposition: seg.summary || logic.mainTheme || "" }],
    logicContext: narrativeLogicContext(framework, role, logic, seg),
    sourceParagraphs,
    sourceContexts: [{ chunkId: chunk.chunkId, bookId: book.id, chunkTitle: chunk.title, knowledgeId, paragraphIds: sourceParagraphs.map((p) => p.paragraphId) }],
    track: "logic-assessment",
    counterexample: null,
    counterexampleCheck: null,
    attempt: 1,
    status: "accepted",
    businessStatus: "accepted",
    valueCheck: { keep: true, reason: "accepted by four-type narrative assessment audit" },
    formatCheck: { passed: true, reason: "accepted by four-type narrative assessment audit" },
    createdAt: new Date().toISOString(),
  };
}

function addAssessmentDownstream(ctx, parentTaskId, records, bookId) {
  for (const record of records) addQuestionDownstreamTasks(ctx, parentTaskId, record, bookId);
  const completionTasks = [];
  for (const record of records) {
    completionTasks.push({
      id: TASK_IDS.thinkingQuestion(record.questionId),
      type: "thinkingQuestion",
      bookId,
      spaceId: bookId,
      payload: { questionId: record.questionId, spaceId: bookId, bookId },
      deps: [TASK_IDS.answerQuestion(record.questionId)],
    });
    completionTasks.push({
      id: TASK_IDS.finalStatsQuestion(record.questionId),
      type: "finalStatsQuestion",
      bookId,
      spaceId: bookId,
      payload: { questionId: record.questionId, spaceId: bookId, bookId },
      deps: [TASK_IDS.classifyQuestion(record.questionId), TASK_IDS.thinkingQuestion(record.questionId)],
    });
  }
  ctx.tasks.addMany(completionTasks);
}

async function generateAssessmentSet({ ctx, book, chunk, framework, role, logic, setIndex }) {
  const setId = `${chunk.chunkId}::assess${setIndex + 1}`;
  const segmentsPayload = logic.segmentMap.map((seg) => {
    const pids = new Set(seg.paragraphIds || []);
    return {
      segment_id: seg.segmentId,
      start_paragraph_id: seg.startParagraphId,
      end_paragraph_id: seg.endParagraphId,
      start_order: seg.startOrder,
      end_order: seg.endOrder,
      role: seg.role,
      summary: seg.summary,
      transition: seg.transition || "",
      text: chunk.paragraphs.filter((p) => pids.has(p.paragraphId)).map((p) => p.text).join("\n\n"),
    };
  });
  const payload = {
    book_purpose: framework.bookPurpose,
    chapter: logic.chapter || "",
    chapter_role: logic.chapterRole || "",
    chunk_role: role || logic.assignedChunkRole || null,
    main_theme: logic.mainTheme,
    chunk_role_confirmed: logic.chunkRoleConfirmed,
    narrative_chain: logic.narrativeChain || [],
    narrative_features: logic.narrativeFeatures || [],
    set_index: setIndex + 1,
    segments: segmentsPayload,
  };
  let feedback = "";
  const maxAttempts = validationAttempts(ctx, "question");
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let prompt = ctx.prompts.newPrompt("logic-question-family", { payload: JSON.stringify(payload, null, 1) });
      if (feedback) prompt += `\n\n## Previous attempt repair\n${feedback}\nRegenerate the complete four-type assessment set with all four items fixed.`;
      const raw = await callJson(ctx, {
        role: "questionFamilyGeneration",
        prompt,
        maxTokens: 12288,
        meta: { artifact: "logic-question-family", setId, attempt },
      });
      const assessment = normalizeAssessmentSet(raw, logic, chunk);
      if (logic.segmentMap.length >= 4 && new Set(assessment.items.map((item) => item.segmentId)).size < 4) {
        throw new Error("the four items must be placed on four different segment_id values");
      }
      const auditPayload = {
        main_theme: logic.mainTheme,
        chunk_role_confirmed: logic.chunkRoleConfirmed,
        narrative_chain: logic.narrativeChain || [],
        segments: segmentsPayload,
        generated_assessment: assessment,
      };
      const audit = await callJson(ctx, {
        role: "questionFamilyJudge",
        prompt: ctx.prompts.newPrompt("logic-question-family-check", { payload: JSON.stringify(auditPayload, null, 1) }),
        maxTokens: 6144,
        cache: false,
        meta: { artifact: "logic-question-family-check", setId, attempt },
      });
      if (audit.passed !== true) throw new Error(list(audit.issues).map(string).filter(Boolean).join("; ") || "four-type assessment auditor rejected the set");
      return { assessment, audit, attempt };
    } catch (error) {
      feedback = error.message;
      if (attempt === maxAttempts) throw new Error(`Four-type assessment set ${setId} failed after ${maxAttempts} attempts: ${feedback}`);
    }
  }
  throw new Error(`Four-type assessment set ${setId} was not generated`);
}

async function runNarrativeAssessmentSets(task, ctx, { book, chunk, logic, framework, role }) {
  const chunkId = chunk.chunkId;
  const configuredSets = Number(ctx.config.logicFirst?.assessmentSetsPerChunk);
  const setCount = Number.isFinite(configuredSets) && configuredSets > 0 ? Math.min(4, Math.floor(configuredSets)) : 1;
  const createdSets = [];
  const createdQuestions = [];
  for (let setIndex = 0; setIndex < setCount; setIndex++) {
    const { assessment, audit, attempt } = await generateAssessmentSet({ ctx, book, chunk, framework, role, logic, setIndex });
    const familyId = `${chunkId}::assess${setIndex + 1}`;
    const blueprint = {
      familyId,
      id: familyId,
      schemaVersion: "chunk-assessment-set-v1",
      bookId: book.id,
      chunkId,
      chunkTitle: chunk.title,
      logicId: logic.logicId,
      setIndex: setIndex + 1,
      setSummary: assessment.setSummary,
      forms: Object.fromEntries(assessment.items.map((item) => [item.kind, item])),
      audit,
      attempt,
      status: "accepted",
      createdAt: new Date().toISOString(),
    };
    artifacts.append(book, ctx.runId, "questionFamily", blueprint);
    const records = assessment.items.map((item) => assessmentQuestionRecord({ book, chunk, framework, role, logic, item, setIndex }));
    for (const record of records) artifacts.append(book, ctx.runId, "question", record);
    addAssessmentDownstream(ctx, task.id, records, book.id);
    createdSets.push(familyId);
    createdQuestions.push(...records.map((record) => record.questionId));
  }
  const now = new Date().toISOString();
  const current = new Set(createdQuestions);
  for (const previous of artifacts.readQuestions(book, ctx.runId)) {
    const isLogicAssessment = previous.generationType === "logic_assessment" || previous.generationType === "logic_family";
    if (previous.chunkId !== chunkId || !isLogicAssessment || previous.status !== "accepted" || current.has(previous.questionId)) continue;
    artifacts.append(book, ctx.runId, "question", { ...previous, status: "rejected", businessStatus: "superseded-by-family-rerun", supersededAt: now });
  }
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  ctx.logger.withStage("step04-assessment-sets").success(
    `created ${createdSets.length} four-type assessment set(s) (${createdQuestions.length} questions: QA / trueFalse / singleChoice / multiChoice; Basic=0) for ${chunkId}`
  );
  return {
    stats: { assessmentSets: createdSets.length, questions: createdQuestions.length, kindsPerSet: ASSESSMENT_KINDS.length, basic: 0 },
    familyIds: createdSets,
    acceptedIds: createdQuestions,
  };
}

async function questionFamilyChunk(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const chunkId = task.payload.chunkId;
  const chunk = artifacts.readChunks(book, ctx.runId).find((row) => row.chunkId === chunkId);
  if (chunk && (chunk.previewOnly === true || chunk.processable === false)) throw new Error(`Chunk ${chunkId} is preview-only and must not be processed.`);
  const logic = artifacts.readChunkLogic(book, ctx.runId, chunkId);
  const framework = artifacts.readBookFramework(book, ctx.runId);
  if (!chunk || !logic || !framework) throw new Error(`Question family prerequisites missing for ${chunkId}`);
  const role = frameworkRoleFor(framework, chunkId);
  if (Array.isArray(logic.segmentMap) && logic.segmentMap.length) {
    return require("./segment-assessment").runSegmentAssessments(task, ctx, { book, chunk, logic, framework, role });
  }
  if (!Array.isArray(logic.keyChains) || !logic.keyChains.length) {
    throw new Error(`Chunk ${chunkId} has narrative-only logic (no segmentMap/keyChains); pipeline is paused after logicChunk`);
  }
  const configured = Number(ctx.config.logicFirst?.familiesPerChunk);
  const limit = Number.isFinite(configured) && configured > 0 ? Math.floor(configured) : logic.keyChains.length;
  const chains = logic.keyChains.slice(0, limit);
  const createdFamilies = [];
  const createdQuestions = [];
  for (const chain of chains) {
    const familyId = `${chunkId}::${chain.chainId}`;
    const sourceParagraphs = sourceParagraphsForChain(chunk, logic, chain);
    const { family, audit, attempt } = await generateFamily({ ctx, book, chunk, framework, role, logic, chain, sourceParagraphs });
    const blueprint = {
      familyId,
      id: familyId,
      bookId: book.id,
      chunkId,
      chunkTitle: chunk.title,
      chainId: chain.chainId,
      chain,
      logicId: logic.logicId,
      sourceParagraphs,
      forms: family,
      audit,
      attempt,
      status: "accepted",
      createdAt: new Date().toISOString(),
    };
    artifacts.append(book, ctx.runId, "questionFamily", blueprint);
    const kinds = ["normal", "counterexample", "trueFalse", "multipleChoice"];
    const records = kinds.map((kind) => variantQuestionRecord({ book, chunk, framework, role, logic, chain, family, kind, sourceParagraphs }));
    for (const record of records) artifacts.append(book, ctx.runId, "question", record);
    addFamilyDownstream(ctx, task.id, records, familyId, book.id);
    createdFamilies.push(familyId);
    createdQuestions.push(...records.map((record) => record.questionId));
  }
  const now = new Date().toISOString();
  const current = new Set(createdQuestions);
  for (const previous of artifacts.readQuestions(book, ctx.runId)) {
    if (previous.chunkId !== chunkId || previous.generationType !== "logic_family" || previous.status !== "accepted" || current.has(previous.questionId)) continue;
    artifacts.append(book, ctx.runId, "question", { ...previous, status: "rejected", businessStatus: "superseded-by-family-rerun", supersededAt: now });
  }
  ctx.outputs?.overview?.refreshBook(book.id);
  ctx.outputs?.stats?.refreshSpace(book.id);
  ctx.outputs?.stats?.refreshOverall();
  ctx.logger.withStage("step04-question-families").success(`created ${createdFamilies.length} logic families (${createdQuestions.length} questions; Basic=0) for ${chunkId}`);
  return { stats: { families: createdFamilies.length, questions: createdQuestions.length, basic: 0 }, familyIds: createdFamilies, acceptedIds: createdQuestions };
}

function markdownFamily(record) {
  const lines = [
    `## ${record.chunkTitle} · ${record.chain.title}`,
    "",
    `- 分块：${record.chunkId}`,
    `- 链条：${record.chain.reasoning}`,
    `- 结论：${record.chain.result}`,
    `- 条件：${record.chain.conditions.join("；") || "原文给定条件"}`,
    "",
    "### 1. 问题",
    "",
    record.question,
    "",
    "### 2. 思考",
    "",
    record.thinking,
    "",
    "### 3. 回答",
    "",
    record.answer,
    "",
    "### 4. 问题反例",
    "",
    record.counterexampleQuestion,
    "",
    "### 5. 反例的思考",
    "",
    record.counterexampleThinking,
    "",
    "### 6. 反例的回答",
    "",
    record.counterexampleAnswer,
    "",
    "### 7. 判断题",
    "",
    record.judgment.question,
    "",
    `**判断回答：** ${record.judgment.answer}`,
    "",
    `**内部预期：** ${record.judgment.expectedAnswer ? "正确" : "错误"}。${record.judgment.rationale}`,
    "",
    "<details><summary>判断题思考</summary>",
    "",
    record.judgment.thinking,
    "",
    "</details>",
    "",
    "### 8. 选择题",
    "",
    record.multipleChoice.question,
    "",
    `**选择题回答：** ${record.multipleChoice.answer}`,
    "",
    `**内部答案：** ${record.multipleChoice.correctOption}。${record.multipleChoice.rationale}`,
    "",
    "<details><summary>选择题思考</summary>",
    "",
    record.multipleChoice.thinking,
    "",
    "</details>",
    "",
  ];
  return lines.join("\n");
}

function refreshFamilyMarkdown(book, runId) {
  const records = artifacts.readLogicFamilies(book, runId).filter((row) => row.status === "completed");
  records.sort((a, b) => String(a.chunkId).localeCompare(String(b.chunkId), undefined, { numeric: true }) || String(a.familyId).localeCompare(String(b.familyId)));
  const text = [
    "# 逻辑链问题族产物",
    "",
    "同一核心逻辑链派生四种题型；正常题、反例题、判断题和选择题均独立生成回答与思考。",
    "",
    ...records.map(markdownFamily),
  ].join("\n");
  const stepPath = stepFile(book, "finalStatistics", runId, "logic-families.md");
  artifacts.writeTextFile(stepPath, text);
  const stablePath = path.join(book.outputDir, "logic-families.md");
  artifacts.writeTextFile(stablePath, text);
  return { stepPath, stablePath, count: records.length };
}

async function finalFamily(task, ctx) {
  const book = ctx.bookSpace(task.bookId);
  const { familyId } = task.payload;
  const blueprint = artifacts.readQuestionFamily(book, ctx.runId, familyId);
  if (!blueprint || blueprint.status !== "accepted") throw new Error(`Accepted question family not found: ${familyId}`);
  const finals = new Map(artifacts.readFinalQA(book, ctx.runId).map((row) => [row.questionId, row]));
  const get = (kind) => {
    const row = finals.get(`${familyId}::${kind}`);
    if (!row || row.status !== "completed") throw new Error(`Final ${kind} QA missing for ${familyId}`);
    return row;
  };
  const normal = get("normal");
  const counterexample = get("counterexample");
  const judgment = get("trueFalse");
  const choice = get("multipleChoice");
  const record = {
    familyId,
    id: familyId,
    bookId: book.id,
    chunkId: blueprint.chunkId,
    chunkTitle: blueprint.chunkTitle,
    chainId: blueprint.chainId,
    chain: blueprint.chain,
    question: normal.question,
    thinking: normal.thinking,
    answer: normal.answer,
    counterexampleQuestion: counterexample.question,
    counterexampleThinking: counterexample.thinking,
    counterexampleAnswer: counterexample.answer,
    judgment: {
      question: judgment.question,
      thinking: judgment.thinking,
      answer: judgment.answer,
      expectedAnswer: blueprint.forms.trueFalse.expectedAnswer,
      rationale: blueprint.forms.trueFalse.rationale,
    },
    multipleChoice: {
      question: choice.question,
      thinking: choice.thinking,
      answer: choice.answer,
      options: blueprint.forms.multipleChoice.options,
      correctOption: blueprint.forms.multipleChoice.correctOption,
      rationale: blueprint.forms.multipleChoice.rationale,
    },
    counterexampleEvaluation: counterexample.counterexampleEvaluation || null,
    sourceParagraphs: blueprint.sourceParagraphs,
    status: "completed",
    createdAt: new Date().toISOString(),
  };
  artifacts.append(book, ctx.runId, "logicFamily", record);
  const jsonPath = stepFile(book, "finalStatistics", ctx.runId, "logic-families", `${safeFilename(familyId)}.json`);
  writeJson(jsonPath, record);
  const markdown = refreshFamilyMarkdown(book, ctx.runId);
  ctx.logger.withStage("step10-logic-family").success(`eight-field family completed: ${familyId}`);
  return { artifacts: { json: jsonPath, markdown: markdown.stepPath, stableMarkdown: markdown.stablePath }, stats: { outputFields: 8 } };
}

module.exports = {
  frameworkBook,
  logicChunk,
  questionFamilyChunk,
  finalFamily,
  normalizeChapters,
  normalizeNarrativeLogic,
  normalizeFamily,
  normalizeAssessmentSet,
  assessmentQuestionText,
  familyQuestionText,
  markdownFamily,
  refreshFamilyMarkdown,
  sourceParagraphsForChain,
  ASSESSMENT_KINDS,
  ASSESSMENT_LEAKAGE_RE,
  assertSelfContained,
  normalizeOptionLabel,
  normalizeChoiceOptions,
  narrativeLogicContext,
};

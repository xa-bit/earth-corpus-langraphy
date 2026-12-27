"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig, BOOK_A, BOOK_B } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");
const { getLocalPreview } = require("../../src/workflow/services/local-preview");
const { loadManifest, getArtifactRows } = require("../../src/workflow/services/run-artifacts");
const artifacts = require("../../src/workflow/stages/artifacts");
const { getLocalReview } = require("../../src/workflow/services/book-review");
const { writeChunkPreviews, chunkPreviewFile, buildReviewRows, previewHtml } = require("../../src/workflow/services/chunk-preview");
const { mathAspectPlansFor } = require("../../src/workflow/stages/questions");
const { sourceParagraphsFor } = require("../../src/workflow/stages/knowledge");

test("local stage preview shows placeholders, all-stage data and is independent per chunk", async (t) => {
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-local-preview-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);

  // The real try/book layout has the original Markdown under each book folder.
  fs.writeFileSync(path.join(ws.outputRoot, "Book A", "Book A.md"), BOOK_A, "utf8");
  fs.writeFileSync(path.join(ws.outputRoot, "Book B", "Book B.md"), BOOK_B, "utf8");

  const before = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.equal(before.books.length, 2);
  assert.equal(before.book.runId, null);
  assert.ok(before.stages.every((stage) => stage.status === "pending"));
  assert.equal(before.chunk, null);

  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "preview-run",
  });
  const full = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(full.exitCode, 0, JSON.stringify(full.summary.errors || [], null, 2));
  const reviewFile = path.join(ws.outputRoot, "Book A", "earth corpus graphy", "review.md");
  assert.ok(fs.existsSync(reviewFile), "run finalization should write review.md");
  assert.match(fs.readFileSync(reviewFile, "utf8"), /Artifact Review/);
  const reviewState = getLocalReview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.ok(reviewState.review && reviewState.docs.some((doc) => doc.id === "review"));

  const preview = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A" });
  assert.equal(preview.book.runId, "preview-run");
  assert.ok(preview.book.chunks.length > 1);
  assert.ok(preview.chunk);
  assert.ok(preview.chunk.knowledge.length > 0);
  assert.ok(preview.chunk.questions.length > 0);
  assert.ok(preview.chunk.answers.length > 0);
  assert.ok(preview.chunk.thinking.length > 0);

  // Artifacts chunks use summary rows first, then one full detail on demand.
  const manifest = loadManifest(ws.outputRoot, "preview-run");
  const bookSpace = manifest.books.find((b) => b.bookId === "Book A");
  const autoPreview = chunkPreviewFile(bookSpace, preview.chunk.chunkId);
  assert.ok(fs.existsSync(autoPreview), "run finalization should write per-chunk preview files");
  const previewHtml = fs.readFileSync(autoPreview, "utf8");
  assert.match(previewHtml, /Chunk 内问题/);
  assert.match(previewHtml, /跨 chunk 问题/);
  assert.match(previewHtml, /原文/);
  assert.match(previewHtml, /Answer/);
  assert.match(previewHtml, /Thinking/);
  assert.match(previewHtml, /data-preview-layout="stacked" data-preview-mode="within"/);
  assert.match(previewHtml, /data-preview-layout="stacked" data-preview-mode="cross"/);
  assert.equal(previewHtml.includes('<table class="alignment-table"'), false, "preview must use stacked sections, not side-by-side table columns");
  assert.match(previewHtml, /data-toggle-section aria-expanded="false"/);
  assert.match(previewHtml, /class="section-generated"[^>]*data-generated-panel hidden/);
  assert.match(previewHtml, /原文优先/);
  assert.match(previewHtml, /class="qa-stack"/, "Thinking and Answer must stack vertically");
  assert.equal(previewHtml.includes("grid-template-columns:1fr 1fr; gap:10px"), false, "Q&A must not use the old side-by-side grid");
  const firstThinking = previewHtml.indexOf("<h4>Thinking</h4>");
  const firstAnswer = previewHtml.indexOf("<h4>Answer</h4>");
  assert.ok(firstThinking > 0 && firstAnswer > firstThinking, "Thinking must appear before Answer in every question card");
  const questionStart = previewHtml.indexOf('<article class="question-card');
  assert.ok(questionStart >= 0 && previewHtml.indexOf("class=\"thinking-section\"", questionStart) < previewHtml.indexOf("class=\"answer-section\"", questionStart));
  assert.match(previewHtml, /每个知识点只出现一次/);
  assert.equal(previewHtml.includes("class=\"two-col\""), false, "preview must use one stacked column of collapsible sections");
  assert.equal(
    fs.readdirSync(path.dirname(autoPreview)).filter((name) => name.endsWith(".html")).length,
    preview.book.chunks.length
  );
  const chunkSummary = getArtifactRows(manifest, "preview-run", "chunks", { view: "summary", limit: 500 });
  assert.ok(chunkSummary.rows.length > 1);
  assert.equal(Object.hasOwn(chunkSummary.rows[0], "content"), false);
  assert.ok(chunkSummary.rows[0].contentPreview);
  const chunkDetail = getArtifactRows(manifest, "preview-run", "chunks", {
    chunkId: preview.chunk.chunkId,
    limit: 1,
  });
  assert.equal(chunkDetail.rows.length, 1);
  assert.equal(chunkDetail.rows[0].chunkId, preview.chunk.chunkId);
  assert.ok(chunkDetail.rows[0].content);

  const tasksFile = path.join(ws.outputRoot, "earth corpus graphy", "runs", "preview-run", "tasks.json");
  const taskRows = () => JSON.parse(fs.readFileSync(tasksFile, "utf8")).tasks;
  const chunkId = preview.chunk.chunkId;
  const otherChunkTask = taskRows().find(
    (task) => task.type === "knowledgeChunk" && task.bookId === "Book A" && task.payload.chunkId !== chunkId
  );
  assert.ok(otherChunkTask);
  const otherBefore = { status: otherChunkTask.status, result: otherChunkTask.result };

  const scoped = await runWorkflow({
    cliOptions: {
      mode: "task",
      runId: "preview-run",
      outputRoot: ws.outputRoot,
      node: "knowledgeChunk",
      bookId: "Book A",
      chunkId: "1",
    },
    userConfig: { models: config.models, modelAssignments: config.modelAssignments },
    quiet: true,
  });
  assert.equal(scoped.exitCode, 0, JSON.stringify(scoped.summary.errors || [], null, 2));
  const afterTask = taskRows().find((task) => task.type === "knowledgeChunk" && task.payload.chunkId === "Book A::c1");
  assert.equal(afterTask.status, "succeeded");
  const otherAfter = taskRows().find((task) => task.id === otherChunkTask.id);
  assert.equal(otherAfter.status, otherBefore.status);
  assert.equal(otherAfter.result.acceptedIds.length, otherBefore.result.acceptedIds.length);
  const after = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A", chunkId: "1" });
  assert.equal(after.chunk.chunkId, "Book A::c1");
  assert.equal(after.chunk.knowledge.length, afterTask.result.acceptedIds.length);

  const beforeSingleManifest = loadManifest(ws.outputRoot, "preview-run");
  const staleBook = beforeSingleManifest.books.find((b) => b.bookId === "Book A");
  const staleQuestionId = `${after.chunk.chunkId}::stale::plan:single::a1`;
  artifacts.append(staleBook, "preview-run", "question", {
    questionId: staleQuestionId,
    id: staleQuestionId,
    questionType: "single",
    status: "accepted",
    bookId: "Book A",
    chunkId: after.chunk.chunkId,
    question: "Stale accepted question from an older rerun?",
  });

  const singleOnly = await runWorkflow({
    cliOptions: {
      mode: "task",
      runId: "preview-run",
      outputRoot: ws.outputRoot,
      node: "questionChunk",
      bookId: "Book A",
      chunkId: "1",
    },
    userConfig: {
      models: config.models,
      modelAssignments: config.modelAssignments,
      question: { basic: false, single: true, counterexample: false, maxQuestionsPerChunk: 1 },
    },
    quiet: true,
  });
  assert.equal(singleOnly.exitCode, 0, JSON.stringify(singleOnly.summary.errors || [], null, 2));
  const afterSingle = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A", chunkId: "1" });
  assert.equal(afterSingle.chunk.questions.length, 1);
  assert.equal(afterSingle.chunk.questions[0].questionType, "single");
  const staleLatest = artifacts.readQuestions(staleBook, "preview-run").find((q) => q.questionId === staleQuestionId);
  assert.equal(staleLatest.status, "rejected");
  assert.equal(staleLatest.businessStatus, "superseded-by-rerun");
});


test("chunk preview groups a knowledge point with all cited source paragraphs and its questions once", () => {
  const paragraphs = [
    { paragraphId: "B::c1::p1", order: 1, text: "Paragraph one." },
    { paragraphId: "B::c1::p2", order: 2, text: "Paragraph two." },
    { paragraphId: "B::c1::p3", order: 3, text: "Paragraph three without records." },
  ];
  const knowledge = [
    { knowledgeId: "k1", sourceParagraphs: [{ paragraphId: "B::c1::p1" }, { paragraphId: "B::c1::p2" }] },
    { knowledgeId: "k2", sourceParagraphs: [{ paragraphId: "B::c1::p2" }] },
  ];
  const questions = [
    { questionId: "q1", knowledgeId: "k1" },
    // Legacy QA without direct knowledgeId inherits it from knowledgeTargets.
    { questionId: "q2", knowledgeTargets: [{ knowledgeId: "k2" }] },
    { questionId: "q3", knowledgeId: "k1", sourceParagraphs: [{ paragraphId: "B::c1::p1" }, { paragraphId: "B::c1::p2" }] },
  ];
  const rows = buildReviewRows({ paragraphs, knowledge, questions, knowledgeById: new Map(knowledge.map((k) => [k.knowledgeId, k])), mode: "within" });
  assert.deepEqual(rows.map((row) => row.kind), ["knowledge", "knowledge", "source"]);
  assert.deepEqual(rows[0].paragraphIds, ["B::c1::p1", "B::c1::p2"], "k1 owns one source group with both cited paragraphs");
  assert.deepEqual(rows[0].questions.map((q) => q.questionId), ["q1", "q3"], "all k1 questions appear once in the k1 row");
  assert.deepEqual(rows[1].paragraphIds, ["B::c1::p2"]);
  assert.deepEqual(rows[1].questions.map((q) => q.questionId), ["q2"]);
  assert.deepEqual(rows[2].paragraphIds, ["B::c1::p3"]);
  assert.equal(rows[2].questions.length, 0);
  // k1 is not duplicated as a separate row for p2; p2 is simply shared by both source groups.
  assert.equal(rows.filter((row) => row.knowledge && row.knowledge.knowledgeId === "k1").length, 1);
  assert.equal(rows.filter((row) => row.knowledge && row.knowledge.knowledgeId === "k2").length, 1);
});

test("chunk preview renders grouped source/artifact rows with shared colors, local question numbers, and placeholders", () => {
  const chunk = {
    chunkId: "Book B::c1",
    bookId: "Book B",
    order: 1,
    title: "Chapter 1",
    charLen: 120,
    paragraphs: [
      { paragraphId: "Book B::c1::p1", order: 1, text: "First source paragraph." },
      { paragraphId: "Book B::c1::p2", order: 2, text: "Second source paragraph." },
      { paragraphId: "Book B::c1::p3", order: 3, text: "Third source paragraph without generated records." },
    ],
  };
  const knowledge = [
    { knowledgeId: "k1", knowledgeType: "model", status: "accepted", proposition: "Point from the first two paragraphs.", sourceParagraphs: [{ paragraphId: "Book B::c1::p1" }, { paragraphId: "Book B::c1::p2" }] },
    { knowledgeId: "k2", knowledgeType: "model", status: "accepted", proposition: "Point from paragraph two only.", sourceParagraphs: [{ paragraphId: "Book B::c1::p2" }] },
  ];
  const questions = [
    { questionId: "q1", knowledgeId: "k1", questionType: "single", status: "accepted", question: "Advanced question from k1?", sourceParagraphs: [{ paragraphId: "Book B::c1::p1" }, { paragraphId: "Book B::c1::p2" }] },
    { questionId: "q2", knowledgeId: "k1", questionType: "basic", status: "accepted", question: "Simple question from k1?", sourceParagraphs: [{ paragraphId: "Book B::c1::p1" }, { paragraphId: "Book B::c1::p2" }] },
  ];
  const html = previewHtml({
    book: { bookId: "Book B" },
    runId: "run1",
    chunk,
    chunksById: new Map([[chunk.chunkId, chunk]]),
    withinKnowledge: knowledge,
    crossKnowledge: [],
    withinQuestions: questions,
    crossQuestions: [],
    answerByQuestion: new Map(),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map(knowledge.map((k) => [k.knowledgeId, k])),
  });
  assert.match(html, /class="stacked-preview" data-preview-layout="stacked" data-preview-mode="within"/);
  assert.equal(html.includes('<table class="alignment-table"'), false, "source and generated content are stacked vertically");
  const withinStart = html.indexOf('<section class="panel active" data-panel="within">');
  const crossStart = html.indexOf('<section class="panel" data-panel="cross">');
  const withinHtml = html.slice(withinStart, crossStart);
  const rows = withinHtml.split(/(?=<section class="preview-section)/).slice(1);
  assert.equal(rows.length, 3, "two knowledge sections and one uncovered source section");
  assert.match(rows[0], /data-row-kind="knowledge"/);
  assert.match(rows[0], /data-knowledge-id="k1"/);
  assert.match(rows[0], /data-color="#FFF3B0"/);
  assert.match(rows[0], /data-source-paragraph-ids="Book B::c1::p1 Book B::c1::p2"/);
  assert.match(rows[0], /data-paragraph-id="Book B::c1::p1"/);
  assert.match(rows[0], /data-paragraph-id="Book B::c1::p2"/);
  assert.equal((rows[0].match(/class="knowledge-card/g) || []).length, 1, "k1 knowledge card appears once");
  assert.equal((rows[0].match(/class="question-card/g) || []).length, 2, "both k1 questions appear once in the k1 row");
  assert.match(rows[0], /知识点 K1/);
  assert.match(rows[0], /问题 Q1/);
  assert.match(rows[0], /问题 Q2/);
  assert.equal((rows[0].match(/background-color:#FFF3B0/g) || []).length, 4, "source group, knowledge card, and two question cards share the row color");
  assert.match(rows[0], /尚无回答 — 占位/);
  assert.match(rows[0], /尚无思考 — 占位/);
  assert.match(rows[1], /data-knowledge-id="k2"/);
  assert.match(rows[1], /data-color="#D9F2D9"/);
  assert.equal((rows[1].match(/class="knowledge-card/g) || []).length, 1);
  assert.equal((rows[1].match(/class="question-card/g) || []).length, 0);
  assert.match(rows[1], /该知识点尚无生成的问题 — 占位/);
  for (const [index, row] of rows.entries()) {
    const sourceAt = row.indexOf('<div class="section-source-wrap">');
    const controlsAt = row.indexOf('<div class="section-controls">');
    const generatedAt = row.indexOf('<div class="section-generated"');
    assert.ok(sourceAt >= 0 && controlsAt > sourceAt && generatedAt > controlsAt, `section ${index + 1} shows source first, then expand controls and generated content below`);
    assert.match(row, /data-toggle-section aria-expanded="false"/);
    assert.match(row, /data-generated-panel hidden/);
    assert.equal(row.slice(sourceAt, controlsAt).includes("knowledge-card"), false, "generated cards stay below the source, not inside the source block");
  }
  assert.match(rows[2], /data-row-kind="source"/);
  assert.equal(rows[2].includes("data-color="), false);
  assert.match(rows[2], /该段落未被任何知识点或数学目标引用 — 占位/);
});


test("math-track Single plans are conditional on supported aspects and additive to the base Single plan", () => {
  const knowledge = { knowledgeId: "Book A::c1::w1::a1::k1", proposition: "A short key claim.", valueCheck: { disposition: "eligible" } };
  const targets = [
    {
      mathTargetId: "Book A::c1::w1::M1",
      rawId: "M1",
      type: "governing_equation",
      statement: "The governing flux relationship.",
      equations: ["$$q = -D \\frac{dc}{dx}$$"],
      variables: [{ symbol: "q", meaning: "flux" }, { symbol: "D", meaning: "diffusivity" }],
      assumptions: ["Constant diffusivity"],
      derivationSteps: ["Balance the fluxes"],
      applicability: "Resolved gradients only",
      sourceParagraphs: [{ paragraphId: "Book A::c1::p1", text: "$$q = -D \\frac{dc}{dx}$$" }],
    },
    {
      mathTargetId: "Book A::c1::w1::M2",
      rawId: "M2",
      type: "governing_equation",
      statement: "A statement without equations or applicability.",
      equations: [],
      variables: [],
      assumptions: [],
      derivationSteps: [],
      applicability: "",
      sourceParagraphs: [],
    },
  ];
  const ctx = { config: { question: { mathTrack: true, mathMaxAspects: 3 } } };
  const plans = mathAspectPlansFor(knowledge, targets, ctx);
  assert.deepEqual(plans.map((p) => `${p.mathTargetId.split("::").pop()}:${p.aspect}`), [
    "M1:mathematical_expression",
    "M1:derivation",
    "M1:applicability",
    "M2:mathematical_expression",
  ]);
  assert.ok(plans.every((p) => p.node_id === knowledge.knowledgeId && p.mathTargetId && p.focusDirective.includes("Mathematical target")));
  assert.ok(plans[0].focusDirective.includes("Equations:") && plans[0].sourceParagraphs.length === 1);
  assert.equal(mathAspectPlansFor(knowledge, targets, { config: { question: { mathTrack: false } } }).length, 0);
  assert.equal(mathAspectPlansFor(knowledge, targets, { config: { question: { mathTrack: true, mathMaxAspects: 1 } } }).length, 2);
});

test("chunk preview puts linked math target and aspect question in the knowledge row with formula source", () => {
  const paragraphs = [
    { paragraphId: "Book B::c1::p1", order: 1, text: "Flux relation: $$q = -D \\frac{dc}{dx}$$." },
    { paragraphId: "Book B::c1::p2", order: 2, text: "A supporting explanatory paragraph." },
  ];
  const knowledge = [
    { knowledgeId: "Book B::c1::w1::a1::k1", knowledgeType: "model", status: "accepted", proposition: "The flux is down-gradient.", sourceParagraphs: [{ paragraphId: "Book B::c1::p1" }] },
  ];
  const mathTargets = [
    {
      mathTargetId: "Book B::c1::w1::M1",
      rawId: "M1",
      type: "governing_equation",
      status: "active",
      statement: "Flux is proportional to the negative concentration gradient.",
      equations: ["$$q = -D \\frac{dc}{dx}$$"],
      variables: [{ symbol: "q", meaning: "flux" }],
      linkedKnowledgeId: "Book B::c1::w1::a1::k1",
      sourceParagraphs: [{ paragraphId: "Book B::c1::p1" }, { paragraphId: "Book B::c1::p2" }],
    },
  ];
  const questions = [
    { questionId: "m1-aspect", questionType: "single", status: "accepted", question: "What does the equation state?", mathTargetId: "Book B::c1::w1::M1", aspect: "mathematical_expression", knowledgeId: "Book B::c1::w1::a1::k1" },
    { questionId: "base-q", questionType: "single", status: "accepted", question: "Why is the flux down-gradient?", knowledgeId: "Book B::c1::w1::a1::k1" },
  ];
  const rows = buildReviewRows({ paragraphs, knowledge, questions, mathTargets, knowledgeById: new Map([[knowledge[0].knowledgeId, knowledge[0]]]), mode: "within" });
  assert.equal(rows.filter((r) => r.kind === "knowledge").length, 1);
  assert.equal(rows.filter((r) => r.kind === "math").length, 0, "linked math target stays in its knowledge row");
  assert.deepEqual(rows[0].paragraphIds, ["Book B::c1::p1", "Book B::c1::p2"], "formula paragraph cited only by the math target joins the source group");
  assert.equal(rows[0].mathTargets.length, 1);
  assert.deepEqual(rows[0].questions.map((q) => q.questionId), ["m1-aspect", "base-q"]);
  const html = previewHtml({
    book: { bookId: "Book B" },
    runId: "run1",
    chunk: { chunkId: "Book B::c1", bookId: "Book B", order: 1, title: "Chapter 1", charLen: 100, paragraphs },
    chunksById: new Map(),
    withinKnowledge: knowledge,
    crossKnowledge: [],
    withinQuestions: questions,
    crossQuestions: [],
    mathTargets,
    answerByQuestion: new Map(),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map([[knowledge[0].knowledgeId, knowledge[0]]]),
  });
  assert.match(html, /class="math-target-card highlighted"/);
  assert.match(html, /数学目标 M1/);
  assert.match(html, /aspect:mathematical_expression/);
  assert.match(html, /data-paragraph-id="Book B::c1::p2"/);
  assert.match(html, /<math/);
});


test("source context bridges intermediate formula paragraphs between cited evidence", () => {
  const paragraphs = [
    { paragraphId: "Book C::c47::p1", text: "The net flux is the flux from 1 to 2 minus the flux from 2 to 1:" },
    { paragraphId: "Book C::c47::p2", text: "$$ q = -\\mathring{u}\\Delta c $$" },
    { paragraphId: "Book C::c47::p3", text: "where Delta c is the concentration difference. Multiplying and dividing by distance gives:" },
    { paragraphId: "Book C::c47::p4", text: "$$ q = -D \\frac{dc}{dx} $$" },
    { paragraphId: "Book C::c47::p5", text: "An unrelated later paragraph." },
  ];
  const knowledge = { sourceEvidence: ["The net flux is the flux from 1 to 2", "where Delta c is the concentration difference"] };
  assert.deepEqual(
    sourceParagraphsFor(knowledge, { sourceParagraphs: paragraphs }).map((p) => p.paragraphId.split("::").pop()),
    ["p1", "p2", "p3", "p4"],
    "the lead-in, formula p2, continuation p3 and its attached display formula p4 stay in one semantic atom; the unrelated p5 is excluded"
  );
});

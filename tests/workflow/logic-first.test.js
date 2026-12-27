"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");
const { EDGE_SPECS } = require("../../src/workflow/engine/workflow-graph");
const { projectRuntimeDependencyGraph } = require("../../src/workflow/services/dependency-graph");
const { buildWindows } = require("../../src/workflow/stages/knowledge");
const { createPromptService } = require("../../src/workflow/services/prompts");
const { loadPromptOverrides } = require("../../src/workflow/services/prompt-registry");

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
}

function latest(rows, key) {
  const map = new Map();
  for (const row of rows) map.set(row[key], row);
  return [...map.values()];
}

test("narrative-first workflow stops after chapter roles and buildWindows chunk narrative logic", async (t) => {
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-narrative-first-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  const config = mockConfig({ mockUrl: mock.url, outputRoot: ws.outputRoot, inputFiles: [ws.inputA], runId: "narrative-first" });
  config.logicFirst = { enabled: true, stopAfter: "logicChunk", bookRoleBatchSize: 30, narrativeLanguage: "Chinese" };
  config.cross = { enabled: false };
  const result = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(result.exitCode, 0, JSON.stringify(result.summary.errors || [], null, 2));
  assert.equal(result.status, "completed");

  const runDir = path.join(ws.outputRoot, "earth corpus graphy", "runs", "narrative-first");
  const tasks = JSON.parse(fs.readFileSync(path.join(runDir, "tasks.json"), "utf8")).tasks;
  const chunks = readJsonl(path.join(ws.outputRoot, "Book A", "earth corpus graphy", "step 03-titles", "narrative-first", "chunks.jsonl"));
  assert.ok(chunks.length > 0);

  assert.equal(tasks.filter((task) => task.type === "frameworkBook").length, 1);
  assert.equal(tasks.filter((task) => task.type === "logicChunk").length, chunks.length);
  assert.equal(tasks.filter((task) => task.type === "questionFamilyChunk").length, 0);
  assert.equal(tasks.filter((task) => task.type === "knowledgeChunk").length, 0);
  assert.equal(tasks.filter((task) => task.type === "questionChunk").length, 0);
  assert.equal(tasks.filter((task) => task.type === "answerQuestion").length, 0);
  assert.equal(tasks.filter((task) => task.type === "basicDedupBook").length, 0);
  assert.equal(tasks.filter((task) => task.type === "finalFamily").length, 0);

  const frameworks = latest(readJsonl(path.join(ws.outputRoot, "Book A", "earth corpus graphy", "step 03-titles", "narrative-first", "book-framework.jsonl")), "frameworkId");
  assert.equal(frameworks.length, 1);
  const fw = frameworks[0];
  assert.equal(fw.schemaVersion, "book-framework-v3-narrative");
  assert.ok(fw.globalLogic.length >= 3);
  assert.ok(fw.globalLogic[0].includes("目的"));
  for (const chapter of fw.chapterFramework) {
    assert.ok(chapter.role, "merged chapter role present");
    assert.equal("contribution" in chapter, false, "separate contribution field removed");
    assert.ok(Array.isArray(chapter.sectionLogic) && chapter.sectionLogic.length > 0);
  }
  for (const role of fw.chunkRoles) assert.ok(role.mainThread);

  const logicMaps = readJsonl(path.join(ws.outputRoot, "Book A", "earth corpus graphy", "step 04-knowledge-questions", "narrative-first", "chunk-logic.jsonl"));
  assert.equal(logicMaps.length, chunks.length);
  for (const logic of logicMaps) {
    const chunk = chunks.find((row) => row.chunkId === logic.chunkId);
    assert.equal(logic.schemaVersion, "chunk-narrative-logic-v1");
    assert.equal(logic.mainThreadSource, "book-framework");
    assert.equal(logic.titleHypothesis, undefined);
    assert.equal(logic.hypothesisReview, undefined);
    assert.equal(logic.paragraphMap, undefined);
    assert.ok(logic.mainTheme && logic.chunkRoleConfirmed);
    assert.ok(logic.narrativeChain.length >= 2);

    // Must reuse the original buildWindows segmentation with exact start-paragraph anchors.
    const interval = Math.max(200, Number(config.knowledge?.knowledgePointInterval) || 2000);
    const overlap = Math.max(0, Number(config.knowledge?.windowOverlapParagraphs) || 0);
    const maxChars = Math.max(interval, Number(config.knowledge?.maxWindowChars) || 16000);
    const expectedWindows = buildWindows(chunk, interval, overlap, maxChars);
    assert.equal(logic.segmentMap.length, expectedWindows.length);
    for (let i = 0; i < expectedWindows.length; i++) {
      const seg = logic.segmentMap[i];
      const w = expectedWindows[i];
      assert.equal(seg.segmentId, `S${i + 1}`);
      assert.equal(seg.startParagraphId, w.sourceParagraphs[0].paragraphId);
      assert.equal(seg.startOrder, Number(w.sourceParagraphs[0].order));
      assert.ok(seg.role && seg.summary);
    }
    const covered = new Set(logic.segmentMap.flatMap((seg) => seg.paragraphIds));
    assert.equal(covered.size, chunk.paragraphs.length, "segments cover all source paragraphs");
  }

  const questionFile = path.join(ws.outputRoot, "Book A", "earth corpus graphy", "step 04-knowledge-questions", "narrative-first", "questions.jsonl");
  assert.equal(readJsonl(questionFile).length, 0);

  const runtime = projectRuntimeDependencyGraph(tasks);
  const types = new Map(runtime.nodes.map((node) => [node.id, node.type]));
  const declared = new Set(EDGE_SPECS.map((edge) => `${edge.from}->${edge.to}`));
  for (const edge of runtime.edges) {
    const pair = `${types.get(edge.from)}->${types.get(edge.to)}`;
    assert.ok(declared.has(pair), `undeclared narrative-first dependency ${pair}`);
  }

  // Blind-hypothesis prompt removed from registry/snapshot.
  assert.equal(Object.prototype.hasOwnProperty.call(loadPromptOverrides(), "chunk-expectations"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(createPromptService({ promptOverrides: loadPromptOverrides() }).promptOverrides, "chunk-expectations"), false);
  assert.ok(fs.existsSync(path.join(__dirname, "..", "..", "config", "prompts", "chunk-logic-map.md")));
  assert.equal(fs.existsSync(path.join(__dirname, "..", "..", "config", "prompts", "chunk-expectations.md")), false);
});

test("normalizeAssessmentSet validates four-type keys, multi-select bounds and leakage", () => {
  const { normalizeAssessmentSet, assessmentQuestionText } = require("../../src/workflow/stages/logic-first");
  const logic = {
    segmentMap: [
      { segmentId: "S1", paragraphIds: ["c::p1"] },
      { segmentId: "S2", paragraphIds: ["c::p2"] },
      { segmentId: "S3", paragraphIds: ["c::p3"] },
      { segmentId: "S4", paragraphIds: ["c::p4"] },
    ],
  };
  const base = {
    items: [
      { kind: "qa", segment_id: "S1", question: "How does the modal amplification bound constrain the explicit time step?" },
      { kind: "trueFalse", segment_id: "S2", statement: "Conditional stability restricts the admissible time step for a fixed grid spacing.", expected_answer: true, rationale: "The amplification bound depends on the Courant number." },
      {
        kind: "singleChoice", segment_id: "S3", question: "Which bound makes the modal amplification magnitude at most one?",
        options: [{ text: "$D \\le 1/2$" }, { text: "$D > 1$" }, { text: "$D$ unconstrained" }, { text: "$D < 0$" }],
        correct_option: "a", rationale: "The real amplification factor stays in $[-1,1]$ when $D \\le 1/2$.",
      },
      {
        kind: "multiChoice", segment_id: "S4", question: "Which conditions limit the practical time step in modal diffusion analysis?",
        options: [{ text: "Monotonic damping range" }, { text: "Grid spacing" }, { text: "Avoiding sawtooth oscillations" }, { text: "Boundary color" }],
        correct_options: ["A", "B", "C"], rationale: "Accuracy and non-oscillation tighten the bound beyond neutral stability.",
      },
    ],
  };
  const normalized = normalizeAssessmentSet(base, logic);
  assert.deepEqual(normalized.items.map((item) => item.kind), ["qa", "trueFalse", "singleChoice", "multiChoice"]);
  assert.deepEqual(normalized.items[2].correctOption, "A");
  assert.deepEqual(normalized.items[3].correctOptions, ["A", "B", "C"]);
  assert.match(assessmentQuestionText(normalized.items[1]), /true or false/);
  assert.match(assessmentQuestionText(normalized.items[3]), /Select all correct options\./);
  assert.match(assessmentQuestionText(normalized.items[3]), /\n\nA\. /);

  assert.throws(
    () => normalizeAssessmentSet({ items: base.items.map((item, i) => i === 3 ? { ...item, correct_options: ["A"] } : item) }, logic),
    /at least two correct options/
  );
  assert.throws(
    () => normalizeAssessmentSet({ items: base.items.map((item, i) => i === 3 ? { ...item, correct_options: ["A", "B", "C", "D"] } : item) }, logic),
    /at least one incorrect option/
  );
  assert.throws(
    () => normalizeAssessmentSet({ items: base.items.map((item, i) => i === 2 ? { ...item, options: item.options.slice(0, 3) } : item) }, logic),
    /4 options/
  );
  assert.throws(
    () => normalizeAssessmentSet({ items: base.items.map((item, i) => i === 0 ? { ...item, question: "According to the passage, how does the amplification bound constrain the time step?" } : item) }, logic),
    /references source\/chunk\/logic metadata/
  );
});

test("narrative logic derives five questions per segment from its chain, with nine visible products", async (t) => {
  const { getLocalPreview } = require("../../src/workflow/services/local-preview");
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-assessment-segments-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const ws = createWorkspace(root);
  const config = mockConfig({ mockUrl: mock.url, outputRoot: ws.outputRoot, inputFiles: [ws.inputA], runId: "assessment-segments" });
  config.logicFirst = { enabled: true, stopAfter: "finalQA", assessmentSetsPerChunk: 1, bookRoleBatchSize: 30, narrativeLanguage: "Chinese" };
  config.cross = { enabled: false };
  const result = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(result.exitCode, 0, JSON.stringify(result.summary.errors || [], null, 2));
  assert.equal(result.status, "completed");

  const bookDir = path.join(ws.outputRoot, "Book A", "earth corpus graphy");
  const runId = "assessment-segments";
  const runTasks = JSON.parse(fs.readFileSync(path.join(ws.outputRoot, "earth corpus graphy", "runs", runId, "tasks.json"), "utf8")).tasks;
  const chunks = readJsonl(path.join(bookDir, "step 03-titles", runId, "chunks.jsonl"));
  const logicMaps = readJsonl(path.join(bookDir, "step 04-knowledge-questions", runId, "chunk-logic.jsonl"));
  const chainSets = latest(readJsonl(path.join(bookDir, "step 04-knowledge-questions", runId, "segment-chains.jsonl")), "chainSetId");
  const questions = latest(readJsonl(path.join(bookDir, "step 04-knowledge-questions", runId, "questions.jsonl")), "questionId");
  const artifacts = require("../../src/workflow/stages/artifacts");
  const bookSpace = { outputDir: bookDir };
  const answers = artifacts.readAnswers(bookSpace, runId);
  const thinking = artifacts.readThinking(bookSpace, runId);
  const finalQA = artifacts.readFinalQA(bookSpace, runId);
  const segmentCount = logicMaps.reduce((sum, logic) => sum + logic.segmentMap.length, 0);

  assert.equal(chainSets.length, chunks.length);
  assert.equal(runTasks.filter((task) => task.type === "segmentChainsChunk").length, chunks.length);
  assert.equal(runTasks.filter((task) => task.type === "questionFamilyChunk").length, chunks.length);
  assert.equal(runTasks.filter((task) => task.type === "segmentCounterexampleChunk").length, chunks.length);
  assert.equal(runTasks.filter((task) => task.type === "knowledgeChunk" || task.type === "questionChunk" || task.type === "finalFamily").length, 0);
  assert.equal(questions.filter((q) => q.status === "accepted").length, segmentCount * 5);
  assert.equal(questions.some((q) => q.questionType === "basic"), false);

  for (const chunk of chunks) {
    const cid = chunk.chunkId;
    const logic = logicMaps.find((row) => row.chunkId === cid);
    const chainSet = chainSets.find((row) => row.chunkId === cid);
    assert.equal(chainSet.chains.length, logic.segmentMap.length);
    assert.deepEqual(chainSet.chains.map((chain) => chain.segmentId), logic.segmentMap.map((seg) => seg.segmentId));
    for (const chain of chainSet.chains) {
      assert.ok(chain.problem && chain.result && chain.quickCheck);
      assert.ok(chain.steps.length >= 3 && chain.steps.length <= 6);
    }
    for (const seg of logic.segmentMap) {
      const segmentQuestions = questions.filter((q) => q.chunkId === cid && q.segmentId === seg.segmentId && q.status === "accepted");
      assert.deepEqual(segmentQuestions.map((q) => q.assessmentKind).sort(), ["counterexample", "multiChoice", "qa", "singleChoice", "trueFalse"]);
      for (const q of segmentQuestions) {
        assert.equal(q.questionType, "single");
        assert.equal(q.generationType, "segment_assessment");
        assert.equal(q.chainId, `${cid}::${seg.segmentId}::chain`);
        assert.ok(q.sourceParagraphs.length > 0);
        assert.ok(q.logicContext.includes("Segment logic chain"), "question context contains its primary segment chain");
        assert.ok(!q.logicContext.includes(q.assessmentMeta.rationale || "__none__"), "rationale must not leak into answerer context");
        assert.ok(!q.logicContext.includes(q.counterexample?.falsePremise || "__none__"), "counterexample annotation must not leak into answerer context");
        const ans = answers.filter((a) => a.questionId === q.questionId && a.status === "accepted");
        const thk = thinking.filter((row) => row.questionId === q.questionId && row.status === "accepted");
        const fin = finalQA.filter((row) => row.questionId === q.questionId);
        assert.equal(ans.length, 1, `accepted answer for ${q.questionId}`);
        if (["trueFalse", "singleChoice", "multiChoice"].includes(q.assessmentKind)) {
          assert.equal(ans[0].answerOrigin, "objective-key");
          assert.equal(thk.length, 0, "objective items do not generate thinking");
          assert.equal(fin.length, 0, "objective items do not enter final QA statistics");
        } else {
          assert.equal(thk.length, 1, `accepted thinking for ${q.questionId}`);
          assert.equal(fin.length, 1, `final QA for ${q.questionId}`);
          assert.match(thk[0].thinking, /<think>[\s\S]+<\/think>/);
        }
        if (q.assessmentKind === "counterexample") {
          assert.ok(q.counterexample.falsePremise && q.counterexample.expectedCorrection);
          assert.equal(ans[0].counterexampleEvaluation.detectedInAnswer, true);
        }
        if (q.assessmentKind === "singleChoice") {
          assert.equal(q.assessmentMeta.options.length, 4);
          assert.ok(["A", "B", "C", "D"].includes(q.assessmentMeta.correctOption));
        }
        if (q.assessmentKind === "multiChoice") {
          assert.ok(q.assessmentMeta.correctOptions.length >= 2);
          assert.ok(q.assessmentMeta.correctOptions.length < q.assessmentMeta.options.length);
        }
      }
    }
  }

  const runtime = projectRuntimeDependencyGraph(runTasks);
  const types = new Map(runtime.nodes.map((node) => [node.id, node.type]));
  const declared = new Set(EDGE_SPECS.map((edge) => `${edge.from}->${edge.to}`));
  for (const edge of runtime.edges) {
    const pair = `${types.get(edge.from)}->${types.get(edge.to)}`;
    assert.ok(declared.has(pair), `undeclared assessment dependency ${pair}`);
  }

  const local = getLocalPreview({ outputRoot: ws.outputRoot, bookId: "Book A", runId });
  const firstSegments = logicMaps.find((logic) => logic.chunkId === local.chunk.chunkId).segmentMap.length;
  assert.equal(local.chunk.questions.length, firstSegments * 5, "local preview returns all five question forms per segment");
  assert.equal(local.chunk.answers.length, firstSegments * 5);
  assert.equal(local.chunk.thinking.length, firstSegments * 2);
  assert.ok(local.chunk.narrativeLogic && local.chunk.narrativeLogic.segmentMap.length > 0);
});

test("narrative logic preview uses original aligned table, alternating colors, placeholders and MathML", () => {
  const { previewHtml } = require("../../src/workflow/services/chunk-preview");
  const secretRationale = "SECRET internal rationale for keys AC";
  const paragraphs = [1, 2, 3, 4].map((order) => ({
    paragraphId: `B::c1::p${order}`,
    order,
    text: order === 1 ? "Modal growth factor is $\\sigma = 1 - 4D\\sin^2(k\\Delta x/2)$." : `Source paragraph ${order} with $D \\le 1/2$.`,
  }));
  const chunk = { bookId: "B", chunkId: "B::c1", order: 1, title: "Stability", paragraphs, content: "" };
  const narrativeLogic = {
    mainTheme: "Modal stability bound",
    chunkRoleConfirmed: "Derive conditional stability from amplification factor.",
    narrativeChain: ["Set up Fourier mode.", "Bound amplification factor."],
    segmentMap: [
      { segmentId: "S1", startOrder: 1, endOrder: 2, paragraphIds: ["B::c1::p1", "B::c1::p2"], role: "Introduce modes.", summary: "Mode decomposition." },
      { segmentId: "S2", startOrder: 3, endOrder: 4, paragraphIds: ["B::c1::p3", "B::c1::p4"], role: "Derive bound.", summary: "Time-step bound." },
    ],
  };
  const mkQ = (kind, segmentId, extra = {}) => ({
    questionId: `q-${kind}`, questionType: "single", status: "accepted", assessmentKind: kind, segmentId,
    question: `Question ${kind} with $D \\le 1/2$`, sourceParagraphs: paragraphs.filter((p) => narrativeLogic.segmentMap.find((s) => s.segmentId === segmentId).paragraphIds.includes(p.paragraphId)),
    ...extra,
  });
  const questions = [
    mkQ("qa", "S1"),
    mkQ("counterexample", "S1", { counterexample: { falsePremise: "A hidden false premise", expectedCorrection: "The corrected bound" } }),
    mkQ("trueFalse", "S1"),
    mkQ("singleChoice", "S1", { assessmentMeta: { stem: "Pick bound", options: [{ label: "A", text: "$D \\le 1/2$" }, { label: "B", text: "$D > 1$" }], correctOption: "A", rationale: secretRationale } }),
    mkQ("multiChoice", "S1", { assessmentMeta: { stem: "Pick all bounds", options: [{ label: "A", text: "Bound 1" }, { label: "B", text: "Bound 2" }], correctOptions: ["A"], rationale: secretRationale } }),
  ];
  const html = previewHtml({
    book: { bookId: "B" }, runId: "r1", chunk, chunksById: new Map([["B::c1", chunk]]),
    withinKnowledge: [], crossKnowledge: [], withinQuestions: questions, crossQuestions: [], mathTargets: [],
    answerByQuestion: new Map([
      ["q-qa", { answer: "Answer with $\\frac{1}{2}$ formula." }],
      ["q-trueFalse", { answer: `True. ${secretRationale}` }],
      ["q-singleChoice", { answer: `Correct option: A. ${secretRationale}` }],
      ["q-multiChoice", { answer: `Correct options: A. ${secretRationale}` }],
    ]),
    thinkingByQuestion: new Map(),
    knowledgeById: new Map(), narrativeLogic,
    chainsBySegment: new Map([["S1", { segmentId: "S1", title: "Modal bound", problem: "Find the stable parameter regime.", steps: ["Define a mode.", "Derive amplification.", "Bound its magnitude."], result: "$D \\le 1/2$", conditions: ["Pure diffusion"], quickCheck: "Check the highest mode." }]]),
  });
  assert.match(html, /class="stacked-preview" data-preview-layout="stacked" data-preview-mode="narrative"/);
  assert.equal(html.includes('<table class="alignment-table"'), false, "preview is a single vertical stack, not left/right columns");
  assert.match(html, /data-toggle-overview aria-expanded="false"/);
  assert.match(html, /id="narrative-overview-panel"[^>]*data-overview-panel hidden/);
  assert.match(html, /class="qa-stack"/);
  assert.match(html, /<math/, "source and question LaTeX must compile to MathML");
  for (const kind of ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"]) assert.ok(html.includes(`data-assessment-kind="${kind}"`), kind);
  const sections = html.split(/(?=<section class="preview-section)/).slice(1);
  assert.ok(sections.length >= 2, "data rows render as stacked sections");
  for (const section of sections) {
    assert.match(section, /data-toggle-section aria-expanded="false"/);
    assert.match(section, /data-generated-panel hidden/);
    assert.ok(section.indexOf('<div class="section-source-wrap">') < section.indexOf('<div class="section-generated"'), "source comes first and generated content sits below it");
  }
  const colorMatches = [...html.matchAll(/<section class="preview-section[^"]*"[^>]*data-color="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(colorMatches.length >= 2 && colorMatches[0] !== colorMatches[1], "adjacent rows alternate highlight colors");
  assert.ok(html.includes("尚无思考 — 占位") && html.includes("尚无陷阱题回答 — 占位"), "missing thinking/counterexample-answer placeholders present");
  assert.ok(html.includes("该起分段尚未生成九项产物"), "empty segment question placeholder present");
  assert.ok(html.includes('data-artifact-kind="narrative-segment"'));
  assert.ok(html.includes('data-artifact-kind="segment-chain"') && html.includes("本段逻辑链（初级产物）尚未生成"), "chain and missing-chain placeholder are visible");
  assert.ok(html.includes("4. 问题陷阱题") && html.includes("5. 陷阱题的思考") && html.includes("6. 陷阱题的回答"));
  assert.ok(html.includes("内部陷阱题标注（不提供给作答模型）") && html.includes("A hidden false premise"));
  assert.ok(html.includes(secretRationale) && html.includes("答案与解析（客观题不生成 Thinking）"), "objective answers and rationales are intentionally visible");
});

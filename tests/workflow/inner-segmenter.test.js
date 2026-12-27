"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildInnerSegments, repairWindowBoundaries } = require("../../src/workflow/services/inner-segmenter");
const { buildSectionTaskMap } = require("../../src/workflow/services/section-task-map");

test("smart inner segmenter keeps internal subsubsections atomic and packs them whole up to maxChars", () => {
  const chunk = {
    chunkId: "Book::c106",
    title: "15.4 Demo",
    sectionPath: ["15.4 Demo"],
    paragraphs: [
      { order: 1, text: "### 15.4 Demo\n\n#### 15.4.1 One\n\n" + "A".repeat(500) },
      { order: 2, text: "#### 15.4.2 Two\n\n" + "B".repeat(400) },
      { order: 3, text: "#### 15.4.3 Three\n\n" + "C".repeat(500) },
      { order: 4, text: "#### 15.4.4 Four\n\n" + "D".repeat(300) },
    ],
  };
  const result = buildInnerSegments(chunk, { maxChars: 1500, interval: 300 });
  assert.equal(result.method, "subsubsection-atomic-pack");
  assert.equal(result.segments.length, 2);
  assert.equal(result.segments[0].paragraphStart, 1);
  assert.equal(result.segments[0].paragraphEnd, 3);
  assert.match(result.segments[0].text, /#### 15\.4\.3 Three/);
  assert.match(result.segments[0].text, /C{500}/);
  assert.match(result.segments[0].text, /#### 15\.4\.2 Two/);
  assert.equal(result.segments[1].paragraphStart, 4);
  assert.equal(result.segments[1].paragraphEnd, 4);
  assert.match(result.segments[1].text, /^#### 15\.4\.4 Four/);
  assert.ok(result.segments.every((s) => s.chars <= 1500), "packing respects maxChars");
  assert.equal(result.segments[0].text.includes("#### 15.4.4"), false, "15.4.4 is not mixed into the previous block");
});

test("boundary repair moves look-back first sentences and trailing continuation paragraphs to the previous block", () => {
  const prev = { paragraphs: [{ order: 21, text: "$$ -\\frac{\\partial a}{\\partial t} + H\\frac{\\partial u}{\\partial x}=0. \\tag{15.33} $$" }] };
  const cur = {
    paragraphs: [
      { order: 22, text: "This set of equations contains two independent x-derivatives and thus calls for two boundary conditions. naturally, u vanishes at the coast $(x = 0)$ and a vanishes far offshore $(x \\rightarrow +\\infty)$" },
      { order: 23, text: "The solution to the problem depends on the initial conditions, which may be taken to correspond the state of the rest $(u = v = a = 0)$." },
    ],
  };
  const repaired = repairWindowBoundaries([prev, cur], { maxChars: 10000 });
  assert.equal(repaired.length, 2);
  assert.match(repaired[0].paragraphs.at(-1).text, /This set of equations contains two independent x-derivatives/);
  assert.match(repaired[1].paragraphs[0].text, /^naturally, u vanishes at the coast/);
  assert.equal(repaired[1].paragraphs.length, 2);

  // Trailing continuation paragraph is the last block: move it whole.
  const p64 = { paragraphs: [{ order: 64, text: "#### 15.4.4 Variability\n\nUp to this point, we have considered only processes operating in the offshore direction." }] };
  const p65 = { paragraphs: [{ order: 65, text: "Adding to this variability are intrinsic instabilities of the upwelling front, because the front is a region of highly sheared currents. In the two-layer formulation presented in the previous section, this shear is manifested by a discontinuity of the current at the front." }] };
  const merged = repairWindowBoundaries([p64, p65], { maxChars: 10000 });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].paragraphs.length, 2);
  assert.match(merged[0].text, /Adding to this variability/);

  // An explicit equation look-back ("During … Equation (15.39)") moves its first sentence back.
  const p42 = { paragraphs: [{ order: 42, text: "$$ v + f x - f X = I. \\tag{15.42} $$" }] };
  const p43 = { paragraphs: [{ order: 43, text: "During the oceanic adjustment that follows until equilibrium is reached, Equation (15.39) (with $\\tau = 0)$ implies that the quantity $v + fx$ is a conserved quantity, and relation (15.42) continues to hold." }, { order: 44, text: "If the wind is laterally uniform while it blows, no vorticity is imparted to fluid parcels." }] };
  const eq = repairWindowBoundaries([p42, p43], { maxChars: 10000 });
  assert.match(eq[0].paragraphs.at(-1).text, /During the oceanic adjustment/);
  assert.match(eq[1].paragraphs[0].text, /^If the wind is laterally uniform/);
});

test("old framework chunk roles are reused as section tasks by source overlap, without new framework extraction", () => {
  const framework = {
    frameworkId: "framework:Test Book",
    bookId: "Test Book",
    bookPurpose: "purpose",
    globalLogic: ["g1", "g2"],
    chapterFramework: [
      { chapter: "Chapter 15", role: "chapter role", sectionLogic: [{ section: "15.3 Energetics–15.4 Coastal upwelling", logic: "section logic" }], chunkIds: ["Book::cA", "Book::cB"] },
    ],
    chunkRoles: [
      { chunkId: "Book::cA", order: 1, title: "old A", chapter: "Chapter 15", roleInChapter: "A role", roleInBook: "A book", mainThread: "A thread" },
      { chunkId: "Book::cB", order: 2, title: "old B", chapter: "Chapter 15", roleInChapter: "B role", roleInBook: "B book", mainThread: "B thread" },
    ],
  };
  const oldChunks = [
    { chunkId: "Book::cA", order: 1, title: "old A", charLen: 1200, sourceStartOffset: 0, sourceEndOffset: 1200 },
    { chunkId: "Book::cB", order: 2, title: "old B", charLen: 1800, sourceStartOffset: 1200, sourceEndOffset: 3000 },
  ];
  const chunks = [
    { chunkId: "Book::n1", order: 1, sectionKey: "15.3", sectionPath: ["15.3 Energetics"], charLen: 1000, sourceStartOffset: 0, sourceEndOffset: 1000, processable: true },
    { chunkId: "Book::n2", order: 2, sectionKey: "15.4", sectionPath: ["15.4 Coastal upwelling"], charLen: 2000, sourceStartOffset: 1000, sourceEndOffset: 3000, processable: true },
  ];
  const mapped = buildSectionTaskMap({ chunks, oldChunks, framework, sourceRun: "old-run" });
  assert.equal(mapped.missing.length, 0);
  assert.equal(mapped.byChunkId.get("Book::n1").legacyTask.chunkId, "Book::cA");
  assert.equal(mapped.byChunkId.get("Book::n2").legacyTask.chunkId, "Book::cB");
  assert.equal(mapped.byChunkId.get("Book::n2").legacyTask.roleInChapter, "B role");
  assert.equal(mapped.byChunkId.get("Book::n2").legacyTask.overlapFractionOfOldChunk, 1);
  assert.equal(mapped.byChunkId.get("Book::n2").chapterRole, "chapter role");
  assert.equal(mapped.byChunkId.get("Book::n2").chapterSectionLogic, "section logic");
  assert.equal(mapped.byChunkId.get("Book::n2").frameworkSource.sourceRun, "old-run");
  assert.deepEqual(mapped.byChunkId.get("Book::n2").frameworkSource.globalLogic, ["g1", "g2"]);
});

test("section logic+questions preview restores source-first per-block accordions with the section chain and five questions inside", () => {
  const { previewHtml } = require("../../src/workflow/services/chunk-preview");
  const chunk = {
    chunkId: "Book::c106", bookId: "Book", order: 106, title: "15.4 Demo", charLen: 3200,
    sectionKey: "15.4", sectionPath: ["15.4 Demo"], chapterPath: ["Chapter 15"],
    paragraphs: [{ order: 1, text: "### 15.4 Demo\n\nsource A" }, { order: 2, text: "#### 15.4.2 Two\n\nsource B" }],
  };
  const innerData = {
    method: "subsubsection-atomic-pack",
    config: { strategy: "subsubsection-atomic-pack+smart-window", interval: 2000, maxChars: 16000 },
    segments: [
      { index: 1, paragraphStart: 1, paragraphEnd: 1, paragraphCount: 1, chars: 1200, text: "### 15.4 Demo\n\nsource A", heading: "15.4 Demo" },
      { index: 2, paragraphStart: 2, paragraphEnd: 2, paragraphCount: 1, chars: 2000, text: "#### 15.4.2 Two\n\nsource B", heading: "15.4.2 Two" },
    ],
  };
  const make = (kind, extra) => ({ kind, questionId: `Book::c106::q::${kind}`, question: `A ${kind} question with $x=1$.`, evidenceQuotes: [], ...extra });
  const questions = [
    make("qa", { focusPoint: "step 1", evidenceQuotes: ["source A"] }),
    make("counterexample", { evidenceQuotes: ["source A"], counterexample: { falsePremise: "secret premise", expectedCorrection: "fix", whyFalse: "why" } }),
    make("trueFalse", { evidenceQuotes: ["source A"], statement: "The statement is true.", expectedAnswer: false, rationale: "hidden rationale" }),
    make("singleChoice", { evidenceQuotes: ["source A"], options: [{ label: "A", text: "one" }, { label: "B", text: "two" }, { label: "C", text: "three" }, { label: "D", text: "four" }], correctOption: "B", rationale: "hidden" }),
    make("multiChoice", { evidenceQuotes: ["source B"], options: [{ label: "A", text: "one" }, { label: "B", text: "two" }, { label: "C", text: "three" }, { label: "D", text: "four" }], correctOptions: ["A", "C"], rationale: "hidden" }),
  ];
  const logic = {
    logicId: "sectionLogic:Book::c106", chunkId: "Book::c106", sectionKey: "15.4", sectionTitle: "15.4 Demo",
    frameworkSource: "old-run",
    task: { chapterRole: "chapter role", legacyTask: { chunkId: "Book::c107", title: "old task", roleInChapter: "old role", mainThread: "old thread", overlapFractionOfOldChunk: 0.8 } },
    chain: {
      chainTitle: "Demo chain", problem: "demo problem", reasoningSteps: ["step one", "step two", "step three"],
      result: "demo result", conditions: ["cond one"], importance: "why it matters", quickCheck: "check it",
    },
  };
  const html = previewHtml({
    book: { bookId: "Book" }, runId: "review-run", chunk, chunksById: new Map([[chunk.chunkId, chunk]]),
    withinKnowledge: [], crossKnowledge: [], withinQuestions: [], crossQuestions: [],
    answerByQuestion: new Map(), thinkingByQuestion: new Map(), knowledgeById: new Map(),
    innerData, sectionArtifacts: { logic, questions },
  });
  assert.match(html, /SECTION LOGIC CHAIN \+ QUESTIONS ONLY/i);
  assert.match(html, /Questions only · answers 0 · Thinking 0/);
  assert.match(html, /Chunk Preview · Section Logic Chain \+ Questions Only/i);
  assert.match(html, /<h1>Book — 15\.4 Demo<\/h1>/, "the page names the section explicitly, not just a standalone chain title");
  assert.equal((html.match(/data-qa-block="/g) || []).length, 2, "one expandable card per inner cut block");
  assert.equal((html.match(/<button[^>]*data-qa-toggle[^>]*aria-expanded="false"/g) || []).length, 4, "every block has a top-right shortcut and a bottom-right expand button");
  assert.equal((html.match(/data-qa-jump="1"/g) || []).length, 2, "top-right shortcut jumps to the generated panel");
  assert.equal((html.match(/class="section-toggle qa-top-toggle"/g) || []).length, 2);
  assert.equal((html.match(/data-qa-panel hidden/g) || []).length, 2, "generated content is collapsed by default");
  assert.equal((html.match(/data-qa-expand-all="1"/g) || []).length, 1);
  assert.equal((html.match(/data-qa-collapse-all="1"/g) || []).length, 1);
  assert.match(html, /展开生成内容/);
  assert.match(html, /所属小节 <strong>15\.4 Demo<\/strong>/);
  // Source-first order inside every block: source → controls/button → hidden generated panel.
  const blocks = html.split(/<section class="preview-section qa-block"/).slice(1);
  assert.equal(blocks.length, 2);
  for (const [i, block] of blocks.entries()) {
    const sourceAt = block.indexOf('<div class="section-source-wrap">');
    const controlsAt = block.indexOf('<div class="section-controls">');
    const panelAt = block.indexOf('<div class="section-generated"');
    assert.ok(sourceAt >= 0 && controlsAt > sourceAt && panelAt > controlsAt, `block ${i + 1} is source first, then its expand control and hidden generated panel`);
    assert.ok(block.slice(sourceAt, controlsAt).includes("source-piece highlighted"), "the highlight covers the source block");
    assert.match(block, /data-qa-toggle aria-expanded="false"/);
    assert.ok(block.indexOf('class="section-toggle qa-top-toggle"') > sourceAt && block.indexOf('class="section-toggle qa-top-toggle"') < block.indexOf('<div class="source-piece'), "a quick expand shortcut sits at the right of the block heading, before the long source text");
  }
  assert.match(html, /Demo chain/);
  assert.match(html, /step three/);
  assert.match(html, /Reused section task/);
  assert.match(html, /Book::c107/);
  assert.match(html, /本块证据/);
  assert.match(html, /整节共用/);
  const relevant = (html.match(/data-block-relevant="1"/g) || []).length;
  assert.equal(relevant, 5, "4 B1 questions + 1 B2 multiChoice are marked as own-block evidence");
  assert.equal((html.match(/class="sec-q-card/g) || []).length, 10, "each block's expanded panel contains the shared 5-question family");
  for (const kind of ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"]) {
    assert.equal((html.match(new RegExp(`data-section-question="${kind}"`, "g")) || []).length, 2, `${kind} appears in both block panels`);
  }
  assert.match(html, /A\.<\/span><div class="sec-opt-text">/);
  assert.equal(html.includes("secret premise"), false, "counterexample annotation is not displayed in the questions-only preview");
  assert.equal(html.includes("hidden rationale"), false, "rationales/answer keys are not displayed as answers");
  assert.equal(html.includes("The statement is true."), false, "TF answer key is not shown");
  assert.match(html, /答案键、评分依据/);
});

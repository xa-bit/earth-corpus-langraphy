"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { previewHtml, writeChunkPreviews } = require("../../src/workflow/services/chunk-preview");

const CHAIN_STEPS = ["chain step alpha", "chain step beta", "chain step gamma"];

function previewChunk(chunkId = "Book::c106", extra = {}) {
  return {
    chunkId, bookId: "Book", order: 106, title: "15.4 Demo", charLen: 3200,
    sectionKey: "15.4", sectionPath: ["15.4 Demo"], chapterPath: ["Chapter 15"],
    paragraphs: [{ order: 1, text: "source A" }, { order: 2, text: "source B" }, { order: 3, text: "source C" }],
    ...extra,
  };
}

function previewInnerData() {
  return {
    method: "subsubsection-aware-medium-window",
    config: { interval: 1800, maxChars: 3600, minBlockChars: 900 },
    stats: { subsections: [{ title: "15.4.1 One", blocks: 2 }, { title: "15.4.2 Two", blocks: 1 }] },
    segments: [
      { index: 1, paragraphStart: 1, paragraphEnd: 1, paragraphCount: 1, chars: 1200, text: "source A", heading: "15.4.1 One" },
      { index: 2, paragraphStart: 2, paragraphEnd: 2, paragraphCount: 1, chars: 1000, text: "source B", heading: "15.4.1 One" },
      { index: 3, paragraphStart: 3, paragraphEnd: 3, paragraphCount: 1, chars: 1000, text: "source C", heading: "15.4.2 Two" },
    ],
  };
}

function previewLogic(chunkId = "Book::c106", extra = {}) {
  return {
    chunkId, sectionKey: "15.4", sectionTitle: "15.4 Demo", frameworkSource: "old-run",
    task: {
      chapterRole: "chapter role",
      legacyTask: { chunkId: "Book::old", title: "old task", roleInChapter: "old role", mainThread: "old thread", overlapFractionOfOldChunk: 0.8 },
    },
    chain: {
      chainTitle: "Full section chain", problem: "demo problem", reasoningSteps: CHAIN_STEPS.slice(),
      result: "demo result", conditions: ["cond one"], importance: "why it matters", quickCheck: "check it",
    },
    ...extra,
  };
}

function blockQuestion(qid, kind, variant, blockIndex, extra = {}) {
  return {
    questionId: qid, kind, assessmentKind: kind, variant,
    blockIndex, blockId: blockIndex ? `Book::c106::block:${blockIndex}` : undefined,
    question: `Question ${qid} with $x=1$`, evidenceQuotes: [`source ${blockIndex || ""}`],
    ...extra,
  };
}

function renderPreview({ chunk, innerData, logic, questions, blockLogic }) {
  return previewHtml({
    book: { bookId: "Book" }, runId: "review-run", chunk,
    chunksById: new Map([[chunk.chunkId, chunk]]),
    withinKnowledge: [], crossKnowledge: [], withinQuestions: [], crossQuestions: [],
    answerByQuestion: new Map(), thinkingByQuestion: new Map(), knowledgeById: new Map(),
    innerData,
    sectionArtifacts: { logic, questions, blockLogic },
  });
}

test("block-scoped section preview: full chain once at top, block chain slice + small chain + own questions per block", () => {
  const chunk = previewChunk();
  const logic = previewLogic();
  const blockLogic = [
    {
      chunkId: chunk.chunkId, blockIndex: 2, heading: "15.4.1 One", stepIndices: [1, 0], role: "role two",
      smallChain: { chainTitle: "Small two", problem: "sp2", steps: ["ss21", "ss22"], result: "sr2", conditions: ["sc2"] },
    },
    {
      chunkId: chunk.chunkId, blockIndex: 1, heading: "15.4.1 One", stepIndices: [0], role: "role one",
      smallChain: { chainTitle: "Small one", problem: "sp1", steps: ["ss11"], result: "sr1", conditions: ["sc1"] },
    },
    // An orphan row whose blockIndex does not match any inner block must be skipped safely.
    { chunkId: chunk.chunkId, blockIndex: 9, heading: "orphan", stepIndices: [2], role: "orphan role", smallChain: { chainTitle: "Orphan small" } },
  ];
  const questions = [
    blockQuestion("q-b1-base", "qa", "base_qa", 1, { sequence: 1 }),
    blockQuestion("q-b1-trap", "counterexample", "trap_qa", 1, {
      sequence: 2, baseQuestionId: "q-b1-base",
      counterexample: { falsePremise: "secret premise", whyFalse: "why", expectedCorrection: "fix" },
    }),
    blockQuestion("q-b1-tf", "trueFalse", "true_false", 1, { sequence: 3, statement: "st", expectedAnswer: true }),
    blockQuestion("q-b1-sc", "singleChoice", "single_choice", 1, {
      sequence: 4, options: [{ label: "A", text: "aa" }, { label: "B", text: "bb" }], correctOption: "A",
    }),
    blockQuestion("q-b1-mc", "multiChoice", "multi_choice", 1, {
      sequence: 5, options: [{ label: "A", text: "aa" }, { label: "B", text: "bb" }], correctOptions: ["A"],
    }),
    blockQuestion("q-b2-base", "qa", "base_qa", 2, { sequence: 6 }),
    blockQuestion("q-b2-tf", "trueFalse", "true_false", 2, { sequence: 7, statement: "st2" }),
    // No blockIndex: block-scoped chunks must not mix these into a block panel.
    blockQuestion("q-leftover", "qa", "base_qa", undefined, { sequence: 8, evidenceQuotes: [] }),
    // blockIndex with no matching inner block: also surfaced in the leftovers panel.
    blockQuestion("q-out-of-range", "qa", "base_qa", 12, { sequence: 9 }),
  ];

  const html = renderPreview({ chunk, innerData: previewInnerData(), logic, questions, blockLogic });
  // The leftovers panel lives after .qa-blocks; cut it off before splitting the blocks
  // so the last block slice does not swallow the top-level leftovers panel.
  const leftoverAt = html.indexOf('<section class="sec-panel sec-leftover-panel"');
  assert.ok(leftoverAt > 0, "leftovers panel should be rendered");
  const blocks = html.slice(0, leftoverAt).split(/<section class="preview-section qa-block"/).slice(1);
  assert.equal(blocks.length, 3, "one card per inner block");

  // Section chain panel: once, above .qa-blocks, and not embedded in any block.
  assert.equal((html.match(/data-section-logic-card="1"/g) || []).length, 1);
  assert.equal((html.match(/data-section-overview="1"/g) || []).length, 1);
  assert.equal((html.match(/Reused section task/g) || []).length, 1, "reused task appears once");
  assert.equal((html.match(/Full section chain/g) || []).length, 1, "full chain title appears once");
  assert.ok(html.indexOf('data-section-logic-card="1"') < html.indexOf('<div class="qa-blocks"'), "chain panel is above .qa-blocks");
  assert.equal(blocks.some((block) => block.includes("data-section-logic-card")), false, "blocks must not repeat the section chain panel");
  assert.equal(blocks.some((block) => block.includes("Reused section task")), false, "blocks must not repeat the reused section task");
  assert.ok(html.includes('data-section-chain-toggle aria-expanded="true"'), "top chain overview is open by default");
  assert.equal((html.match(/<button[^>]*data-qa-toggle/g) || []).length, 6, "every block keeps its two expand buttons");
  assert.equal((html.match(/<button[^>]*data-qa-toggle[^>]*aria-expanded="false"/g) || []).length, 6);

  // Block 1: selected section step only, its small chain, and only its own questions.
  assert.ok(blocks[0].includes("本小节负责的整节链部分"));
  assert.ok(blocks[0].includes("本小节小逻辑链"));
  assert.ok(blocks[0].includes("chain step alpha") && !blocks[0].includes("chain step beta") && !blocks[0].includes("chain step gamma"), "block 1 shows only its selected section step");
  assert.ok(blocks[0].includes("步骤 1"), "selected step keeps its 1-based section-chain number");
  assert.ok(blocks[0].includes("role one"));
  assert.ok(blocks[0].includes("Small one") && blocks[0].includes("sp1") && blocks[0].includes("ss11") && blocks[0].includes("sr1") && blocks[0].includes("sc1"), "block 1 renders the full smallChain fields");
  assert.ok(blocks[0].includes("q-b1-base") && blocks[0].includes("q-b1-trap") && blocks[0].includes("q-b1-tf") && blocks[0].includes("q-b1-sc") && blocks[0].includes("q-b1-mc"));
  assert.ok(!blocks[0].includes("q-b2-base"), "block 1 must not show block 2 questions");
  assert.ok(!blocks[0].includes("Small two"), "block 1 must not show block 2 small chain");
  assert.ok(blocks[0].includes(">本块<"), "block-scoped questions are marked 本块");
  assert.ok(blocks[0].includes('data-question-variant="base_qa"') && blocks[0].includes('data-question-variant="trap_qa"'));
  assert.ok(blocks[0].includes("data-block-index=\"1\""));
  assert.ok(blocks[0].includes("15.4.1 One"));
  assert.equal(blocks[0].includes("整节共用"), false, "block-scoped mode must not mark shared questions inside a block");
  assert.equal(blocks[0].includes("secret premise"), false, "counterexample internals stay hidden in the questions-only preview");

  // Block 2: steps 0 and 1 were selected for block 2, rendered in section-chain order with original numbers.
  assert.ok(blocks[1].includes("chain step alpha") && blocks[1].includes("chain step beta") && !blocks[1].includes("chain step gamma"));
  assert.ok(blocks[1].includes("步骤 1") && blocks[1].includes("步骤 2"));
  assert.ok(blocks[1].includes("Small two") && blocks[1].includes("ss21") && blocks[1].includes("ss22"));
  assert.ok(blocks[1].includes("q-b2-base") && blocks[1].includes("q-b2-tf"));
  assert.ok(!blocks[1].includes("q-b1-base"), "block 2 must not show block 1 questions");
  assert.ok(blocks[1].includes("data-block-index=\"2\""));

  // Block 3: no block-logic row for blockIndex 3 → placeholder instead of crashing; no block questions.
  assert.ok(blocks[2].includes("未匹配到 blockIndex=3 的 block-logic 数据"));
  assert.ok(blocks[2].includes("本块尚无问题"));
  assert.equal((blocks[2].match(/class="sec-q-card/g) || []).length, 0);

  // Unindexed / out-of-range questions appear in a separate top-level leftovers panel, not in blocks.
  assert.ok(html.includes('data-section-leftover-questions="1"'));
  assert.ok(html.indexOf('data-section-leftover-questions="1"') > html.indexOf('<div class="qa-blocks"'));
  const leftoverHtml = html.slice(leftoverAt);
  assert.ok(leftoverHtml.includes("q-leftover") && leftoverHtml.includes("q-out-of-range"));
  assert.equal(blocks.some((block) => block.includes("q-leftover") || block.includes("q-out-of-range")), false);
  assert.equal(leftoverHtml.includes("Orphan small"), false, "blockLogic rows with no matching inner block are skipped");
  assert.equal((html.match(/Orphan small/g) || []).length, 0);
});

test("legacy section preview keeps shared-question assignment while the chain moves to the top", () => {
  const chunk = previewChunk("Book::c107", { title: "15.5 Demo", sectionPath: ["15.5 Demo"], sectionKey: "15.5" });
  const sourceA = "Source A long enough evidence sentence for assignment and additional words.";
  const sourceB = "Source B long enough evidence sentence for assignment and additional words.";
  const innerData = {
    method: "smart-medium-window", config: { interval: 1800, maxChars: 3600 },
    stats: { subsections: [{ title: "15.5.1 One", blocks: 2 }] },
    segments: [
      { index: 1, paragraphStart: 1, paragraphEnd: 1, paragraphCount: 1, chars: 900, text: sourceA, heading: "15.5.1 One" },
      { index: 2, paragraphStart: 2, paragraphEnd: 2, paragraphCount: 1, chars: 900, text: sourceB, heading: "15.5.1 One" },
    ],
  };
  const questions = [
    { questionId: "q-a1", kind: "qa", question: "A1", evidenceQuotes: ["Source A long enough evidence sentence"] },
    { questionId: "q-a2", kind: "qa", question: "A2", evidenceQuotes: ["Source A long enough evidence sentence"] },
    { questionId: "q-b1", kind: "qa", question: "B1", evidenceQuotes: ["Source B long enough evidence sentence"] },
    { questionId: "q-a3", kind: "trueFalse", question: "A3", evidenceQuotes: ["Source A long enough evidence sentence"] },
    { questionId: "q-a4", kind: "multiChoice", question: "A4", options: [{ label: "A", text: "one" }, { label: "B", text: "two" }], evidenceQuotes: ["Source A long enough evidence sentence"] },
  ];
  const html = renderPreview({ chunk, innerData, logic: previewLogic(chunk.chunkId), questions, blockLogic: [] });
  const blocks = html.split(/<section class="preview-section qa-block"/).slice(1);
  assert.equal(blocks.length, 2);
  assert.equal((html.match(/data-section-logic-card="1"/g) || []).length, 1);
  assert.ok(html.indexOf('data-section-logic-card="1"') < html.indexOf('<div class="qa-blocks"'), "legacy chain is still shown once at the top");
  assert.equal(blocks.some((block) => block.includes("data-section-logic-card") || block.includes("Reused section task")), false, "legacy blocks keep only their questions");
  assert.equal((html.match(/class="sec-q-card/g) || []).length, 10, "shared question family still appears in both legacy blocks");
  assert.ok(blocks[0].includes("本块证据 4 题") && blocks[1].includes("本块证据 1 题"), "evidence-based own-block counts are preserved");
  assert.ok(blocks[0].includes("整节共用 5 题") && blocks[1].includes("整节共用 5 题"));
  assert.ok(blocks[0].includes('data-question-id="q-a1" data-block-relevant="1"'));
  assert.ok(blocks[0].includes('data-question-id="q-b1" data-block-relevant="0"'));
  assert.ok(blocks[1].includes('data-question-id="q-b1" data-block-relevant="1"'));
  assert.ok(blocks[1].includes('data-question-id="q-a1" data-block-relevant="0"'));
  assert.equal(blocks.some((block) => block.includes("data-block-logic-panel") || block.includes("data-small-chain-panel")), false, "legacy blocks must not invent block-logic panels");
  assert.equal(html.includes("本小节负责的整节链部分"), false);
});

function writeJsonl(file, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");
}

function safeName(value) {
  return String(value || "unknown").replace(/[\\/:*?"<>|\s]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 160) || "unknown";
}

function buildRunFixture({ withBlockLogic = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-section-block-preview-"));
  const runId = "block-preview-run";
  const bookId = "Book";
  const outputDir = path.join(root, bookId, "earth corpus graphy-section-review");
  const step3 = path.join(outputDir, "step 03-titles", runId);
  const step4 = path.join(outputDir, "step 04-knowledge-questions", runId);
  const defs = [
    { chunkId: "Book::c1", order: 1, sectionKey: "15.4", sectionTitle: "15.4 First block chunk", blocks: 2 },
    { chunkId: "Book::c2", order: 2, sectionKey: "15.5", sectionTitle: "15.5 Second block chunk", blocks: 1 },
    { chunkId: "Book::c3", order: 3, sectionKey: "15.6", sectionTitle: "15.6 Legacy chunk", blocks: 1 },
  ];
  const chunks = defs.map((def) => ({
    chunkId: def.chunkId, bookId, order: def.order, title: `${def.sectionTitle} title`, charLen: 3000,
    sectionKey: def.sectionKey, sectionPath: [def.sectionTitle], chapterPath: ["Chapter 15"],
    paragraphs: Array.from({ length: def.blocks }, (_, i) => ({ order: i + 1, text: `source paragraph ${i + 1} of ${def.chunkId}` })),
    content: Array.from({ length: def.blocks }, (_, i) => `source paragraph ${i + 1} of ${def.chunkId}`).join("\n\n"),
  }));
  writeJsonl(path.join(step3, "chunks.jsonl"), chunks);
  writeJsonl(path.join(step4, "section-logic.jsonl"), defs.map((def) => ({
    logicId: `sectionLogic:${def.chunkId}`, runId, bookId, chunkId: def.chunkId,
    sectionKey: def.sectionKey, sectionTitle: def.sectionTitle, order: def.order, frameworkSource: "old-run",
    task: {
      chapterRole: `chapter role ${def.order}`,
      legacyTask: { chunkId: `Book::old${def.order}`, title: `old task ${def.order}`, roleInChapter: `old role ${def.order}`, mainThread: `old thread ${def.order}`, overlapFractionOfOldChunk: 0.5 },
    },
    chain: { chainTitle: `Full chain ${def.chunkId}`, problem: "p", reasoningSteps: CHAIN_STEPS.slice(), result: "r", conditions: ["c"], importance: "i", quickCheck: "q" },
  })));
  for (const def of defs) {
    const inner = {
      method: "smart-medium-window", config: { interval: 1800, maxChars: 3600 },
      stats: { subsections: [{ title: `${def.sectionKey}.x Sub`, blocks: def.blocks }] },
      segments: Array.from({ length: def.blocks }, (_, i) => ({
        index: i + 1, paragraphStart: i + 1, paragraphEnd: i + 1, paragraphCount: 1, chars: 500,
        text: `source paragraph ${i + 1} of ${def.chunkId}`, heading: `${def.sectionKey}.${i + 1} Heading`,
      })),
    };
    const file = path.join(outputDir, "previews", "inner-segments", runId, `${safeName(def.chunkId)}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(inner), "utf8");
  }
  // Deliberately interleaved / unsorted: grouping by chunkId and sorting by blockIndex are both under test.
  const blockLogicRows = [
    { chunkId: "Book::c2", blockIndex: 1, heading: "15.5.1 Heading", stepIndices: [1], role: "role c2",
      smallChain: { chainTitle: "Small chain c2", problem: "p c2", steps: ["c2 small step"], result: "r c2", conditions: ["c c2"] } },
    { chunkId: "Book::c1", blockIndex: 2, heading: "15.4.2 Heading", stepIndices: [1, 2], role: "role c1 b2",
      smallChain: { chainTitle: "Small chain c1 b2", problem: "p c1 b2", steps: ["c1 b2 small step"], result: "r c1 b2", conditions: ["c c1 b2"] } },
    { chunkId: "Book::c1", blockIndex: 1, heading: "15.4.1 Heading", stepIndices: [0], role: "role c1 b1",
      smallChain: { chainTitle: "Small chain c1 b1", problem: "p c1 b1", steps: ["c1 b1 small step"], result: "r c1 b1", conditions: ["c c1 b1"] } },
  ];
  if (withBlockLogic) writeJsonl(path.join(step4, "block-logic.jsonl"), blockLogicRows);
  writeJsonl(path.join(step4, "section-questions.jsonl"), [
    { questionId: "Book::c1::qb1::base", chunkId: "Book::c1", kind: "qa", assessmentKind: "qa", variant: "base_qa", blockIndex: 1, blockId: "Book::c1::block:1", sequence: 1, question: "C1 block1 base $x=1$", evidenceQuotes: ["source paragraph 1 of Book::c1"] },
    { questionId: "Book::c1::qb1::trap", chunkId: "Book::c1", kind: "counterexample", assessmentKind: "counterexample", variant: "trap_qa", blockIndex: 1, blockId: "Book::c1::block:1", baseQuestionId: "Book::c1::qb1::base", sequence: 2, question: "C1 block1 trap", evidenceQuotes: ["source paragraph 1 of Book::c1"], counterexample: { falsePremise: "secret premise", whyFalse: "why", expectedCorrection: "fix" } },
    { questionId: "Book::c1::qb2::tf", chunkId: "Book::c1", kind: "trueFalse", assessmentKind: "trueFalse", variant: "true_false", blockIndex: 2, blockId: "Book::c1::block:2", sequence: 3, question: "C1 block2 true false", evidenceQuotes: ["source paragraph 2 of Book::c1"], statement: "A statement.", expectedAnswer: true },
    { questionId: "Book::c1::qb2::sc", chunkId: "Book::c1", kind: "singleChoice", assessmentKind: "singleChoice", variant: "single_choice", blockIndex: 2, blockId: "Book::c1::block:2", sequence: 4, question: "C1 block2 single choice", evidenceQuotes: ["source paragraph 2 of Book::c1"], options: [{ label: "A", text: "one" }, { label: "B", text: "two" }], correctOption: "A" },
    { questionId: "Book::c2::qb1::mc", chunkId: "Book::c2", kind: "multiChoice", assessmentKind: "multiChoice", variant: "multi_choice", blockIndex: 1, blockId: "Book::c2::block:1", sequence: 5, question: "C2 block1 multi choice", evidenceQuotes: ["source paragraph 1 of Book::c2"], options: [{ label: "A", text: "one" }, { label: "B", text: "two" }], correctOptions: ["A"] },
    { questionId: "Book::c3::q::qa", chunkId: "Book::c3", kind: "qa", assessmentKind: "qa", variant: "base", sequence: 6, question: "C3 legacy shared question", evidenceQuotes: ["source paragraph 1 of Book::c3"] },
  ]);
  return { root, outputDir, bookId, runId };
}

function readPreview(files, chunkId) {
  const hit = files.find((file) => file.chunkId === chunkId);
  assert.ok(hit, `preview file for ${chunkId} should exist`);
  return fs.readFileSync(hit.file, "utf8");
}

test("writeChunkPreviews reads block-logic.jsonl, groups by chunkId and renders block-scoped sections", (t) => {
  const fixture = buildRunFixture({ withBlockLogic: true });
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));
  const files = writeChunkPreviews({ book: { bookId: fixture.bookId, outputDir: fixture.outputDir }, runId: fixture.runId });
  assert.equal(files.length, 3, "one preview per chunk");

  // Chunk c1: two blocks, own block logic and own questions only.
  const c1 = readPreview(files, "Book::c1");
  const c1Blocks = c1.split(/<section class="preview-section qa-block"/).slice(1);
  assert.equal(c1Blocks.length, 2);
  assert.equal((c1.match(/data-section-logic-card="1"/g) || []).length, 1, "c1 section chain rendered once");
  assert.ok(c1.indexOf('data-section-logic-card="1"') < c1.indexOf('<div class="qa-blocks"'));
  assert.ok(c1.includes("Full chain Book::c1"));
  assert.ok(!c1.includes("Full chain Book::c2"), "block-logic / section logic does not leak across chunks");
  assert.ok(!c1.includes("Small chain c2"), "c2 block logic does not leak into c1");
  assert.equal((c1.match(/data-block-logic-panel="1"/g) || []).length, 2);
  assert.equal((c1.match(/data-small-chain-panel="1"/g) || []).length, 2);
  assert.ok(c1Blocks[0].includes("Small chain c1 b1") && c1Blocks[0].includes("c1 b1 small step"), "blockIndex 1 is mapped to inner block 1 even though block-logic.jsonl lists block 2 first");
  assert.ok(c1Blocks[1].includes("Small chain c1 b2") && c1Blocks[1].includes("c1 b2 small step"));
  assert.ok(c1Blocks[0].includes("chain step alpha") && !c1Blocks[0].includes("chain step beta"));
  assert.ok(c1Blocks[1].includes("chain step beta") && c1Blocks[1].includes("chain step gamma") && !c1Blocks[1].includes("chain step alpha"));
  assert.ok(c1Blocks[0].includes("C1 block1 base") && c1Blocks[0].includes("C1 block1 trap"));
  assert.ok(c1Blocks[0].includes('data-question-variant="trap_qa"'));
  assert.equal(c1Blocks[0].includes("C1 block2"), false, "block 1 only shows blockIndex=1 questions");
  assert.equal(c1Blocks[1].includes("C1 block1"), false, "block 2 only shows blockIndex=2 questions");
  assert.ok(c1Blocks[1].includes("C1 block2 true false") && c1Blocks[1].includes("C1 block2 single choice"));
  assert.equal(c1Blocks[0].includes("整节共用"), false);
  assert.equal(c1.includes("secret premise"), false, "trap metadata stays hidden");

  // Chunk c2: its own single block logic and question only.
  const c2 = readPreview(files, "Book::c2");
  assert.ok(c2.includes("Full chain Book::c2"));
  assert.ok(c2.includes("Small chain c2") && c2.includes("c2 small step"));
  assert.ok(c2.includes("C2 block1 multi choice"));
  assert.ok(!c2.includes("Small chain c1") && !c2.includes("C1 block1"), "c1 block logic does not leak into c2");
  assert.equal((c2.match(/data-block-logic-panel="1"/g) || []).length, 1);
  assert.equal((c2.match(/class="sec-q-card/g) || []).length, 1);

  // Chunk c3: no block-logic.jsonl rows and no blockIndex questions → unchanged legacy shared-question mode.
  const c3 = readPreview(files, "Book::c3");
  assert.ok(c3.includes("Full chain Book::c3"));
  assert.equal((c3.match(/data-block-logic-panel="1"/g) || []).length, 0);
  assert.equal((c3.match(/data-small-chain-panel="1"/g) || []).length, 0);
  assert.ok(c3.includes("C3 legacy shared question"));
  assert.ok(c3.includes("本块证据") && c3.includes("整节共用 1 题"));
});

test("writeChunkPreviews tolerates a missing block-logic.jsonl while still filtering block-scoped questions", (t) => {
  const fixture = buildRunFixture({ withBlockLogic: false });
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));
  const files = writeChunkPreviews({ book: { bookId: fixture.bookId, outputDir: fixture.outputDir }, runId: fixture.runId });
  assert.equal(files.length, 3, "missing block-logic.jsonl falls back to an empty list");

  const c1 = readPreview(files, "Book::c1");
  const c1Blocks = c1.split(/<section class="preview-section qa-block"/).slice(1);
  assert.equal(c1Blocks.length, 2);
  assert.equal((c1.match(/data-section-logic-card="1"/g) || []).length, 1, "section chain still shown once at top");
  assert.equal((c1.match(/data-block-logic-panel="1"|data-small-chain-panel="1"/g) || []).length, 0, "no block-logic panels without block-logic data");
  assert.ok(c1Blocks[0].includes("C1 block1 base") && !c1Blocks[0].includes("C1 block2"));
  assert.ok(c1Blocks[1].includes("C1 block2 true false") && !c1Blocks[1].includes("C1 block1"));
  assert.equal(c1Blocks[0].includes("整节共用"), false, "blockIndex questions stay block-scoped");

  const c3 = readPreview(files, "Book::c3");
  assert.ok(c3.includes("C3 legacy shared question") && c3.includes("本块证据") && c3.includes("整节共用 1 题"), "legacy chunk remains unchanged");
});

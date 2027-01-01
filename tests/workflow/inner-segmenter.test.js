"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildInnerSegments, repairWindowBoundaries, splitParagraphGroups, attachBoundaryContextOverlap } = require("../../src/workflow/services/inner-segmenter");
const { buildSectionTaskMap } = require("../../src/workflow/services/section-task-map");

const P = (sentence, times) => (sentence + " ").repeat(times).trim();

function synthetic154Chunk() {
  const paragraphs = [];
  const add = (text) => paragraphs.push({ order: paragraphs.length + 1, text });
  add(`### 15.4 Coastal upwelling\n\n#### 15.4.1 The upwelling process\n\n` + P("Winds blow along the coast and drive an offshore Ekman drift that draws deep water upward.", 12));
  add(P("This cross-shore circulation creates lateral density gradients and a thermal wind shear flow.", 12));
  add(P("Observations show that the upwelling zone is narrow and the flow pattern rather complex.", 12));
  add(`#### 15.4.2 A simple model of coastal upwelling\n\n` + P("Consider a reduced-gravity ocean bounded by a vertical wall and forced by a surface stress.", 12));
  add(P("The governing equations are nonlinear and must be linearized for small displacements.", 12));
  add("$$ - \\partial a / \\partial t + H \\partial u / \\partial x = 0 \\tag{15.33} $$");
  add("This set of equations contains two independent x-derivatives and thus calls for two boundary conditions. naturally, u vanishes at the coast and a vanishes far offshore.");
  add(P("The solution to the problem depends on the initial conditions and the wind history.", 12));
  add(P("The resulting velocity and displacement fields are periodic and decay offshore.", 12));
  add("From the preceding solution, we conclude that the signal is trapped within a distance on the order of $R_\\omega$. Far offshore, the flow field reduces to the Ekman drift\n\n$$ u_{EK} = \\frac{\\tau_0}{\\rho_0 f H} \\sin \\omega t \\tag{15.38} $$");
  add(P("At superinertial frequencies the quantity becomes imaginary and inertia-gravity waves radiate outward.", 12));
  add(`#### 15.4.3 Finite-amplitude upwelling\n\nIf the wind is sufficiently strong the density interface can rise to the surface and form a front. ` + P("Continued wind action displaces this front offshore and exposes colder water.", 4));
  add(P("Because of the added complications arising from the nonlinearities, we restrict our investigation to the final state after a finite-duration wind event.", 12));
  add("During the oceanic adjustment that follows until equilibrium is reached, Equation (15.39) implies that the quantity is conserved, and relation (15.42) continues to hold.");
  add(P("If the wind is laterally uniform while it blows, no vorticity is imparted to fluid parcels.", 12));
  add(P("Once a steady state has been achieved, the velocity and layer depth are obtained from geostrophy and potential vorticity conservation.", 12));
  add(P("The resulting solution describes either a partly upwelled state or a fully outcropped front.", 12));
  add(P("The offshore displacement of the front increases with the wind impulse and the deformation radius.", 12));
  add(`#### 15.4.4 Variability of the upwelling front\n\nUp to this point, we have considered only processes operating in the offshore direction. ` + P("In reality the wind field and coastline are not uniform.", 4));
  add("Adding to this variability are intrinsic instabilities of the upwelling front. " + P("The shear across the front can release energy through baroclinic and barotropic instability.", 12));
  return { chunkId: "Book::c106", title: "15.4 Coastal upwelling", sectionPath: ["15.4 Coastal upwelling"], paragraphs };
}

test("smart medium inner segmenter keeps every block inside one sub-subsection, yields 7-10 blocks, and preserves smart boundaries", () => {
  const chunk = synthetic154Chunk();
  const original = chunk.paragraphs.map((p) => p.text).join("\n\n");
  const result = buildInnerSegments(chunk, {});
  assert.equal(result.method, "subsubsection-aware-medium-window");
  assert.equal(result.stats.internalHeadings, 4);
  assert.ok(result.segments.length >= 7 && result.segments.length <= 10, `expected 7-10 blocks, got ${result.segments.length}`);
  assert.equal(result.segments.length, 10);
  assert.ok(result.segments.every((s) => s.chars <= 3600), "every block stays within maxChars=3600");
  assert.ok(result.segments.every((s) => s.chars >= 900), "every block is at least the 900-char minimum (no tiny leftover blocks)");
  assert.equal(result.segments[0].text.startsWith("### 15.4 Coastal upwelling"), true);
  // No text is lost or reordered by the boundary repair.
  const flatten = (t) => t.replace(/\s+/g, " ").trim();
  assert.equal(flatten(result.segments.map((s) => s.text).join("\n\n")), flatten(original));

  // Sub-subsection boundary invariant: every block's paragraph range lies inside exactly one group.
  const groups = splitParagraphGroups(chunk.paragraphs);
  assert.equal(groups.length, 4);
  assert.deepEqual(result.stats.subsections.map((x) => x.blocks), [2, 3, 4, 1]);
  for (const seg of result.segments) {
    const owners = groups.filter((g) => {
      const a = Number(g.paragraphs[0].order), b = Number(g.paragraphs[g.paragraphs.length - 1].order);
      return seg.paragraphStart >= a && seg.paragraphEnd <= b;
    });
    assert.equal(owners.length, 1, `block ${seg.index} (p${seg.paragraphStart}-p${seg.paragraphEnd}) must belong to one sub-subsection only`);
  }
  // Each internal heading starts its own block group (no heading is buried in a previous subsection's block).
  for (const h of ["#### 15.4.1", "#### 15.4.2", "#### 15.4.3", "#### 15.4.4"]) {
    const matches = result.segments.filter((s) => s.text.includes(h));
    assert.equal(matches.length, 1, `${h} appears in exactly one block`);
    if (h !== "#### 15.4.1") assert.ok(matches[0].text.startsWith(h), `${h} starts its own block`);
  }

  const at = (needle) => result.segments.find((s) => s.text.includes(needle));
  // "This set of equations..." stays with the equations of 15.4.2 instead of starting a block.
  const equations = at("This set of equations contains two independent x-derivatives");
  assert.ok(equations, "look-back paragraph present");
  assert.equal(equations.text.startsWith("This set of equations"), false);
  assert.match(equations.text, /#### 15\.4\.2 A simple model of coastal upwelling/);
  assert.equal(result.segments.some((s) => s.text.startsWith("This set of equations")), false);
  // "From the preceding solution..." sentence goes back, but "Far offshore ..." keeps the following formula.
  assert.equal(result.segments.some((s) => s.text.startsWith("From the preceding solution")), false);
  assert.ok(result.segments.some((s) => s.text.startsWith("Far offshore, the flow field reduces to the Ekman drift")));
  // "During ... Equation (15.39)" is not a block start; 15.4.3's block starts at its heading.
  assert.equal(result.segments.some((s) => s.text.startsWith("During the oceanic adjustment")), false);
  // The final internal heading starts a clean final block, with the trailing "Adding to..." merged in.
  const last = result.segments.at(-1);
  assert.ok(last.text.startsWith("#### 15.4.4 Variability of the upwelling front"));
  assert.match(last.text, /Adding to this variability are intrinsic instabilities/);
});

test("a sub-subsection shorter than minBlockChars may merge into the previous block (short-subsection exception)", () => {
  const long = "A long paragraph on the first process. ".repeat(60).trim();
  const chunk = {
    chunkId: "Book::shortSub",
    sectionPath: ["15.9 Short subsections"],
    paragraphs: [
      { order: 1, text: "#### 15.9.1 Long part\n\n" + long },
      { order: 2, text: "#### 15.9.2 Tiny part\n\nOnly a very short note that cannot fill a block on its own." },
    ],
  };
  const result = buildInnerSegments(chunk, { maxChars: 3600, interval: 1800, minBlockChars: 900 });
  assert.equal(result.method, "subsubsection-aware-medium-window");
  const tiny = result.segments.find((s) => s.text.includes("#### 15.9.2 Tiny part"));
  assert.ok(tiny, "tiny subsection is preserved");
  assert.equal(tiny.text.startsWith("#### 15.9.2"), false, "tiny subsection < minBlockChars may be merged into the previous block");
  const firstGroup = result.segments.find((s) => s.text.startsWith("#### 15.9.1 Long part"));
  assert.ok(firstGroup && firstGroup.text.includes("#### 15.9.2 Tiny part"));
});

test("display-math-starting block repeats the previous block's trailing lead-in as boundary context overlap", () => {
  const lead = "Similar averages of the y- and z-momentum equations (3.22)-(3.24) over the turbulent fluctuations yield";
  const formula = "$$\n\\begin{array}{l} x = y \\\\ z = w \\tag{4.5} \\end{array}\n$$";
  const first = {
    index: 1, id: "B1", paragraphStart: 16, paragraphEnd: 16, paragraphCount: 1, chars: lead.length,
    text: lead, paragraphs: [{ order: 16, text: lead }],
  };
  const second = {
    index: 2, id: "B2", paragraphStart: 17, paragraphEnd: 17, paragraphCount: 1, chars: formula.length,
    text: formula, paragraphs: [{ order: 17, text: formula }],
  };
  const out = attachBoundaryContextOverlap([first, second], { maxChars: 3600, overlapChars: 240 });
  assert.equal(out.length, 2);
  assert.equal(out[0].text, lead, "previous block keeps its lead-in");
  assert.equal(out[1].text.startsWith(lead), true, "math-starting block repeats the previous lead-in");
  assert.equal(out[1].coreText, formula);
  assert.equal(out[1].coreChars, formula.length);
  assert.equal(out[1].chars, lead.length + 2 + formula.length);
  assert.equal(out[1].overlap.leading.fromBlock, 1);
  assert.equal(out[1].overlap.leading.paragraphOrder, 16);
  assert.equal(out[1].paragraphCount, 2);
  assert.equal(out[1].text.includes(formula), true);
  // Disabled: no overlap.
  const off = attachBoundaryContextOverlap([
    { ...first, paragraphs: first.paragraphs.map((p) => ({ ...p })) },
    { ...second, paragraphs: second.paragraphs.map((p) => ({ ...p })) },
  ], { maxChars: 3600, overlapChars: 0 });
  assert.equal(off[1].text, formula);
  assert.equal(off[1].overlap, undefined);
  // maxChars cap: do not add context if it would overshoot the hard cap.
  const tight = attachBoundaryContextOverlap([
    { ...first, paragraphs: first.paragraphs.map((p) => ({ ...p })) },
    { ...second, paragraphs: second.paragraphs.map((p) => ({ ...p })) },
  ], { maxChars: formula.length + 5, overlapChars: 240 });
  assert.equal(tight[1].text, formula);
});

test("boundary repair handles look-backs at paragraph and sentence level, trailing continuations, heading absorption and final-heading clean starts", () => {
  // (a) "This set of equations... naturally, ..." — remainder starts lowercase, so move the whole paragraph back.
  const prev = { paragraphs: [{ order: 21, text: "$$ -\\frac{\\partial a}{\\partial t} + H\\frac{\\partial u}{\\partial x}=0. \\tag{15.33} $$" }] };
  const cur = {
    paragraphs: [
      { order: 22, text: "This set of equations contains two independent x-derivatives and thus calls for two boundary conditions. naturally, u vanishes at the coast $(x = 0)$ and a vanishes far offshore $(x \\rightarrow +\\infty)$" },
      { order: 23, text: "The solution to the problem depends on the initial conditions, which may be taken to correspond the state of the rest $(u = v = a = 0)$." },
    ],
  };
  const whole = repairWindowBoundaries([prev, cur], { maxChars: 10000, minBlockChars: 0 });
  assert.equal(whole.length, 2);
  assert.match(whole[0].text, /This set of equations contains two independent x-derivatives[\s\S]*naturally, u vanishes/);
  assert.match(whole[1].text, /^The solution to the problem depends on the initial conditions/, "the next paragraph starts cleanly, with no lowercase fragment left over");

  // (b) "From the preceding solution... Far offshore ..." — remainder starts uppercase, so only the first sentence moves back.
  const p28 = { paragraphs: [{ order: 28, text: "$$ R _ {\\omega} = \\sqrt {\\frac {g ^ {\\prime} H}{f ^ {2} - \\omega^ {2}}} \\tag {15.37} $$" }] };
  const p29 = { paragraphs: [
    { order: 29, text: "From the preceding solution, we conclude that the signal is trapped along the coast within a distance on the order of $R_\\omega$. Far offshore, the interfacial displacement vanishes, and the flow field reduces to the Ekman drift" },
    { order: 30, text: "$$ u_{EK} = \\frac{\\tau_0}{\\rho_0 f H} \\sin \\omega t \\tag{15.38} $$" },
  ] };
  const sentence = repairWindowBoundaries([p28, p29], { maxChars: 10000, minBlockChars: 0 });
  assert.equal(sentence.length, 2);
  assert.match(sentence[0].text, /From the preceding solution, we conclude that the signal is trapped/);
  assert.match(sentence[1].text, /^Far offshore, the interfacial displacement vanishes/);
  assert.match(sentence[1].text, /\\tag\{15\.38\}/, "the formula stays with its lead-in sentence");

  // (c) Trailing continuation paragraph (last block, single paragraph) is merged whole into the previous block.
  const p64 = { paragraphs: [{ order: 64, text: "#### 15.4.4 Variability\n\nUp to this point, we have considered only processes operating in the offshore direction." }] };
  const p65 = { paragraphs: [{ order: 65, text: "Adding to this variability are intrinsic instabilities of the upwelling front, because the front is a region of highly sheared currents." }] };
  const merged = repairWindowBoundaries([p64, p65], { maxChars: 10000, minBlockChars: 0, lastInternalHeadingTitle: "15.4.4 Variability" });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].paragraphs.length, 2);
  assert.match(merged[0].text, /Adding to this variability/);

  // (d) A non-final internal heading is absorbed into a short/look-back previous block; the FINAL heading starts a clean block.
  const p32 = { paragraphs: [{ order: 32, text: "At superinertial frequencies the quantity becomes imaginary and the waves radiate outward." }] };
  const p33 = { order: 33, text: "#### 15.4.3 Finite-amplitude upwelling\n\nIf the wind is sufficiently strong the interface can rise to the surface." };
  const p34 = { order: 34, text: "Because of the added complications, we restrict our investigation to the final state." };
  const absorbed = repairWindowBoundaries([p32, { paragraphs: [p33, p34] }], { maxChars: 10000, minBlockChars: 0, lastInternalHeadingTitle: "15.4.4 Variability" });
  assert.equal(absorbed.length, 2);
  assert.match(absorbed[0].text, /At superinertial frequencies[\s\S]*#### 15\.4\.3 Finite-amplitude upwelling[\s\S]*If the wind is sufficiently strong/);
  assert.match(absorbed[1].text, /^Because of the added complications/);

  const beforeFinal = { paragraphs: [
    { order: 59, text: "Formula (15.46) has a simple physical interpretation, as sketched in Figure 15-8. The offshore Ekman velocity is the velocity necessary to balance the wind stress:" },
    { order: 64, text: "#### 15.4.4 Variability of the upwelling front\n\nUp to this point, we have considered only offshore processes." },
  ] };
  const afterFinal = { paragraphs: [{ order: 65, text: "Adding to this variability are intrinsic instabilities of the upwelling front." }] };
  const finalCut = repairWindowBoundaries([beforeFinal, afterFinal], { maxChars: 10000, minBlockChars: 0, lastInternalHeadingTitle: "15.4.4 Variability of the upwelling front" });
  assert.equal(finalCut.length, 2);
  assert.match(finalCut[0].text, /^Formula \(15\.46\)/);
  assert.match(finalCut[1].text, /^#### 15\.4\.4 Variability of the upwelling front[\s\S]*Adding to this variability/);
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

test("section preview renders variable-length multi-question sets (several items per kind) and chain setup transition", () => {
  const { previewHtml } = require("../../src/workflow/services/chunk-preview");
  const chunk = { chunkId: "Book::c107", bookId: "Book", order: 107, title: "15.5 Demo", charLen: 1500, sectionKey: "15.5", sectionPath: ["15.5 Demo"], chapterPath: ["Chapter 15"], paragraphs: [{ order: 1, text: "demo text" }] };
  const innerData = { method: "subsubsection-aware-medium-window", config: { interval: 1800, maxChars: 3600, minBlockChars: 900 }, stats: { subsections: [{ title: "15.5.1 One", blocks: 1 }] }, segments: [{ index: 1, paragraphStart: 1, paragraphEnd: 1, paragraphCount: 1, chars: 1500, text: "demo text" }] };
  const logic = {
    chunkId: "Book::c107", sectionKey: "15.5", frameworkSource: "old-run",
    task: { chapterRole: "role", legacyTask: { chunkId: "old::1", title: "old", roleInChapter: "role", mainThread: "thread", overlapFractionOfOldChunk: 1 } },
    chain: { chainTitle: "Demo v2", problem: "p", setupTransition: "Setup switch from regime A to regime B.", reasoningSteps: ["s1", "s2", "s3"], result: "r", conditions: ["c"], importance: "i", quickCheck: "q" },
  };
  const seq = (i, kind, extra) => ({ sequence: i, questionId: `Book::c107::q::${String(i).padStart(2, "0")}`, kind, question: `Q${i} stem with $x=1$.`, evidenceQuotes: [], ...extra });
  const questions = [
    seq(1, "qa", { focusPoint: "a" }),
    seq(2, "qa", { focusPoint: "b" }),
    seq(3, "counterexample", { counterexample: { falsePremise: "hidden", whyFalse: "why", expectedCorrection: "fix" } }),
    seq(4, "trueFalse", { statement: "A statement.", expectedAnswer: true, rationale: "r" }),
    seq(5, "singleChoice", { options: [{ label: "A", text: "a" }, { label: "B", text: "b" }, { label: "C", text: "c" }, { label: "D", text: "d" }], correctOption: "A", rationale: "r" }),
    seq(6, "singleChoice", { options: [{ label: "A", text: "a" }, { label: "B", text: "b" }, { label: "C", text: "c" }, { label: "D", text: "d" }], correctOption: "B", rationale: "r" }),
    seq(7, "multiChoice", { options: [{ label: "A", text: "a" }, { label: "B", text: "b" }, { label: "C", text: "c" }, { label: "D", text: "d" }], correctOptions: ["A", "C"], rationale: "r" }),
  ];
  const html = previewHtml({
    book: { bookId: "Book" }, runId: "r", chunk, chunksById: new Map([[chunk.chunkId, chunk]]),
    withinKnowledge: [], crossKnowledge: [], withinQuestions: [], crossQuestions: [],
    answerByQuestion: new Map(), thinkingByQuestion: new Map(), knowledgeById: new Map(),
    innerData, sectionArtifacts: { logic, questions },
  });
  assert.equal((html.match(/class="sec-q-card/g) || []).length, 7, "all seven questions render");
  assert.equal((html.match(/data-section-question="qa"/g) || []).length, 2, "both qa items remain (not collapsed by a per-kind map)");
  assert.equal((html.match(/data-section-question="singleChoice"/g) || []).length, 2, "both singleChoice items remain");
  assert.equal((html.match(/data-section-question="multiChoice"/g) || []).length, 1);
  assert.equal((html.match(/data-section-question="counterexample"/g) || []).length, 1);
  assert.equal((html.match(/data-section-question="trueFalse"/g) || []).length, 1);
  assert.match(html, /Setup transition · 设置切换 \/ 适用范围/);
  assert.match(html, /Setup switch from regime A to regime B\./);
  assert.match(html, /7 items · questions only/);
  assert.match(html, /整节共用 7 题/);
  assert.match(html, /<span class="sec-q-num">Q7<\/span>/);
});

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeInventory } = require("../../src/core/chunking/server/knowledge");
const { buildBasicQuestionPlans, conceptSlotsOf } = require("../../src/core/questions/server/basic-plans");
const { validateBasicQuestionGrounding } = require("../../src/core/questions/server/grounding");
const { answerTypeDirective, thinkingTypeDirective, BASIC_ANSWER_MAX_CHARS, BASIC_THINKING_MAX_CHARS } = require("../../src/core/common/question-budget");
const { validateArtifact } = require("../../src/workflow/services/validation");
const qaPrompts = require("../../src/core/answers/server/prompts");
const thinkPrompts = require("../../src/core/thinking/server/prompts");

const SOURCE_P2 = "Turbulent diffusion or dispersion is the process by which a substance is moved from one place to another under the action of random turbulent fluctuations in the flow.";
const SOURCE = [
  SOURCE_P2,
  "Consider the two adjacent cells of Figure 5-5 exchanging fluid between each other.",
  "the only exchange velocity is due to a single eddy moving fluid at velocity u on one flank and at velocity -u on its opposite flank.",
  "The net flux q in the x-direction is the flux from 1 to 2 minus the flux from 2 to 1.",
].join(" ");

const C47_PROPOSITION = "Turbulent diffusion arises from random eddies; unresolved cell-to-cell flux is modeled as proportional to the concentration gradient.";

function c47LikeNode(overrides = {}) {
  return {
    proposition: C47_PROPOSITION,
    keyEntities: ["turbulent eddies", "substance concentration", "adjacent fluid cells", "net flux"],
    keyProcesses: ["turbulent diffusion", "eddy exchange between adjacent cells"],
    sourceParagraphs: [{ paragraphId: "c47::p2", text: SOURCE }],
    ...overrides,
  };
}

test("knowledge anchors are filtered to verbatim surface phrases in the source window", () => {
  const text = SOURCE;
  const parsed = {
    knowledge_inventory: [
      {
        id: "K1",
        proposition: C47_PROPOSITION,
        knowledge_type: "fact",
        scientific_significance: "medium",
        generalizability: "general",
        quantitative_status: "qualitative",
        independent_value: true,
        source_evidence: [SOURCE_P2],
        key_entities: ["turbulent eddies", "turbulent diffusion", "net flux", "substance concentration"],
        key_variables: [],
        key_processes: ["eddy exchange between adjacent cells", "single eddy"],
      },
    ],
    knowledge_relations: [],
    math_targets: [],
  };
  const out = normalizeInventory(parsed, { text });
  const k = out.points[0];
  assert.ok(k.keyEntities.includes("turbulent diffusion"), "verbatim term preserved");
  assert.ok(k.keyEntities.includes("net flux"), "verbatim phrase preserved");
  assert.equal(k.keyEntities.includes("turbulent eddies"), false, "synthesized combined term must be dropped");
  assert.equal(k.keyEntities.includes("substance concentration"), false, "non-verbatim paraphrase dropped");
  assert.equal(k.keyProcesses.includes("single eddy"), true, "verbatim process phrase preserved");
  assert.equal(k.keyProcesses.includes("eddy exchange between adjacent cells"), false, "non-verbatim composite process dropped");
  assert.ok(out.dropped.some((d) => /anchors: dropped/.test(d)));
});

test("basic plans only use concepts grounded verbatim in proposition and source; no fake fallback", () => {
  const node = c47LikeNode();
  const slots = conceptSlotsOf(node);
  assert.equal(slots.slots.includes("turbulent eddies"), false, "word-overlap must not create a concept slot");
  assert.equal(slots.slots.includes("turbulent diffusion"), true);
  assert.equal(slots.slots.includes("net flux"), false, "source-only phrase is absent from the proposition, so it is not a Basic concept slot");
  const plans = buildBasicQuestionPlans(node);
  assert.deepEqual(plans.map((p) => p.concept), ["turbulent diffusion"]);
  assert.equal(plans.some((p) => /core claim/i.test(p.concept)), false);
  // No grounded concept at all -> no Basic plan; never ask about an invented
  // "core claim" placeholder.
  const empty = buildBasicQuestionPlans({ proposition: "A mechanism produces an effect.", keyEntities: ["unmentioned phrase"], keyProcesses: [] });
  assert.deepEqual(empty, []);
});

test("basic grounding rejects the reported turbulent-eddies question even with real related quotes", () => {
  const realQuotes = [
    SOURCE_P2,
    "the only exchange velocity is due to a single eddy moving fluid at velocity",
  ];
  const bad = validateBasicQuestionGrounding({
    question: "What are turbulent eddies in fluid flow?",
    concept: "turbulent eddies",
    evidenceQuotes: realQuotes,
    proposition: C47_PROPOSITION,
    contextText: SOURCE,
  });
  assert.equal(bad.passed, false);
  assert.ok(bad.issues.some((i) => /UNGROUNDED_CONCEPT/.test(i) && /proposition/.test(i)));
  assert.ok(bad.issues.some((i) => /UNGROUNDED_CONCEPT/.test(i) && /Source Context/.test(i)));
  assert.ok(bad.issues.some((i) => /NO_CONCEPT_EVIDENCE/.test(i)));
});

test("basic grounding accepts a grounded definition, rejects off-concept questions and fake or concept-free quotes", () => {
  const good = validateBasicQuestionGrounding({
    question: "What is turbulent diffusion?",
    concept: "turbulent diffusion",
    evidenceQuotes: [SOURCE_P2],
    proposition: C47_PROPOSITION,
    contextText: SOURCE,
  });
  assert.equal(good.passed, true, good.issues.join("; "));

  const offConcept = validateBasicQuestionGrounding({
    question: "What is the concentration gradient?",
    concept: "turbulent diffusion",
    evidenceQuotes: [SOURCE_P2],
    proposition: C47_PROPOSITION,
    contextText: SOURCE,
  });
  assert.equal(offConcept.passed, false);
  assert.ok(offConcept.issues.some((i) => /QUESTION_OFF_CONCEPT/.test(i)));

  const fakeQuote = validateBasicQuestionGrounding({
    question: "What is turbulent diffusion?",
    concept: "turbulent diffusion",
    evidenceQuotes: ["Turbulent diffusion is the chaotic mixing of ocean eddies at all scales."],
    proposition: C47_PROPOSITION,
    contextText: SOURCE,
  });
  assert.equal(fakeQuote.passed, false);
  assert.ok(fakeQuote.issues.some((i) => /UNVERIFIED_EVIDENCE_QUOTE/.test(i)));

  const relatedOnly = validateBasicQuestionGrounding({
    question: "What is turbulent diffusion?",
    concept: "turbulent diffusion",
    evidenceQuotes: ["the only exchange velocity is due to a single eddy moving fluid at velocity"],
    proposition: C47_PROPOSITION,
    contextText: SOURCE,
  });
  assert.equal(relatedOnly.passed, false);
  assert.ok(relatedOnly.issues.some((i) => /NO_CONCEPT_EVIDENCE/.test(i)));
});

test("basic answer and thinking concision directives and hard length budgets are enforced", async () => {
  const answerDirective = answerTypeDirective("basic");
  const thinkingDirective = thinkingTypeDirective("basic");
  assert.match(answerDirective, /BASIC definitional question/);
  assert.match(answerDirective, new RegExp(String(BASIC_ANSWER_MAX_CHARS)));
  assert.match(thinkingDirective, /BASIC definitional question/);
  assert.match(thinkingDirective, new RegExp(String(BASIC_THINKING_MAX_CHARS)));
  assert.equal(answerTypeDirective("single"), "");
  assert.equal(thinkingTypeDirective("single"), "");

  for (const tpl of [qaPrompts.getExtractTemplate(), qaPrompts.getEnhanceTemplate(), qaPrompts.getAnswerTemplate(), qaPrompts.getCorrectTemplate()]) {
    assert.ok(tpl.includes("{{question_type_directive}}"), "answer stage prompt must accept the type directive");
  }
  assert.ok(thinkPrompts.getThinkingPrepareTemplate().includes("{{question_type_directive}}"));
  assert.ok(thinkPrompts.getThinkingGenerateTemplate().includes("{{question_type_directive}}"));

  const longBasicAnswer = {
    question: "What is turbulent diffusion?",
    questionType: "basic",
    answer: "Turbulent diffusion is a concept. ".repeat(40),
  };
  const answerValidation = await validateArtifact("answer", longBasicAnswer, {}, {});
  assert.equal(answerValidation.passed, false);
  assert.ok(answerValidation.issues.some((i) => /basic answer is too long/.test(i)));

  const longSingleAnswer = { ...longBasicAnswer, questionType: "single" };
  const singleValidation = await validateArtifact("answer", longSingleAnswer, {}, {});
  assert.equal(singleValidation.passed, true, "length budget applies only to Basic definitional answers");

  const conciseAnswer = { question: "What is turbulent diffusion?", questionType: "basic", answer: "Turbulent diffusion is the transport of a substance by random turbulent fluctuations; it is commonly parameterized as a flux proportional to the concentration gradient." };
  const conciseValidation = await validateArtifact("answer", conciseAnswer, {}, {});
  assert.equal(conciseValidation.passed, true, conciseValidation.issues.join("; "));

  const LT = String.fromCharCode(60);
  const openTag = `${LT}think>`;
  const closeTag = `${LT}/think>`;
  const longThinking = {
    question: "What is turbulent diffusion?",
    questionType: "basic",
    answer: conciseAnswer.answer,
    thinking: `${openTag}${"This derivation explores the complete topic in detail. ".repeat(30)}${closeTag}`,
  };
  const thinkingValidation = await validateArtifact("thinking", longThinking, {}, {});
  assert.equal(thinkingValidation.passed, false);
  assert.ok(thinkingValidation.issues.some((i) => /basic thinking is too long/.test(i)));

  const conciseThinking = { ...longThinking, thinking: `${openTag}Turbulent diffusion moves material by random turbulent fluctuations; its down-gradient flux is parameterized as proportional to the concentration gradient.${closeTag}` };
  const conciseThinkingValidation = await validateArtifact("thinking", conciseThinking, {}, {});
  assert.equal(conciseThinkingValidation.passed, true, conciseThinkingValidation.issues.join("; "));
  const singleThinking = await validateArtifact("thinking", { ...longThinking, questionType: "single" }, {}, {});
  assert.equal(singleThinking.passed, true, "length budget applies only to Basic thinking");
});

test("reading-notes extraction composes the fixed two-part Chinese study-note form", () => {
  const { normalizeInventory, composeReadingNote, isReadingNoteText } = require("../../src/core/chunking/server/knowledge");
  const source = "A scheme is stable if none among all elementary functions grows without bound over time.";
  const parsed = {
    knowledge_inventory: [
      {
        id: "K1",
        passage_summary: "这段话讲了 von Neumann 稳定性分析：把数值解分解为基本模态，并判断模态是否随时间无界增长。",
        learning_objective: "掌握 von Neumann 稳定性分析的判据",
        source_evidence: [source],
        knowledge_type: "principle",
        scientific_significance: "high",
        generalizability: "general",
        quantitative_status: "qualitative",
        independent_value: true,
      },
    ],
    knowledge_relations: [],
    math_targets: [],
  };
  const out = normalizeInventory(parsed, { text: source });
  const p = out.points[0];
  assert.equal(p.extractionStyle, "reading_notes");
  assert.equal(isReadingNoteText(p.proposition), true);
  assert.match(p.proposition, /^这段话讲了.+。我应该从这段文字中掌握.+知识。$/);
  assert.equal(p.note, p.proposition);
  assert.ok(p.passageSummary && p.learningObjective);
  assert.equal(p.sourceEvidence[0], source);
  assert.equal(composeReadingNote(" 这段话讲了：某内容。", "掌握某知识。"), "这段话讲了某内容。我应该从这段文字中掌握某知识。");
  assert.equal(composeReadingNote("这段话从物理角度解释稳定性条件。", "理解稳定性条件"), "这段话讲了从物理角度解释稳定性条件。我应该从这段文字中掌握理解稳定性条件知识。");
  assert.equal(composeReadingNote("这段话主要介绍了某方法。", "理解某方法"), "这段话讲了某方法。我应该从这段文字中掌握理解某方法知识。");
  const viaBuilder = require("../../src/core/chunking/server/knowledge").buildKnowledgePrompt({ text: "abc", quota: 1, style: "reading_notes" });
  assert.match(viaBuilder, /阅读笔记整理专家/);
  assert.match(viaBuilder, /"title"/);
  assert.match(viaBuilder, /"passage_summary"/);
  assert.match(viaBuilder, /"learnings"/);
  assert.match(viaBuilder, /"key_concepts"/);
  assert.match(viaBuilder, /"math_targets"/);
  assert.match(viaBuilder, /不要抠细节/);
  assert.match(viaBuilder, /也不要太宽泛/);
});

test("conceptual reading notes v2 normalize title/summary/learnings, grounded key concepts and math targets", () => {
  const { normalizeInventory, isReadingNoteText, composeReadingNote } = require("../../src/core/chunking/server/knowledge");
  const source = "The amplification factor is complex. A scheme is stable if none of the modes grows. For diffusion, rho = 1 - 4D sin^2(k_z Delta z / 2). The saw-tooth mode is the most dangerous.";
  const parsed = {
    chunk_overview: { main_purpose: "放大因子", scope: "稳定性", main_topics: ["稳定性"] },
    knowledge_inventory: [
      {
        id: "K1",
        title: "放大因子",
        passage_summary: "介绍用复数放大因子表示离散模态的时间演化，并建立其模和辐角与模态增长率、传播频率之间的联系。",
        learnings: ["放大因子的模如何决定数值模态的增长或衰减。", "放大因子的辐角如何决定相位变化。", "放大因子与复频率之间的转换关系。"],
        knowledge_type: "model",
        scientific_significance: "high",
        generalizability: "general",
        quantitative_status: "quantitative",
        independent_value: true,
        source_evidence: ["The amplification factor is complex.", "A scheme is stable if none of the modes grows."],
        key_concepts: ["amplification factor", "invented concept"],
        key_entities: [],
        key_processes: [],
      },
    ],
    knowledge_relations: [],
    math_targets: [
      {
        id: "M1",
        type: "quantitative_relationship",
        statement: "The amplification factor for diffusion is one minus four D sin squared half-angle.",
        equations: ["rho = 1 - 4D sin^2(k_z Delta z / 2)"],
        variables: [{ symbol: "rho", meaning: "amplification factor" }],
        assumptions: ["constant coefficient diffusion"],
        derivation_steps: [],
        applicability: "diffusion",
        linked_points: ["K1"],
        source_evidence: ["For diffusion, rho = 1 - 4D sin^2(k_z Delta z / 2)."],
      },
    ],
  };
  const out = normalizeInventory(parsed, { text: source });
  const p = out.points[0];
  assert.equal(p.extractionStyle, "reading_notes");
  assert.equal(p.noteVersion, "concept-notes-v2");
  assert.equal(p.noteTitle, "放大因子");
  assert.equal(p.passageSummary, "介绍用复数放大因子表示离散模态的时间演化，并建立其模和辐角与模态增长率、传播频率之间的联系");
  assert.equal(p.learnings.length, 3);
  assert.deepEqual(p.keyEntities, ["amplification factor"], "key_concepts must be verbatim in source and note evidence");
  assert.equal(p.proposition.includes("**这段话讲了什么：**"), true);
  assert.equal(p.proposition.includes("**可以学到什么：**"), true);
  assert.equal(isReadingNoteText(p.proposition), true);
  assert.equal(composeReadingNote({ title: "放大因子", passageSummary: "介绍某关系。", learnings: ["理解某关系。"] }).includes("- 理解某关系。"), true);
  assert.equal(out.mathTargets.length, 1, "math scan must remain active alongside notes");
  assert.deepEqual(out.mathTargets[0].linkedPoints, ["K1"]);
  assert.equal(out.mathTargets[0].equations[0], "rho = 1 - 4D sin^2(k_z Delta z / 2)");
});

test("reading-note key concepts seed basic plans while holistic summary does not break grounding", () => {
  const { buildBasicQuestionPlans } = require("../../src/core/questions/server/basic-plans");
  const note = {
    extractionStyle: "reading_notes",
    noteVersion: "concept-notes-v2",
    noteTitle: "放大因子",
    passageSummary: "介绍复数放大因子的含义和稳定性判据。",
    learnings: ["放大因子的模如何决定衰减。", "放大因子的辐角如何决定相位。"],
    proposition: "放大因子\n\n**这段话讲了什么：** 介绍复数放大因子的含义和稳定性判据。",
    keyEntities: ["amplification factor"],
    keyProcesses: [],
    sourceParagraphs: [{ paragraphId: "c48::p1", text: "The amplification factor is complex and its modulus describes growth or decay." }],
  };
  assert.deepEqual(buildBasicQuestionPlans(note).map((p) => p.concept), ["amplification factor"]);
  const bad = { ...note, keyEntities: ["turbulent eddies"] };
  assert.deepEqual(buildBasicQuestionPlans(bad).map((p) => p.concept), [], "note key concepts must remain source-grounded");
});

test("reading-note basics use listed grounded key concepts instead of Chinese summary wording", () => {
  const { validateBasicQuestionGrounding } = require("../../src/core/questions/server/grounding");
  const base = {
    question: "What is a Fourier series?",
    concept: "Fourier series",
    evidenceQuotes: ["The discrete Fourier series represents the function as a sum of harmonics."],
    proposition: "冯·诺依曼稳定性分析\n\n**这段话讲了什么：** 把离散解分解为傅里叶初等模态。",
    contextText: "The discrete Fourier series represents the function as a sum of harmonics.",
    allowedConcepts: ["Fourier series"],
    noteMode: true,
  };
  assert.equal(validateBasicQuestionGrounding(base).passed, true);
  assert.equal(validateBasicQuestionGrounding({ ...base, concept: "unlisted concept", question: "What is an unlisted concept?", evidenceQuotes: ["unlisted concept occurs"] }).passed, false);
  assert.equal(validateBasicQuestionGrounding({ ...base, evidenceQuotes: ["A quote without the term."] }).passed, false);
});

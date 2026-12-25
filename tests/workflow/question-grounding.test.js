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

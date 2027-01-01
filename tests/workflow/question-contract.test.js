"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { detectSourceScaffolding, isIntroductionChunk, isIntroductionSectionKey } = require("../../src/workflow/services/question-contract");

test("source-scaffolding detector catches unprovided-discourse references", () => {
  for (const text of [
    "Which statements about the 2004 Sumatra tsunami are supported by the discussion?",
    "According to the discussion of data acquisition, how are heat flux and vorticity obtained?",
    "Which statements are correct, as presented in the introductory discussion?",
    "In the discussion of the Kolmogorov -5/3 spectrum, which alternative power law was proposed?",
    "As discussed above, the boundary treatment needs a virtual value.",
    "The passage states that the scheme is stable.",
    "According to the source, the eddy coefficient is constant.",
  ]) assert.ok(detectSourceScaffolding(text), `expected scaffolding flag: ${text}`);
});

test("source-scaffolding detector keeps standalone scientific wording and the allowed textbook-heuristic hedge", () => {
  for (const text of [
    "Which statements about the 2004 Sumatra tsunami are correct?",
    "The source term S is placed on the right-hand side of the equation.",
    "The textbook's argument is that a lower-order boundary treatment may sometimes be tolerated, but its global effect must still be assessed.",
    "According to the Lax-Richtmyer equivalence theorem, consistency and stability imply convergence.",
    "A finite-difference equation for the velocity is integrated in time.",
  ]) assert.equal(detectSourceScaffolding(text), null, `unexpected scaffolding flag: ${text}`);
});

test("Introduction chapter detection uses chapter metadata and the Ch1 section key", () => {
  assert.equal(isIntroductionChunk({ chapterPath: ["Introduction"], title: "Introduction — Section 1.2 Importance" }), true);
  assert.equal(isIntroductionChunk({ chapterPath: ["The Coriolis Force"], title: "2. The Coriolis Force — Section 2.1 Rotating framework" }), false);
  assert.equal(isIntroductionChunk({ title: "Introduction — Section 1.1 Objective" }), true);
  assert.equal(isIntroductionSectionKey("1.2"), true);
  assert.equal(isIntroductionSectionKey("2.1"), false);
  assert.equal(isIntroductionSectionKey(""), false);
});

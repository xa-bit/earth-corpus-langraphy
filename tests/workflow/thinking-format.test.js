"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateThinkFormat, repairThinkEnvelope } = require("../../src/core/thinking/server/pipeline");
const O = "<think>";
const C = "</think>";

test("thinking envelope deterministic repair wraps missing outer tags and preserves content byte-for-byte", () => {
  const body = "Let \\(x\\) vary slowly.\n\\[ q=-D\\frac{dc}{dx}. \\]\nThis yields the closure.";
  assert.equal(validateThinkFormat(body).valid, false);
  const noTags = repairThinkEnvelope(body);
  assert.equal(validateThinkFormat(noTags).valid, true);
  assert.equal(noTags, `${O}\n${body}\n${C}`);

  const closingOnly = `${body}\n${C}`;
  assert.equal(repairThinkEnvelope(closingOnly), `${O}\n${body}\n${C}`);

  const braced = `{\n${body}\n}`;
  assert.equal(repairThinkEnvelope(braced), `${O}\n${body}\n${C}`);

  const openingOnly = `${O}\n${body}`;
  assert.equal(repairThinkEnvelope(openingOnly), `${O}\n${body}\n${C}`);

  const valid = `${O}\n${body}\n${C}`;
  assert.equal(repairThinkEnvelope(valid), null);
  assert.equal(repairThinkEnvelope(`prefix ${O}\nbody\n${C} suffix`), null);
  assert.equal(repairThinkEnvelope(`${O} a ${C} text ${O} b ${C}`), null);
  assert.equal(repairThinkEnvelope(""), null);
});

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { renderMarkdownWithMath } = require("../../src/web/server/markdown");
const prompts = require("../../src/core/questions/server/prompts");

function visibleHtml(html) {
  return String(html).replace(/<annotation[\s\S]*?<\/annotation>/g, "");
}

test("undelimited Unicode math inside a question is compiled to MathML", () => {
  const text = "In infinitesimal-volume tracer conservation, ∂c/∂t = −∂q_x/∂x − ∂q_y/∂y − ∂q_z/∂z, what physical meaning does each term on the right-hand side have?";
  const html = renderMarkdownWithMath(text);
  assert.match(html, /<math\b/);
  assert.match(html, /<msub>\s*<mi>q<\/mi>\s*<mi>x<\/mi>\s*<\/msub>/);
  const visible = visibleHtml(html);
  assert.ok(!visible.includes("q_x"), "raw underscore notation must not remain visible");
  assert.match(visible, /In infinitesimal-volume tracer conservation,/);
  assert.match(visible, /what physical meaning does each term/);
});

test("plain math masking handles ASCII raw math without touching prose, currency, code or identifiers", () => {
  const math = renderMarkdownWithMath("Equation: q_x = -D c_x, where D is diffusivity.");
  assert.match(math, /<math\b/);
  assert.ok(!visibleHtml(math).includes("q_x"));
  const prose = renderMarkdownWithMath("Infinitesimal-volume tracer conservation and my_variable_name remain ordinary prose; price is $5 and costs $7.");
  assert.ok(!prose.includes("<math"), "no false math conversion in ordinary prose/currency/identifier");
  const code = renderMarkdownWithMath("Use `q_x = 1` in code.");
  assert.ok(code.includes("<code>q_x = 1</code>"), "inline code must stay literal");
  assert.ok(!code.includes("<math"));
  const explicit = renderMarkdownWithMath("Already delimited $q_y = 2$ still compiles.");
  assert.match(explicit, /<math\b/);
});

test("all question generation prompts require inline LaTeX dollar delimiters", () => {
  const names = [
    "INDIVIDUAL_BASIC_GENERATION_PROMPT_EN",
    "INDIVIDUAL_GENERATION_PROMPT_EN",
    "COUNTEREXAMPLE_GENERATION_PROMPT_EN",
    "WITHIN_DOCUMENT_GROUP_GENERATION_PROMPT_EN",
    "CROSS_DOCUMENT_GROUP_GENERATION_PROMPT_EN",
  ];
  for (const name of names) {
    assert.match(prompts[name], /inline LaTeX wrapped in single dollar delimiters/, `${name} must require dollar-delimited math`);
    assert.match(prompts[name], /Never emit bare Unicode\/ASCII math/, `${name} must forbid bare raw math`);
  }
});

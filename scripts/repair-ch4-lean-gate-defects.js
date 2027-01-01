#!/usr/bin/env node
"use strict";

/**
 * Repair the five Chapter-4 items flagged by ch4-lean-gate-v1:
 *  - c37::qb5::base2 (base): coefficient a must be +(u_{2dt}-u_{dt})/((2^m-1)dt^m),
 *    not negative, because the stem defines ε_u = ũ - u (4.50).
 *  - c37::qb5::base2::mc: option B has the same spurious minus.
 *  - c37::qb6::base1::trap: the original statement was actually true (a pseudo-trap);
 *    replace it with the reciprocal-ratio statement which genuinely returns -m.
 *  - c37::qb6::base1::sc: key B is wrong; A is the correct orientation -> key A.
 *  - c37::qb6::base1::mc: option A is also true -> key A,B,C; fix rationale.
 *
 * Writes section-questions.jsonl, section-questions/<chunk>.json, and mirrors the
 * changed trap into step07 answers / step08 thinking. No generation cache is touched.
 */
const path = require("path");
const { readJsonl, readJson, writeJsonlAtomic, writeJson, safeFilename } = require("../src/workflow/services/store");

const RUN = "section-chunks-review-v1";
const ROOT = process.argv.find((x) => x.startsWith("--output-root="))?.slice("--output-root=".length) || "/Users/xsc/d/try/book";
const shop = path.join(ROOT, "Introduction to Geophysical Fluid Dynamics", "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const questionsFile = path.join(step4, "section-questions.jsonl");
const answersFile = path.join(shop, "step 07-answer", RUN, "answers.jsonl");
const thinkingFile = path.join(shop, "step 08-thinking", RUN, "thinking.jsonl");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const qid = (suffix) => `${BOOK}::${suffix}`;

const IDS = {
  qa: qid("c37::qb5::base2"),
  mc5: qid("c37::qb5::base2::mc"),
  trap6: qid("c37::qb6::base1::trap"),
  sc6: qid("c37::qb6::base1::sc"),
  mc6: qid("c37::qb6::base1::mc"),
};

const trapStatement = String.raw`For a discretization whose leading error is $\epsilon_u(s)=\tilde u_s-u=a s^m$ at every step $s$, with $m>0$ a positive integer, $\Delta t\ne 0$ and $a\ne 0$, and with $\tilde u_{\Delta t}$, $\tilde u_{2\Delta t}$ and $\tilde u_{4\Delta t}$ evaluated at the same physical time $t$, the truncation order is recovered from the three solutions as $m=\frac{1}{\log 2}\log\!\left(\frac{\tilde u_{2\Delta t}-\tilde u_{\Delta t}}{\tilde u_{4\Delta t}-\tilde u_{2\Delta t}}\right)$.`;
const trapAnswer = String.raw`The statement is incorrect. With $\tilde u_s-u=a s^m$ at every step $s$, subtracting the $\Delta t$ and $2\Delta t$ solutions gives $\tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m$, while subtracting the $2\Delta t$ and $4\Delta t$ solutions gives $\tilde u_{4\Delta t}-\tilde u_{2\Delta t}=a\,2^m(2^m-1)\Delta t^m$. The ratio of the $4\Delta t$ difference to the $2\Delta t$ difference is therefore $2^m$, so the correct estimate is $m=\frac{1}{\log 2}\log\!\left(\frac{\tilde u_{4\Delta t}-\tilde u_{2\Delta t}}{\tilde u_{2\Delta t}-\tilde u_{\Delta t}}\right)$. The displayed expression uses the reciprocal ratio, which is $2^{-m}$, so it returns $-m$, not $m$.`;
const trapThinking = String.raw`1. Write the error ansatz at the three step sizes: $\tilde u_{\Delta t}-u=a\Delta t^m$, $\tilde u_{2\Delta t}-u=a(2\Delta t)^m$, $\tilde u_{4\Delta t}-u=a(4\Delta t)^m$.
2. Subtract consecutive pairs: $\tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m$ and $\tilde u_{4\Delta t}-\tilde u_{2\Delta t}=a\,2^m(2^m-1)\Delta t^m$.
3. Divide the $4\Delta t$ difference by the $2\Delta t$ difference; the factors $a$, $(2^m-1)$ and $\Delta t^m$ cancel (all nonzero since $a\ne 0$, $m>0$, $\Delta t\ne 0$), leaving $2^m$.
4. Hence $\log_2[(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})/(\tilde u_{2\Delta t}-\tilde u_{\Delta t})]=m$. The displayed formula uses the reciprocal ratio, so it returns $-m$, not $m$.
5. The corrected estimate is $m=\frac{1}{\log 2}\log\!\left(\frac{\tilde u_{4\Delta t}-\tilde u_{2\Delta t}}{\tilde u_{2\Delta t}-\tilde u_{\Delta t}}\right)$.`;

const scRationale = String.raw`Subtracting the ansatz at $\Delta t$ and $2\Delta t$ gives $\tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m$, and at $2\Delta t$ and $4\Delta t$ gives $\tilde u_{4\Delta t}-\tilde u_{2\Delta t}=a\,2^m(2^m-1)\Delta t^m$. The ratio of the $4\Delta t$ difference to the $2\Delta t$ difference is $2^m$, so its base-2 logarithm is $m$: option A is correct. Option B inverts the ratio and returns $-m$. Option C uses the non-consecutive difference $\tilde u_{4\Delta t}-\tilde u_{\Delta t}=a(4^m-1)\Delta t^m$, whose ratio to $\tilde u_{2\Delta t}-\tilde u_{\Delta t}$ is $(4^m-1)/(2^m-1)=2^m+1$, not $2^m$. Option D subtracts an extra 1 from the correct logarithm.`;

const mc6Rationale = String.raw`Option A is correct: $\tilde u_{2\Delta t}-\tilde u_{\Delta t}=a(2^m-1)\Delta t^m$ and $\tilde u_{4\Delta t}-\tilde u_{2\Delta t}=a\,2^m(2^m-1)\Delta t^m$, so the ratio of the $4\Delta t$ difference to the $2\Delta t$ difference equals $2^m$ and its base-2 logarithm is $m$. Option B is also correct: the reciprocal ratio is $2^{-m}$, whose base-2 logarithm is $-m$. Option C is correct: the estimate is obtained from computed solutions and is therefore applicable to nonlinear discretized systems as a convergence-rate diagnostic. Option D is false: a method that should be second order but shows only first-order convergence on well-behaved problems most likely has a programming or implementation error, not an exact discretization.`;

function main() {
  const questions = readJsonl(questionsFile);
  const byId = new Map(questions.map((q) => [q.questionId, q]));
  const must = (id) => { const q = byId.get(id); if (!q) throw new Error(`missing question ${id}`); return q; };

  // c37::qb5::base2 — sign of a in the base reference answer
  const qa5 = must(IDS.qa);
  for (const k of ["referenceAnswer", "answer"]) {
    const before = qa5[k];
    const after = before.replace("a=-\\frac{\\tilde{u}_{2\\Delta t}-\\tilde{u}_{\\Delta t}}{(2^m-1)\\Delta t^m}", "a=\\frac{\\tilde{u}_{2\\Delta t}-\\tilde{u}_{\\Delta t}}{(2^m-1)\\Delta t^m}");
    if (after === before) throw new Error(`${IDS.qa}.${k}: expected negative-a text not found`);
    qa5[k] = after;
  }

  // c37::qb5::base2::mc — option B sign
  const mc5 = must(IDS.mc5);
  let changed5 = false;
  for (const arrName of ["options"]) {
    for (const o of mc5[arrName] || []) if (o.label === "B" && o.text.includes("a=-\\frac")) { o.text = o.text.replace("a=-\\frac", "a=\\frac"); changed5 = true; }
  }
  for (const o of mc5.assessmentMeta?.options || []) if (o.label === "B" && o.text.includes("a=-\\frac")) { o.text = o.text.replace("a=-\\frac", "a=\\frac"); changed5 = true; }
  if (!changed5) throw new Error(`${IDS.mc5}: option B negative-a text not found`);
  mc5.rationale = String.raw`A is correct: the ratio of successive differences is $2^m$, giving (4.54). B is correct: with $m$ estimated, solving $\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}=a(2^m-1)\Delta t^m$ for $a$ gives $a=+\frac{\tilde{u}_{2\Delta t}-\tilde{u}_{\Delta t}}{(2^m-1)\Delta t^m}$, consistent with $\epsilon_u=\tilde u-u$. C is correct: the formula assumes the leading power law and neglects higher-order terms, so it recovers $m$ well only at sufficiently fine resolution. D is incorrect: the differences must be taken at the same physical time $t$, not at the same time-step index $n$, because the solutions at different time steps reach the same physical time after different numbers of steps.`;

  // c37::qb6::base1::trap — replace pseudo-trap with reciprocal-ratio trap
  const trap6 = must(IDS.trap6);
  trap6.question = trapStatement;
  trap6.referenceAnswer = trapAnswer;
  trap6.answer = trapAnswer;
  trap6.thinking = trapThinking;
  trap6.counterexample = {
    flawType: "false_premise",
    falsePremise: "The reciprocal ratio $\\frac{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}{\\tilde u_{4\\Delta t}-\\tilde u_{2\\Delta t}}$ equals $2^m$, so its base-2 logarithm gives $m$.",
    whyFalse: "Under the stated power law, $\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}=a(2^m-1)\\Delta t^m$ and $\\tilde u_{4\\Delta t}-\\tilde u_{2\\Delta t}=a\\,2^m(2^m-1)\\Delta t^m$. The ratio of the $4\\Delta t$ difference to the $2\\Delta t$ difference is $2^m$; the displayed ratio is its reciprocal, $2^{-m}$, so its base-2 logarithm is $-m$, not $m$.",
    expectedCorrection: "The correct estimate is $m=\\frac{1}{\\log 2}\\log\\!\\left(\\frac{\\tilde u_{4\\Delta t}-\\tilde u_{2\\Delta t}}{\\tilde u_{2\\Delta t}-\\tilde u_{\\Delta t}}\\right)$.",
  };
  if (trap6.assessmentMeta) trap6.assessmentMeta.stem = trapStatement;

  // c37::qb6::base1::sc — key A
  const sc6 = must(IDS.sc6);
  sc6.correctOption = "A";
  if (sc6.assessmentMeta) sc6.assessmentMeta.correctOption = "A";
  sc6.rationale = scRationale;

  // c37::qb6::base1::mc — A is also true
  const mc6 = must(IDS.mc6);
  mc6.correctOptions = ["A", "B", "C"];
  if (mc6.assessmentMeta) mc6.assessmentMeta.correctOptions = ["A", "B", "C"];
  mc6.rationale = mc6Rationale;

  writeJsonlAtomic(questionsFile, questions);

  // Mirror the changed items into their chunk JSON files.
  const changedChunk = new Set([qa5.chunkId, mc5.chunkId, trap6.chunkId]);
  for (const chunkId of changedChunk) {
    const file = path.join(step4, "section-questions", `${safeFilename(chunkId)}.json`);
    const doc = readJson(file, null);
    if (!doc || !Array.isArray(doc.items)) continue;
    doc.items = doc.items.map((q) => byId.get(q.questionId) || q);
    writeJson(file, doc);
  }

  // Mirror the changed trap into answers/thinking.
  for (const [file, fields] of [[answersFile, ["question", "answer", "thinking"]], [thinkingFile, ["question", "thinking"]]]) {
    const rows = readJsonl(file);
    let changed = 0;
    for (const r of rows) {
      if (r.questionId !== IDS.trap6) continue;
      r.question = trap6.question;
      if (fields.includes("answer")) r.answer = trapAnswer;
      if (fields.includes("thinking")) r.thinking = trapThinking;
      changed++;
    }
    writeJsonlAtomic(file, rows);
    console.log(`${path.basename(file)}: ${changed} row(s) updated`);
  }

  console.log(JSON.stringify({
    fixed: [IDS.qa, IDS.mc5, IDS.trap6, IDS.sc6, IDS.mc6],
    note: "Ch4 Lean-gate repairs: sign of a (4.50) and reciprocal ratio orientation (4.54); no keys changed except qb6 sc/mc now include the true A option.",
  }, null, 2));
}

main();

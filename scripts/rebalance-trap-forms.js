#!/usr/bin/env node
"use strict";
// Rebalance the block-round trap QAs to approximately 50/50 statement/question form.
// The generator requested a seeded random form; models sometimes returned the other
// valid form and the validator accepted it (53 statement / 22 question). This script
// rewrites 15 of the wanted-question-but-got-statement traps into question form,
// preserving the same knowledge point and the same single false premise.
// Trap QAs are not part of the default objective eval; objective rows are untouched.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, safeFilename } = require("../src/workflow/services/store");
const { extractJson } = require("./generate-section-logic-questions");

const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const ROUND = "chapter14-15-block-qa-round";
const dir = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const log = (...a) => console.log(...a);
const str = (v) => String(v == null ? "" : v).trim();
const HINT_RE = /\b(if not|if any|whether|is (?:this|it|the (?:statement|claim|assertion)) (?:correct|true|valid)|do you agree|check whether|identify (?:the )?(?:error|mistake|issue|problem|flaw)|what is wrong|what is the (?:error|problem|mistake)|comment on|spot the error|false premise|counterexample|trap|explain why or why not)\b/i;

function seedFrom(s) { return crypto.createHash("sha1").update(String(s)).digest().readUInt32BE(0); }
function seededShuffle(arr, seedStr) { const a = arr.slice(); let s = seedFrom(seedStr); for (let i = a.length - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
async function pool(items, limit, fn) { const out = new Array(items.length); let next = 0; const worker = async () => { while (true) { const i = next++; if (i >= items.length) return; try { out[i] = await fn(items[i], i); } catch (e) { out[i] = { __error: e.message }; } } }; await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker)); return out; }

(async () => {
  const qFile = path.join(dir, "section-questions.jsonl");
  const questions = readJsonl(qFile);
  const blockLogic = new Map(readJsonl(path.join(dir, "block-logic.jsonl")).map((b) => [`${b.chunkId}#${b.blockIndex}`, b]));
  const innerDir = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "previews", "inner-segments", RUN);
  const blockText = new Map();
  for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
    const inner = readJson(path.join(innerDir, f), null);
    for (const seg of inner?.segments || []) blockText.set(`${inner.chunkId}#${seg.index}`, seg.text || "");
  }
  const traps = questions.filter((q) => q.generationType === ROUND && q.variant === "trap_qa");
  const targets = traps.filter((q) => {
    const want = seededShuffle(["statement", "question"], `${q.chunkId}|block${q.blockIndex}|trap`)[0];
    return want === "question" && q.trapForm === "statement";
  });
  log(`trap QAs ${traps.length}; targets for question-form rewrite ${targets.length}`);
  const model = getRawModel("deepseek-v4.1-flash");
  const promptMeta = getPrompt("trap-qa-question-form-rewrite");
  const cacheDir = path.join(dir, "chapter14-15-block-cache", "qa");
  const answersFile = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 07-answer", RUN, "answers.jsonl");
  const thinkingFile = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 08-thinking", RUN, "thinking.jsonl");
  const answers = readJsonl(answersFile);
  const thinking = readJsonl(thinkingFile);
  let done = 0;
  const results = await pool(targets, 3, async (q) => {
    const base = questions.find((x) => x.questionId === q.baseQuestionId);
    const bl = blockLogic.get(`${q.chunkId}#${q.blockIndex}`) || {};
    const btext = blockText.get(`${q.chunkId}#${q.blockIndex}`) || "";
    const payload = {
      block_text: btext.slice(0, 12000), small_chain: bl.smallChain || null,
      base_qa: base ? { question: base.question, reference_answer: base.referenceAnswer, assumptions: base.assumptions, focus_point: base.focusPoint } : null,
      trap: { question: q.question, trap_form: q.trapForm, counterexample: q.counterexample, reference_answer: q.referenceAnswer, thinking: q.thinking, assumptions: q.assumptions, focus_point: q.focusPoint, chain_step_ids: q.chainStepIds, evidence_quotes: q.evidenceQuotes },
    };
    let lastErr = null;
    for (let a = 1; a <= 3; a++) {
      try {
        const raw = await chatCompletion({ ...model, temperature: 0.25, maxTokens: 4096, reasoningId: "effort:none" }, promptMeta.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { timeoutMs: 300000, retries: 1 });
        const o = extractJson(raw);
        const question = str(o.question);
        if (!/\?\s*$/.test(question)) throw new Error("not a question ending with ?");
        if (HINT_RE.test(question)) throw new Error("hint word in question");
        const ce = o.counterexample || {};
        const fp = str(ce.false_premise || ce.falsePremise), wf = str(ce.why_false || ce.whyFalse), ec = str(ce.expected_correction || ce.expectedCorrection);
        if (!fp || !wf || !ec) throw new Error("counterexample incomplete");
        const ref = str(o.reference_answer || o.referenceAnswer);
        if (!ref || !/\b(false|incorrect|wrong|invalid|not true|should be|instead|correct(?:ed)?)\b/i.test(ref)) throw new Error("reference answer does not identify/correct false premise");
        const think = str(o.thinking);
        if (think.length < 40) throw new Error("thinking too short");
        return {
          qid: q.questionId, question, trapForm: "question", counterexample: { falsePremise: fp, whyFalse: wf, expectedCorrection: ec },
          referenceAnswer: ref, thinking: think, assumptions: Array.isArray(o.assumptions) ? o.assumptions.map(str).filter(Boolean) : q.assumptions,
          focusPoint: str(o.focus_point || o.focusPoint) || q.focusPoint, chainStepIds: q.chainStepIds,
          evidenceQuotes: Array.isArray(o.evidence_quotes || o.evidenceQuotes) ? (o.evidence_quotes || o.evidenceQuotes).map(str).filter(Boolean) : q.evidenceQuotes,
        };
      } catch (e) { lastErr = e.message; }
    }
    throw new Error(`trap ${q.questionId}: ${lastErr}`);
  });
  for (const r of results) {
    if (!r || r.__error) { log("FAILED", r?.__error); continue; }
    const q = questions.find((x) => x.questionId === r.qid);
    Object.assign(q, {
      question: r.question, trapForm: r.trapForm, counterexample: r.counterexample, referenceAnswer: r.referenceAnswer, answer: r.referenceAnswer,
      thinking: r.thinking, assumptions: r.assumptions, focusPoint: r.focusPoint, evidenceQuotes: r.evidenceQuotes,
      trapFormRebalancedAt: new Date().toISOString(),
    });
    const aRows = answers.filter((x) => x.questionId === r.qid);
    for (const a of aRows) { a.question = r.question; a.trapForm = r.trapForm; a.answer = r.referenceAnswer; a.thinking = r.thinking; a.rebalancedAt = q.trapFormRebalancedAt; }
    const tRows = thinking.filter((x) => x.questionId === r.qid);
    for (const t of tRows) { t.question = r.question; t.trapForm = r.trapForm; t.thinking = r.thinking; t.rebalancedAt = q.trapFormRebalancedAt; }
    // update per-block QA cache so a future generator rerun does not re-accept the old statement trap
    const cf = path.join(cacheDir, `${safeFilename(q.chunkId)}__block${q.blockIndex}.json`);
    if (fs.existsSync(cf)) {
      const c = readJson(cf, null);
      if (c && c.data && c.data.trapQa) {
        Object.assign(c.data.trapQa, { question: r.question, trapForm: r.trapForm, falsePremise: r.counterexample.falsePremise, whyFalse: r.counterexample.whyFalse, expectedCorrection: r.counterexample.expectedCorrection, referenceAnswer: r.referenceAnswer, thinking: r.thinking, assumptions: r.assumptions, focusPoint: r.focusPoint, evidenceQuotes: r.evidenceQuotes });
        writeJson(cf, c);
      }
    }
    // per-chunk mirror
    const mf = path.join(dir, "section-questions", `${safeFilename(q.chunkId)}.json`);
    if (fs.existsSync(mf)) { const m = readJson(mf, null); if (m?.items) { const it = m.items.find((x) => x.questionId === r.qid); if (it) Object.assign(it, q); writeJson(mf, m); } }
    done++;
  }
  writeJsonlAtomic(qFile, questions);
  writeJsonlAtomic(answersFile, answers);
  writeJsonlAtomic(thinkingFile, thinking);
  const sumFile = path.join(dir, "chapter14-15-block-qa-summary.json");
  const sum = readJson(sumFile, null);
  if (sum) {
    const live = questions.filter((q) => q.generationType === ROUND && q.variant === "trap_qa");
    sum.trapForms = { statement: live.filter((q) => q.trapForm === "statement").length, question: live.filter((q) => q.trapForm === "question").length };
    sum.trapFormNote = "Seeded random form was requested in generation; model sometimes returned the other valid form. 15 wanted-question/actual-statement traps were rewritten to question form by scripts/rebalance-trap-forms.js.";
    sum.trapFormsRebalancedAt = new Date().toISOString();
    writeJson(sumFile, sum);
  }
  log(`rewritten ${done}/${targets.length}; live trap forms`, liveCount(questions));
  function liveCount(qs) { const t = qs.filter((q) => q.generationType === ROUND && q.variant === "trap_qa"); return { statement: t.filter((x) => x.trapForm === "statement").length, question: t.filter((x) => x.trapForm === "question").length }; }
})().catch((e) => { console.error(e.stack || e); process.exit(1); });

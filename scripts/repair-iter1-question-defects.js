#!/usr/bin/env node
"use strict";
// Iteration-1 repair: complete multi-choice keys (2–3 correct policy) with clean rationales,
// and minimally rewrite true/false statements flagged by blind post-analysis.
// Uses the audit's corrected key / defect notes; re-evaluation and post-analysis must follow.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");
const { writeChunkPreviews } = require("../src/workflow/services/chunk-preview");

const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const EVAL_ID = arg("eval-id", "section-ch15-16-block-qa-ds-iter1");
const shop = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);
const innerDir = path.join(shop, "previews", "inner-segments", RUN);
const short = (c) => String(c).split("::").pop();
const str = (v) => String(v == null ? "" : v).trim();
const arr = (v) => Array.isArray(v) ? v : [];

function loadSource() {
  const bl = new Map(readJsonl(path.join(step4, "block-logic.jsonl")).map((b) => [`${short(b.chunkId)}#${b.blockIndex}`, b]));
  const text = new Map();
  for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
    const j = readJson(path.join(innerDir, f), null);
    for (const s of j?.segments || []) text.set(`${short(j.chunkId)}#${s.index}`, s.text || "");
  }
  return { bl, text };
}

async function call(promptId, payload, cfg) {
  const p = getPrompt(promptId); if (!p) throw new Error(`missing prompt ${promptId}`);
  const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens: 1600, reasoningId: "effort:none" }, p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { timeoutMs: 300000, retries: 1 });
  const x = extractJsonFromLLMOutput(raw);
  if (!x || typeof x !== "object") throw new Error(`bad JSON from ${promptId}`);
  return x;
}

(async () => {
  const items = readJsonl(path.join(evalDir, "ds-post-analysis.jsonl")).filter((x) => x.fault !== "model");
  const qs = readJsonl(path.join(step4, "section-questions.jsonl"));
  const src = loadSource();
  const cfg = getRawModel("deepseek-v4.1-flash");
  const results = [];
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++; if (i >= items.length) return;
      const x = items[i]; const q = qs.find((y) => y.questionId === x.questionId);
      if (!q) { console.error("missing q", x.questionId); continue; }
      const key = `${short(x.chunkId)}#${x.blockIndex}`;
      const block_text = src.text.get(key) || ""; const small_chain = src.bl.get(key)?.smallChain || null;
      const notes = [x.question_audit?.reason, x.arbitration?.reason, ...(x.question_audit?.defects || []).map((d) => d.description)].filter(Boolean).join("\n");
      try {
        if (x.kind === "multiChoice") {
          const cands = [x.question_audit?.corrected_key, x.arbitration?.corrected_key, x.answer_audit?.correct_answer_from_source, x.evaluatedKey]
            .filter(Array.isArray).map((a) => [...new Set(a.map((z) => str(z).toUpperCase()))].filter((z) => /^[A-D]$/.test(z)).sort()).filter((a) => a.length >= 2 && a.length <= 3);
          cands.sort((a, b) => b.length - a.length);
          const corrected = cands[0];
          if (!corrected) throw new Error("no valid corrected key candidate");
          const res = await call("mc-key-repair", { block_text, small_chain, question: q.question, options: q.options, corrected_key: corrected, audit_notes: notes }, cfg);
          const rationale = str(res.rationale);
          if (rationale.length < 40) throw new Error("rationale too short");
          q.repairedPostAnalysis = { at: new Date().toISOString(), evalId: EVAL_ID, kind: "multiChoice", previousKey: arr(q.correctOptions), correctedKey: corrected, reason: "Blind post-analysis found a literally true option omitted; project policy now allows 2–3 correct options; key completed and rationale regenerated." };
          q.correctOptions = corrected; if (q.assessmentMeta) q.assessmentMeta.correctOptions = corrected; q.rationale = rationale;
          results.push({ id: q.questionId, kind: x.kind, fault: x.fault, previousKey: x.evaluatedKey, correctedKey: corrected, rationaleChars: rationale.length });
        } else if (x.kind === "trueFalse") {
          const res = await call("tf-repair", { block_text, small_chain, question: q.question, statement: q.statement, expected_answer: q.expectedAnswer, rationale: q.rationale, assumptions: q.assumptions, audit_notes: notes }, cfg);
          const stmt = str(res.statement); const exp = res.expected_answer; const rationale = str(res.rationale);
          if (!stmt || /\?/.test(stmt) || typeof exp !== "boolean" || rationale.length < 30) throw new Error("invalid tf repair");
          q.repairedPostAnalysis = { at: new Date().toISOString(), evalId: EVAL_ID, kind: "trueFalse", previousExpected: q.expectedAnswer, expectedAnswer: exp, reason: "Blind post-analysis found a missing condition / overstrong or out-of-block claim; statement minimally rewritten." };
          q.statement = stmt; q.expectedAnswer = exp; q.question = `Determine whether the following statement is true or false: ${stmt}`;
          q.rationale = rationale; q.assumptions = arr(res.assumptions).map(str).filter(Boolean);
          q.assessmentMeta = { ...(q.assessmentMeta || {}), statement: stmt, expectedAnswer: exp };
          results.push({ id: q.questionId, kind: x.kind, fault: x.fault, expectedAnswer: exp, statement: stmt.slice(0, 160) });
        } else { console.log("skip kind", x.kind, q.questionId); }
      } catch (e) {
        console.error("REPAIR FAILED", q.questionId, e.message || e);
        results.push({ id: q.questionId, error: String(e.message || e) });
      }
      console.log(`[repair] ${i + 1}/${items.length} ${q.questionId.split("::").slice(-3).join("::")}`);
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => worker()));
  writeJsonlAtomic(path.join(step4, "section-questions.jsonl"), qs);
  for (const f of fs.readdirSync(path.join(step4, "section-questions")).filter((x) => x.endsWith(".json"))) {
    const p = path.join(step4, "section-questions", f); const j = readJson(p, null); if (!j?.items) continue;
    let changed = false;
    for (let k = 0; k < j.items.length; k++) {
      const nq = qs.find((y) => y.questionId === j.items[k].questionId);
      if (nq && nq.repairedPostAnalysis && nq.repairedPostAnalysis.at) { j.items[k] = nq; changed = true; }
    }
    if (changed) writeJson(p, j);
  }
  writeChunkPreviews({ book: { bookId: BOOK, outputDir: shop }, runId: RUN });
  writeJson(path.join(evalDir, "repair-1-summary.json"), { evalId: EVAL_ID, repairedAt: new Date().toISOString(), results });
  console.log(JSON.stringify({ repaired: results.filter((r) => !r.error).length, failed: results.filter((r) => r.error).length, byKind: results.reduce((a, r) => { a[r.kind || "err"] = (a[r.kind || "err"] || 0) + 1; return a; }, {}) }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

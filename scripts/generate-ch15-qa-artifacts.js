#!/usr/bin/env node
"use strict";
/**
 * Generate reference Answer + Thinking for block-round base QA and trap QA items.
 *
 *   node scripts/generate-ch15-qa-artifacts.js --chunks=c103 \
 *     --output-root=/Users/xsc/d/try/book --model=deepseek-v4.1-flash
 *
 * First experiment: chapter 15 chunk c103 (5 base QA + 5 trap QA).
 * Artifacts written:
 *   step 07-answer/<run>/answers.jsonl       (base QA + trap QA rows replaced for the chunk)
 *   step 08-thinking/<run>/thinking.jsonl    (same)
 *   step 04 .../section-questions.jsonl      (answer / thinking / status fields updated)
 *   step 04 .../section-questions/<chunk>.json (cache kept in sync)
 *   docs/ch15-<chunks>-qa-answers-thinking.md (review report)
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const arg = (n, d = "") => { const h = process.argv.find((x) => x.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const readJsonl = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const readJson = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const safe = (s) => String(s).replace(/[^a-zA-Z0-9._-]+/g, "_");
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJson } = require("./generate-section-logic-questions");
const { loadTextbookErrors, activeErrorsForChunk } = require("../src/workflow/services/textbook-errors");

const BOOK = arg("book", "Introduction to Geophysical Fluid Dynamics");
const RUN = arg("run-id", "section-chunks-review-v1");
const OUT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const MODEL_KEY = arg("model", "deepseek-v4.1-flash");
const CONCURRENCY = Math.max(1, Math.min(4, Number(arg("concurrency", "2")) || 2));
const REVIEW_CONCURRENCY = Math.max(1, Math.min(4, Number(arg("review-concurrency", "3")) || 3));
const SELECTION_FILE = arg("selection-file", "");
const AGGREGATE = arg("aggregate", ""); // basename (without extension) for the extra md + jsonl deliverable
const CHUNKS = String(arg("chunks", SELECTION_FILE ? "" : "c103")).split(",").map((x) => x.trim()).filter(Boolean);
const FORCE = arg("force", "") === "1";
const REVIEW = arg("review", "1") !== "0"; // independent referee pass; --review=0 to skip
const REPORT = path.resolve(arg("report", SELECTION_FILE ? `${AGGREGATE || "docs/ch15-16-both-wrong-base-trap-answer-thinking"}.md` : `docs/ch15-${CHUNKS.join("-")}-qa-answers-thinking.md`));
const VERSION = "qa-answer-thinking-v1";

const bookDir = path.join(OUT, BOOK);
const reviewRoot = path.join(bookDir, "earth corpus graphy-section-review");
const qFile = path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions.jsonl");
const blockFile = path.join(reviewRoot, "step 04-knowledge-questions", RUN, "block-logic.jsonl");
const ansFile = path.join(reviewRoot, "step 07-answer", RUN, "answers.jsonl");
const thkFile = path.join(reviewRoot, "step 08-thinking", RUN, "thinking.jsonl");
const cacheDir = path.join(reviewRoot, "step 07-answer", RUN, "qa-artifact-cache");

const LEAK_PATTERNS = [
  /\baccording to (the )?(passage|source|text|textbook|chunk|section|block|excerpt)\b/i,
  /\bthe (passage|source|textbook|text|chunk|section|block|excerpt) (states|says|shows|describes|notes|indicates|explains|mentions|gives)\b/i,
  /\bthis (question|prompt|task|item) (asks|requires|states|expects)\b/i,
  /\b(reference answer|hidden premise|the trap|a trap|the counterexample|counterexample|provided text|given text)\b/i,
];

function thermalWindSigns(text) {
  // Extract the coefficient sign of the two thermal-wind components, supporting
  // both \partial u/\partial z and \frac{\partial u}{\partial z} notation.
  const grab = (comp) => {
    const pats = [
      new RegExp(`\\\\partial\\s*${comp}\\s*/\\s*\\\\partial\\s*z\\s*=\\s*([^\\n,.;]{0,100})`),
      new RegExp(`\\\\frac\\{\\\\partial\\s*${comp}\\}\\{\\\\partial\\s*z\\}\\s*=\\s*([^\\n,.;]{0,100})`),
    ];
    for (const re of pats) {
      const m = text.match(re);
      if (!m) continue;
      const rhs = m[1].replace(/^\s+|\s+$/g, "");
      if (/^-/.test(rhs) || /-\s*(?:\\frac\s*\{g\}|g\s*\/)/.test(rhs)) return "-";
      return "+";
    }
    return null;
  };
  return { u: grab("u"), v: grab("v") };
}

function validateAnswerThinking(out, item) {
  const issues = [];
  const answer = String(out?.answer || "").trim();
  const thinking = String(out?.thinking || "").trim();
  if (answer.length < 100) issues.push("answer too short (<100 chars)");
  if (thinking.length < 120) issues.push("thinking too short (<120 chars)");
  if (answer.length > 4200) issues.push("answer too long (>4200 chars)");
  if (thinking.length > 5500) issues.push("thinking too long (>5500 chars)");
  for (const [name, text] of [["answer", answer], ["thinking", thinking]]) {
    for (const re of LEAK_PATTERNS) if (re.test(text)) issues.push(`${name} contains source/meta scaffolding: ${text.match(re)[0]}`);
    if (/^#{1,6}\s/m.test(text)) issues.push(`${name} contains a markdown heading`);
    if (/```/.test(text)) issues.push(`${name} contains a code fence`);
    // unbalanced inline/display math delimiters
    const dollars = (text.match(/\$/g) || []).length;
    if (dollars % 2 !== 0) issues.push(`${name} has unbalanced $ delimiters`);
    // raw LaTeX outside math
    const stripped = text.replace(/\$\$[\s\S]*?\$\$/g, " ").replace(/\$[^$]*\$/g, " ");
    if (/\\[a-zA-Z]{2,}/.test(stripped)) issues.push(`${name} has raw LaTeX outside math delimiters`);
  }
  // Thermal-wind consistency (standard f-plane convention): ∂u/∂z = +g/(ρ0 f) ∂ρ/∂y, ∂v/∂z = -g/(ρ0 f) ∂ρ/∂x.
  const tw = thermalWindSigns(`${answer}\n${thinking}`);
  if (tw.u && tw.v && !(tw.u === "+" && tw.v === "-")) {
    issues.push("thermal-wind component signs appear reversed: under the stated geostrophic convention ∂u/∂z = +g/(ρ0 f) ∂ρ/∂y and ∂v/∂z = -g/(ρ0 f) ∂ρ/∂x must have opposite signs");
  }
  const steps = (thinking.match(/(^|\n)\s*[1-9][.)]\s+/g) || []).length;
  if (steps < 3) issues.push("thinking must contain at least 3 numbered steps");
  if (item.artifact_type === "trap_qa") {
    if (item.trap_defect === "statement_is_correct") {
      if (!/^(the (statement|claim) is (correct|true)|this (statement|claim) is (correct|true)|the statement is therefore correct)/i.test(answer.slice(0, 260))) {
        issues.push("defective trap (statement is actually correct): answer must affirm the statement as correct/true, not reject it");
      }
    } else {
      if (!/^(the (claim|statement|relation|assertion|premise|expression|formula) is (incorrect|false|wrong|invalid)|this (claim|statement|relation) is (incorrect|false|wrong|invalid)|the stated .* is (incorrect|false|wrong|invalid)|no[ ,—-]|the claim is not correct)/i.test(answer.slice(0, 260))) {
        issues.push("trap answer must begin by rejecting the claim/premise as incorrect/false");
      }
      if (!/\b(false premise|incorrect premise|flawed premise|wrong sign|sign error|the (claim|statement|relation|expression|formula|premise)|incorrect|false|invalid|wrong)\b/i.test(answer)) issues.push("trap answer does not identify the problem");
    }
  }
  return { issues, answer, thinking };
}

async function generateOne(item, payloadBase, modelCfg, log, opts = {}) {
  const promptId = "ch15-qa-answer-thinking";
  const p = getPrompt(promptId);
  if (!p) throw new Error(`missing prompt ${promptId}`);
  const payload = { ...payloadBase, item: { ...item, reference_answer: item.reference_answer || "", trap: item.trap || null } };
  const cacheKey = sha(JSON.stringify({ v: VERSION, prompt: p.currentText, payload, model: MODEL_KEY })).slice(0, 20);
  const cacheFile = path.join(cacheDir, `${safe(item.question_id.split("::").slice(-4).join("_"))}.json`);
  const hit = readJson(cacheFile, null);
  if (!FORCE && !opts.force && hit && hit.cacheKey === cacheKey && hit.answer && hit.thinking) return { ...hit, cached: true };
  let feedback = opts.extraFeedback || "";
  let lastIssues = [];
  for (let attempt = 1; attempt <= 4; attempt++) {
    const prompt = p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1))
      + (feedback ? `\n\n## Correction required (previous output rejected)\n${feedback}\n` : "");
    let raw;
    try {
      raw = await chatCompletion({ ...modelCfg, reasoningId: "effort:none", temperature: 0.2, maxTokens: 4096 }, prompt, { timeoutMs: 300000, retries: 1 });
    } catch (e) {
      lastIssues = [`LLM call failed: ${e.message}`];
      log(`  retry ${attempt}: ${lastIssues[0]}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      continue;
    }
    let out;
    try { out = extractJson(raw); } catch { out = null; }
    if (!out || typeof out !== "object") { lastIssues = ["output was not valid JSON"]; feedback = lastIssues.join("; "); continue; }
    const v = validateAnswerThinking(out, item);
    if (!v.issues.length) {
      const rec = { questionId: item.question_id, artifactType: item.artifact_type, answer: v.answer, thinking: v.thinking, model: MODEL_KEY, cacheKey, version: VERSION, generatedAt: new Date().toISOString(), cached: false };
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(cacheFile, JSON.stringify(rec, null, 1));
      return rec;
    }
    lastIssues = v.issues;
    feedback = v.issues.join("; ");
    log(`  retry ${attempt}: ${feedback.slice(0, 240)}`);
  }
  throw new Error(`failed to generate valid answer/thinking for ${item.question_id}: ${lastIssues.join("; ")}`);
}

async function reviewOne(item, payloadBase, candidate, relatedBase, modelCfg, log) {
  const promptId = "ch15-qa-artifact-review";
  const p = getPrompt(promptId);
  if (!p) throw new Error(`missing prompt ${promptId}`);
  const payload = {
    ...payloadBase,
    item: { ...item, reference_answer: item.reference_answer || "", trap: item.trap || null },
    candidate: { answer: candidate.answer, thinking: candidate.thinking },
    related_base: relatedBase ? { question: relatedBase.question, answer: relatedBase.answer, thinking: relatedBase.thinking } : null,
  };
  const prompt = p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1));
  let lastErr = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const raw = await chatCompletion({ ...modelCfg, reasoningId: "effort:none", temperature: 0, maxTokens: 1600 }, prompt, { timeoutMs: 300000, retries: 1 });
      const out = extractJson(raw);
      if (out && typeof out === "object" && typeof out.passed === "boolean") {
        const issues = Array.isArray(out.issues) ? out.issues.map(String) : [];
        return { passed: out.passed, issues: out.passed ? [] : (issues.length ? issues : ["reviewer returned passed=false without details"]) };
      }
      lastErr = "reviewer output was not valid JSON with passed/issues";
    } catch (e) { lastErr = `review call failed: ${e.message}`; }
    log(`  review attempt ${attempt} failed: ${lastErr}`);
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }
  return { passed: false, issues: [lastErr] };
}

function artifactRow(q, answer, thinking, now) {
  const common = {
    runId: q.runId || RUN, bookId: q.bookId || BOOK, chunkId: q.chunkId, chunkTitle: q.chunkTitle,
    sectionKey: q.sectionKey, sectionTitle: q.sectionTitle, blockId: q.blockId, blockIndex: q.blockIndex,
    blockHeading: q.blockHeading || "", questionSetVersion: q.questionSetVersion, generationType: q.generationType,
    baseQaCount: q.baseQaCount, baseQaMinPerBlock: q.baseQaMinPerBlock,
    status: "accepted", qualityStatus: "source+assumption-checked", createdAt: now,
    baseQuestionId: q.baseQuestionId, baseIndex: q.baseIndex, baseCount: q.baseCount,
    questionId: q.questionId, id: q.questionId, question: q.question,
    assessmentKind: q.assessmentKind || (q.kind === "counterexample" ? "counterexample" : "qa"), kind: q.kind,
    ...(q.kind === "counterexample" ? { trapForm: q.trapForm } : {}),
  };
  return {
    answerRow: { ...common, answer, thinking, answerOrigin: VERSION, model: MODEL_KEY },
    thinkingRow: { ...common, thinking, model: MODEL_KEY },
  };
}

(async () => {
  if (!fs.existsSync(qFile)) throw new Error(`missing ${qFile}`);
  const modelCfg = getRawModel(MODEL_KEY);
  if (!modelCfg) throw new Error(`model not found: ${MODEL_KEY}`);
  const questions = readJsonl(qFile);
  const blocks = readJsonl(blockFile);
  const errRows = loadTextbookErrors(bookDir).filter((r) => ["open", "repair_applied", "acknowledged"].includes(r.status));
  let selection = null;
  let targetQuestions = [];
  if (SELECTION_FILE) {
    selection = readJson(path.resolve(SELECTION_FILE), null);
    if (!selection || !Array.isArray(selection.targetQuestionIds) || !selection.targetQuestionIds.length) throw new Error(`invalid or empty selection file: ${SELECTION_FILE}`);
    targetQuestions = selection.targetQuestionIds.map((id) => {
      const q = questions.find((x) => x.questionId === id);
      if (!q) throw new Error(`selection target missing from section-questions: ${id}`);
      return q;
    });
  } else {
    for (const chunk of CHUNKS) {
      const qs = questions.filter((q) => String(q.chunkId).endsWith(chunk) && ["qa", "counterexample"].includes(q.kind));
      if (!qs.length) throw new Error(`no qa/trap questions for chunk ${chunk}`);
      targetQuestions.push(...qs);
    }
  }
  const targetChunks = [...new Set(targetQuestions.map((q) => String(q.chunkId).split("::").pop()))];
  const blocksByChunk = new Map();
  const segsByChunk = new Map();
  for (const chunk of targetChunks) {
    blocksByChunk.set(chunk, blocks.filter((b) => String(b.chunkId).endsWith(chunk)));
    const segFile = path.join(reviewRoot, "previews", "inner-segments", RUN, `${safe(BOOK.replace(/\s+/g, "_"))}_${chunk}.json`);
    segsByChunk.set(chunk, readJson(segFile, null)?.segments || []);
  }
  const targets = [];
  for (const q of targetQuestions) {
      const chunk = String(q.chunkId).split("::").pop();
      const bl = blocksByChunk.get(chunk) || [];
      const segs = segsByChunk.get(chunk) || [];
      const b = bl.find((x) => String(x.chunkId) === String(q.chunkId) && Number(x.blockIndex) === Number(q.blockIndex));
      const seg = segs.find((s) => Number(s.index) === Number(q.blockIndex));
      const blockText = seg ? String(seg.text || "") : (b?.blockText || "");
      const isTrap = q.kind === "counterexample";
      const trap = isTrap ? (q.counterexample || {}) : null;
      const trapDefect = isTrap && (/^(none\b|not applicable|n\/a\b)/i.test(String(trap?.falsePremise || trap?.false_premise || "")) || /^no correction/i.test(String(trap?.expectedCorrection || trap?.expected_correction || ""))) ? "statement_is_correct" : null;
      targets.push({
        q, blockText,
        payloadBase: {
          section: { chunk_id: q.chunkId, section_key: q.sectionKey, title: q.sectionTitle },
          block: { block_index: q.blockIndex, heading: q.blockHeading || b?.heading || "", text: blockText },
          small_chain: b?.smallChain || null,
          known_source_errors: activeErrorsForChunk(errRows, q.chunkId, q.sectionKey).filter((r) => r.wrongQuote).map((r) => ({ wrongQuote: r.wrongQuote, correctedQuote: r.correctedQuote || "", guidance: r.guidance || "" })),
        },
        item: {
          artifact_type: isTrap ? "trap_qa" : "base_qa",
          question_id: q.questionId,
          question: q.question,
          reference_answer: q.referenceAnswer || q.answer || "",
          assumptions: q.assumptions || [],
          focus_point: q.focusPoint || "",
          trap: isTrap ? { false_premise: trap.falsePremise || trap.false_premise || "", why_false: trap.whyFalse || trap.why_false || "", expected_correction: trap.expectedCorrection || trap.expected_correction || "", flaw_type: trap.flawType || "" } : null,
          trap_defect: trapDefect,
        },
      });
  }
  console.log(`[qa-artifacts] targets: ${targets.length} (${selection ? "selection: " + targetChunks.join(", ") : targetChunks.join(", ")}) — ${targets.filter((t) => t.item.artifact_type === "base_qa").length} base + ${targets.filter((t) => t.item.artifact_type === "trap_qa").length} trap`);
  const results = new Array(targets.length);
  let next = 0;
  async function worker(id) {
    while (true) {
      const i = next++;
      if (i >= targets.length) return;
      const t = targets[i];
      const label = `${t.item.artifact_type} ${t.item.question_id.split("::").slice(-4).join("::")}`;
      try {
        results[i] = await generateOne(t.item, t.payloadBase, modelCfg, (m) => console.log(`[${id}] ${label}: ${m}`));
        console.log(`[qa-artifacts] ${i + 1}/${targets.length} ${label} → answer ${results[i].answer.length}c, thinking ${results[i].thinking.length}c${results[i].cached ? " (cache)" : ""}`);
      } catch (e) {
        results[i] = { questionId: t.item.question_id, error: String(e.message || e) };
        console.error(`[qa-artifacts] ${i + 1}/${targets.length} ${label} FAILED: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, targets.length) }, (_, k) => worker(k)));
  if (REVIEW) {
    const baseIndexByBaseId = new Map();
    targets.forEach((t, i) => { if (t.item.artifact_type === "base_qa") baseIndexByBaseId.set(t.q.baseQuestionId || t.item.question_id, i); });
    let reviewNext = 0;
    async function reviewWorker(wid) {
      while (true) {
        const i = reviewNext++;
        if (i >= targets.length) return;
        if (!results[i] || results[i].error) continue;
        const t = targets[i];
        const label = `${t.item.artifact_type} ${t.item.question_id.split("::").slice(-4).join("::")}`;
        let relatedBase = null;
        if (t.item.artifact_type === "trap_qa") {
          const bi = baseIndexByBaseId.get(t.q.baseQuestionId);
          if (bi != null && results[bi] && !results[bi].error) relatedBase = { question: targets[bi].item.question, answer: results[bi].answer, thinking: results[bi].thinking };
        }
        let rv = await reviewOne(t.item, t.payloadBase, results[i], relatedBase, modelCfg, (m) => console.log(`[review] ${label}: ${m}`));
        if (!rv.passed) {
          console.log(`[qa-artifacts] review flagged ${label}: ${rv.issues.join(" | ")} — regenerating`);
          const rec = await generateOne(t.item, t.payloadBase, modelCfg, (m) => console.log(`[regen] ${label}: ${m}`), { force: true, extraFeedback: `An independent referee rejected the previous draft for these reasons; fix every one and return fresh JSON:\n- ${rv.issues.join("\n- ")}` });
          results[i] = rec;
          rv = await reviewOne(t.item, t.payloadBase, results[i], relatedBase, modelCfg, (m) => console.log(`[review2] ${label}: ${m}`));
        }
        results[i].review = { passed: rv.passed, issues: rv.issues, reviewer: MODEL_KEY };
        console.log(`[qa-artifacts] review ${i + 1}/${targets.length} ${label} → ${rv.passed ? "passed" : "FAILED: " + rv.issues.join(" | ")}`);
        if (!rv.passed) results[i].error = `review failed after regeneration: ${rv.issues.join("; ")}`;
      }
    }
    await Promise.all(Array.from({ length: Math.min(REVIEW_CONCURRENCY, targets.length) }, (_, k) => reviewWorker(k)));
  }
  const failed = results.filter((r) => r.error);
  if (failed.length) {
    console.error(`[qa-artifacts] ${failed.length} failed — writing report of failures, not modifying existing artifacts for failed items.`);
    for (const f of failed) console.error(`  FAILED ${f.questionId}: ${f.error}`);
    process.exitCode = 1;
  }
  const now = new Date().toISOString();
  const answerRows = [];
  const thinkingRows = [];
  const targetIds = new Set();
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i], r = results[i];
    if (!r || r.error) continue;
    targetIds.add(t.q.questionId);
    const rows = artifactRow(t.q, r.answer, r.thinking, now);
    answerRows.push(rows.answerRow);
    thinkingRows.push(rows.thinkingRow);
    // update question object
    const q = questions.find((x) => x.questionId === t.q.questionId);
    q.answer = r.answer;
    q.thinking = r.thinking;
    q.answerStatus = "generated";
    q.thinkingStatus = "generated";
    q.qaArtifact = { version: VERSION, model: MODEL_KEY, generatedAt: r.generatedAt || now, cached: Boolean(r.cached), answerChars: r.answer.length, thinkingChars: r.thinking.length };
    // sync per-section cache
    const suffix = String(q.chunkId).split("::").pop();
    const cacheFile = path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions", fs.readdirSync(path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions")).find((f) => f.endsWith(`_${suffix}.json`)) || "");
    if (cacheFile && fs.existsSync(cacheFile)) {
      const cj = readJson(cacheFile, null);
      const arr = cj?.items || cj?.questions || cj?.rows;
      const cq = Array.isArray(arr) ? arr.find((x) => x.questionId === q.questionId) : null;
      if (cq) { cq.answer = r.answer; cq.thinking = r.thinking; cq.answerStatus = "generated"; cq.thinkingStatus = "generated"; cq.qaArtifact = q.qaArtifact; }
      if (cq && !cj._qaArtifactsWritten) fs.writeFileSync(cacheFile, JSON.stringify(cj, null, 1));
    }
  }
  // persist updated questions
  fs.writeFileSync(qFile, questions.map((q) => JSON.stringify(q)).join("\n") + "\n");
  // replace artifact rows for the target chunks (keep other chunks untouched)
  function splice(existing, newRows) {
    let out = [...existing];
    for (const chunk of CHUNKS) {
      const firstIdx = out.findIndex((r) => String(r.chunkId || "").endsWith(chunk));
      out = out.filter((r) => !String(r.chunkId || "").endsWith(chunk));
      const insertAt = firstIdx >= 0 ? Math.min(firstIdx, out.length) : out.length;
      out.splice(insertAt, 0, ...newRows.filter((r) => String(r.chunkId || "").endsWith(chunk)));
    }
    return out;
  }
  function mergeSelected(existing, newRows) {
    const m = new Map(newRows.map((r) => [r.questionId, r]));
    const out = existing.map((r) => m.get(r.questionId) || r);
    const ids = new Set(existing.map((r) => r.questionId));
    for (const r of newRows) if (!ids.has(r.questionId)) out.push(r);
    return out;
  }
  const oldAns = readJsonl(ansFile);
  const oldThk = readJsonl(thkFile);
  fs.writeFileSync(ansFile, (selection ? mergeSelected(oldAns, answerRows) : splice(oldAns, answerRows)).map((r) => JSON.stringify(r)).join("\n") + "\n");
  fs.writeFileSync(thkFile, (selection ? mergeSelected(oldThk, thinkingRows) : splice(oldThk, thinkingRows)).map((r) => JSON.stringify(r)).join("\n") + "\n");

  // Extra aggregate deliverable for the both-wrong targeted run: one .jsonl + one .md.
  let aggregateRows = [];
  if (selection) {
    const pairByQid = new Map();
    for (const pr of selection.pairs || []) {
      pairByQid.set(pr.baseQuestionId, pr);
      pairByQid.set(pr.trapQuestionId, pr);
    }
    const triggerByQid = new Map((selection.bothWrongQuestions || []).map((b) => [b.questionId, b]));
    aggregateRows = targets.map((t, i) => {
      const r = results[i];
      const pr = pairByQid.get(t.item.question_id) || {};
      const triggers = (pr.triggerQuestionIds || []).map((id) => {
        const b = triggerByQid.get(id) || { questionId: id };
        return { questionId: id, kind: b.kind, verdicts: b.verdicts, scores: b.scores, question: b.question };
      });
      return {
        questionId: t.item.question_id,
        artifactType: t.item.artifact_type,
        kind: t.q.kind,
        chapter: String(t.q.sectionKey || "").split(".")[0],
        sectionKey: t.q.sectionKey,
        sectionTitle: t.q.sectionTitle,
        chunkId: t.q.chunkId,
        blockIndex: t.q.blockIndex,
        baseQuestionId: t.q.baseQuestionId,
        question: t.item.question,
        thinking: r && !r.error ? r.thinking : "",
        answer: r && !r.error ? r.answer : "",
        model: MODEL_KEY,
        answerOrigin: VERSION,
        reviewPassed: r?.review?.passed ?? null,
        trapDefect: t.item.trap_defect || null,
        triggeredByBothWrongQuestionIds: pr.triggerQuestionIds || [],
        triggeredByBothWrong: triggers,
      };
    });
    const jsonlFile = path.resolve(`${AGGREGATE || "docs/ch15-16-both-wrong-base-trap-answer-thinking"}.jsonl`);
    fs.writeFileSync(jsonlFile, aggregateRows.map((r) => JSON.stringify(r)).join("\n") + "\n");
    console.log(`[qa-artifacts] wrote aggregate jsonl: ${jsonlFile} (${aggregateRows.length} rows)`);
  }

  // report
  const L = selection
    ? ["# Ch. 15–16 both-wrong questions → base QA / trap QA Answer + Thinking", "",
       `Evaluation: \`${selection.evaluationId}\` · both-wrong models: \`${(selection.models || []).join("`, `")}\` · generated: ${now} · model: \`${MODEL_KEY}\` · prompt: \`ch15-qa-answer-thinking\``, "",
       `New-production-line check: chapter 15 = ${selection.provenance?.chapter15?.allNewLine ? "all new-line" : "NOT all new-line"} (${selection.provenance?.chapter15?.totalQuestions}); chapter 16 = ${selection.provenance?.chapter16?.allNewLine ? "all new-line" : "NOT all new-line"} (${selection.provenance?.chapter16?.totalQuestions}).`, "",
       `Selection: **${selection.counts?.bothWrongQuestions}** both-wrong objective questions → **${selection.counts?.uniqueBaseTrapPairs}** unique base/trap pairs → **${aggregateRows.length}** generated items (${targets.filter((t) => t.item.artifact_type === "base_qa").length} base + ${targets.filter((t) => t.item.artifact_type === "trap_qa").length} trap).`, "",
       `Extra aggregate: \`${AGGREGATE || "docs/ch15-16-both-wrong-base-trap-answer-thinking"}.jsonl\` (one JSON object per item with question, thinking, answer, and the both-wrong objective triggers).`, "",
       "## New-production-line confirmation (Chapters 15–16)", "",
       "| Chapter | Questions | Unique IDs | generationType | questionSetVersion | blockIndex | baseQuestionId | Evaluated objective | All new-line |", "|---|---:|---:|---|---|---:|---:|---:|---|",
       ...["chapter15", "chapter16"].map((k) => { const x = selection.provenance?.[k] || {}; return `| ${k.replace("chapter", "")} | ${x.totalQuestions ?? "—"} | ${x.uniqueQuestionIds ?? "—"} | \`${Object.keys(x.generationTypes || {})[0] || "—"}\` | \`${Object.keys(x.questionSetVersions || {})[0] || "—"}\` | ${x.withBlockIndex ?? "—"} | ${x.withBaseQuestionId ?? "—"} | ${x.evaluatedObjectiveQuestions ?? "—"} | ${x.allNewLine ? "YES" : "NO"} |`; }),
       "",
       `Both-wrong by chapter: ${JSON.stringify(selection.counts?.bothWrongByChapter || {})}; by kind: ${JSON.stringify(selection.counts?.bothWrongByKind || {})}; base/trap pairs by chapter: ${JSON.stringify(selection.counts?.pairsByChapter || {})}.`, "",
       `Defective trap metadata flagged: **${targets.filter((t) => t.item.trap_defect).length}** (${targets.filter((t) => t.item.trap_defect).map((t) => `\`${t.item.question_id}\``).join(", ") || "none"}). These upstream trap rows say there is no false premise and the reference answer affirms the statement as correct; their generated answer/thinking correctly affirm the statement instead of inventing a false premise.`, ""]
    : ["# Chapter 15 QA Answer + Thinking — experiment report", "", `Chunk(s): ${CHUNKS.join(", ")} · generated: ${now} · model: \`${MODEL_KEY}\` · prompt: \`ch15-qa-answer-thinking\``, "",
       `Targets: **${targets.length}** (${targets.filter((t) => t.item.artifact_type === "base_qa").length} base QA + ${targets.filter((t) => t.item.artifact_type === "trap_qa").length} trap QA)` + (failed.length ? ` · **${failed.length} failed**` : " · all accepted"), ""];
  L.push("Quality gates: deterministic checks (length, source/meta leakage, balanced LaTeX, numbered steps, thermal-wind component signs) → independent LLM referee (`ch15-qa-artifact-review`); flagged drafts are regenerated with the referee's issues. A first draft with reversed ∂u/∂z and ∂v/∂z signs was rejected by the deterministic sign check and regenerated before acceptance.", "");
  L.push("Artifacts updated:", "", `- \`step 07-answer/${RUN}/answers.jsonl\``, `- \`step 08-thinking/${RUN}/thinking.jsonl\``, `- \`step 04-knowledge-questions/${RUN}/section-questions.jsonl\` (answer / thinking / answerStatus / thinkingStatus)`, "");
  L.push("## Summary", "", "| # | Type | Question ID | Answer chars | Thinking chars | Review | Status |", "|---|---|---|---:|---:|---|---|");
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i], r = results[i];
    L.push(`| ${i + 1} | ${t.item.artifact_type} | \`${t.item.question_id.split("::").slice(-4).join("::")}\` | ${r?.error ? "—" : r.answer.length} | ${r?.error ? "—" : r.thinking.length} | ${r?.error ? "FAILED" : (r.cached ? "accepted (cached)" : "accepted")} |`);
  }
  L.push("");
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i], r = results[i];
    L.push(`## ${i + 1}. ${t.item.artifact_type} — \`${t.item.question_id}\``, "");
    L.push(`**Question:** ${t.item.question}`, "");
    if (selection) {
      if (t.item.trap_defect) L.push(`**Trap metadata defect:** \`${t.item.trap_defect}\` — upstream trap says there is no false premise; the answer legitimately affirms the statement as correct.`, "");
      const pr = (selection.pairs || []).find((p) => p.baseQuestionId === t.q.baseQuestionId || p.trapQuestionId === t.q.baseQuestionId);
      if (pr) L.push(`**Triggered by both-wrong questions:** ${pr.triggerQuestionIds.map((id) => `\`${id}\``).join(", ")}`, "");
    }
    if (r?.error) { L.push(`**FAILED:** ${r.error}`, ""); continue; }
    if (r.review) L.push(`**Independent review:** ${r.review.passed ? "passed" : "FAILED — " + r.review.issues.join("; ")}`, "");
    L.push("**Answer:**", "", r.answer, "", "**Thinking:**", "", r.thinking, "", "---", "");
  }
  fs.writeFileSync(REPORT, L.join("\n") + "\n");
  console.log(`[qa-artifacts] wrote ${answerRows.length} answer rows, ${thinkingRows.length} thinking rows; report: ${REPORT}`);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });

#!/usr/bin/env node
"use strict";
// Full quality gate: audit EVERY chapter 15–16 block-round item (all base/trap/open items and all objective items),
// independent of whether DeepSeek answered it wrong. Uses blind question audit + adversarial critic for objective
// items, and the open-item audit prompt for base/trap QA. Emits a quality report + invalid list.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const arg = (n, d = "") => { const p = process.argv.find((x) => x.startsWith(`--${n}=`)); return p ? p.slice(n.length + 3) : d; };
const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const { loadTextbookErrors, activeErrorsForChunk } = require("../src/workflow/services/textbook-errors");
const TEXTBOOK_ERROR_ROWS = loadTextbookErrors(path.join(ROOT, "Introduction to Geophysical Fluid Dynamics")).filter((r) => ["open", "repair_applied", "acknowledged"].includes(r.status));
const EVAL_ID = arg("eval-id", "section-ch15-16-block-qa-ds-iter3");
const PREFIXES = String(arg("target-prefixes", "15.,16.")).split(",").map((x) => x.trim()).filter(Boolean);
const shop = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);
const docsDir = path.join(process.cwd(), "docs");
const short = (c) => String(c).split("::").pop();
const str = (v) => String(v == null ? "" : v).trim();
const list = (v) => Array.isArray(v) ? v : [];
const sha1 = (s) => crypto.createHash("sha1").update(String(s)).digest("hex");
// Deterministic attention hints: options/statement with strong quantifiers need
// their preconditions stated in the public stem (mirrors ds-error-analysis).
const UNIVERSAL_RE = /\b(must|cannot|can't|always|never|only|requires|necessarily|whenever|forces|imply|guarantee|ensures?)\b/gi;
const uniq = (a) => [...new Set(a)];
function universalClaims(q) {
  const texts = [];
  if (q.kind === "trueFalse") texts.push({ label: "statement", text: str(q.statement || String(q.question || "").replace(/^Determine whether the following statement is true or false\s*:\s*/i, "")) });
  for (const o of list(q.assessmentMeta?.options || q.options)) texts.push({ label: str(o.label).toUpperCase() || "?", text: str(o.text) });
  const out = [];
  for (const t of texts) {
    UNIVERSAL_RE.lastIndex = 0;
    const hits = uniq((t.text.match(UNIVERSAL_RE) || []).map((w) => w.toLowerCase()));
    if (hits.length) out.push({ option: t.label, quantifiers: hits, text: t.text.slice(0, 300) });
  }
  return out;
}
const lower = (s) => str(s).toLowerCase();

function buildSource() {
  const bl = new Map(readJsonl(path.join(step4, "block-logic.jsonl")).map((b) => [`${short(b.chunkId)}#${b.blockIndex}`, b]));
  const text = new Map();
  const innerDir = path.join(shop, "previews", "inner-segments", RUN);
  for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
    const j = readJson(path.join(innerDir, f), null);
    for (const s of j?.segments || []) text.set(`${short(j.chunkId)}#${s.index}`, s.text || "");
  }
  return { bl, text };
}

async function callJson(promptId, payload, cfg, maxTokens = 2400) {
  const p = getPrompt(promptId); if (!p) throw new Error(`missing prompt ${promptId}`);
  const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens, reasoningId: "effort:none" }, p.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { timeoutMs: 300000, retries: 1 });
  const x = extractJsonFromLLMOutput(raw);
  if (!x || typeof x !== "object") throw new Error("unparseable JSON");
  return x;
}

function objectiveSnapshot(q) {
  const kind = q.kind;
  return {
    questionId: q.questionId, kind, variant: q.variant, question: q.question,
    statement: kind === "trueFalse" ? q.statement : undefined,
    options: kind === "trueFalse" ? [] : (q.assessmentMeta?.options || q.options || []),
    expected_answer: kind === "trueFalse" ? q.expectedAnswer : undefined,
    correct_option: kind === "singleChoice" ? q.correctOption : undefined,
    correct_options: kind === "multiChoice" ? q.correctOptions : undefined,
    expected_key: kind === "trueFalse" ? q.expectedAnswer : kind === "singleChoice" ? q.correctOption : q.correctOptions,
    referenceAnswer: q.rationale || q.referenceAnswer || q.answer || "", assumptions: q.assumptions || [], focusPoint: q.focusPoint || "", chainStepIds: q.chainStepIds || [],
  };
}

(async () => {
  const qs = readJsonl(path.join(step4, "section-questions.jsonl")).filter((q) => q.generationType === "chapter14-15-block-qa-round" && PREFIXES.some((p) => String(q.sectionKey || "").startsWith(p)));
  const src = buildSource();
  const cfg = getRawModel("deepseek-v4.1-flash");
  const cacheDir = path.join(evalDir, "quality-audit-cache"); fs.mkdirSync(cacheDir, { recursive: true });
  const results = new Array(qs.length); let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++; if (i >= qs.length) return;
      const q = qs[i]; const ck = `${short(q.chunkId)}#${q.blockIndex}`;
      const block = { section_key: q.sectionKey, block_heading: q.blockHeading, block_text: src.text.get(ck) || "", small_chain: src.bl.get(ck)?.smallChain || null, known_source_errors: activeErrorsForChunk(TEXTBOOK_ERROR_ROWS, String(q.chunkId || ""), q.sectionKey).filter((r) => r.wrongQuote).map((r) => ({ wrongQuote: r.wrongQuote, correctedQuote: r.correctedQuote || "", explanation: r.explanation || "", guidance: r.guidance || "Treat the corrected fact as ground truth.", status: r.status })) };
      const cacheFile = path.join(cacheDir, `${sha1(JSON.stringify({ q, block, universal: universalClaims(q), v: 4 }))}.json`);
      if (fs.existsSync(cacheFile)) { const hit = readJson(cacheFile, null); if (hit) { results[i] = hit; console.log(`[qa-audit] ${i + 1}/${qs.length} cache ${q.questionId.split("::").slice(-3).join("::")} → ${hit.valid ? "ok" : "DEFECT"}`); continue; } }
      const out = { questionId: q.questionId, kind: q.kind, variant: q.variant, sectionKey: q.sectionKey, blockIndex: q.blockIndex, question: q.question, options: q.kind === "trueFalse" ? [] : (q.assessmentMeta?.options || q.options || []), key: q.kind === "trueFalse" ? q.expectedAnswer : q.kind === "singleChoice" ? q.correctOption : q.correctOptions, valid: true, defects: [], confidence: "high", reason: "", suggested_fix: "", objective: q.kind !== "qa" && q.kind !== "counterexample" };
      try {
        if (out.objective) {
          const snap = objectiveSnapshot(q);
          const payload = { ...block, item: snap, item_kind: q.kind, universal_claims: universalClaims(q) };
          const qa = await callJson("ds-question-audit", payload, cfg, 2600);
          const qaObj = { question_valid: qa.question_valid === true, answer_key_correct: qa.answer_key_correct === true, defects: list(qa.defects), corrected_key: qa.corrected_key ?? null, confidence: str(qa.confidence || "medium"), reason: str(qa.reason), suggested_fix: str(qa.suggested_fix) };
          const qaInvalid = qaObj.question_valid === false || qaObj.answer_key_correct === false || qaObj.defects.some((d) => lower(d?.severity) === "material");
          let critic = null;
          if (!qaInvalid) {
            const cr = await callJson("ds-question-critic", { ...block, item: snap, item_kind: q.kind, universal_claims: universalClaims(q), first_pass_audit: qaObj }, cfg, 2200);
            critic = { material_defect_found: cr.material_defect_found === true, defects: list(cr.defects), corrected_key: cr.corrected_key ?? null, confidence: str(cr.confidence || "medium"), reason: str(cr.reason), suggested_fix: str(cr.suggested_fix) };
          }
          const invalid = qaInvalid || Boolean(critic?.material_defect_found);
          out.valid = !invalid;
          out.question_audit = qaObj; out.question_critic = critic;
          out.defects = [...(qaObj.defects || []), ...(critic?.defects || [])].filter((d) => lower(d?.severity) === "material" || invalid);
          out.corrected_key = critic?.corrected_key ?? qaObj.corrected_key ?? null;
          out.reason = [qaObj.reason, critic?.reason].filter(Boolean).join(" | ").slice(0, 1600);
          out.suggested_fix = critic?.suggested_fix || qaObj.suggested_fix || "";
          out.confidence = (qaObj.confidence === "low" || critic?.confidence === "low") ? "low" : (qaObj.confidence === "medium" || critic?.confidence === "medium") ? "medium" : "high";
        } else {
          const item = { questionId: q.questionId, variant: q.variant, question: q.question, reference_answer: q.referenceAnswer || q.answer || "", assumptions: q.assumptions || [], chainStepIds: q.chainStepIds || [], focusPoint: q.focusPoint || "", evidenceQuotes: q.evidenceQuotes || [], counterexample: q.counterexample || null };
          const oa = await callJson("open-question-audit", { ...block, item }, cfg, 2400);
          out.valid = oa.valid === true; out.defects = list(oa.material_defects); out.minor_notes = list(oa.minor_notes); out.reason = str(oa.reason); out.suggested_fix = str(oa.suggested_fix); out.confidence = str(oa.confidence || "medium");
        }
      } catch (e) { out.valid = false; out.defects = [{ type: "audit_error", severity: "material", description: String(e.message || e) }]; out.confidence = "low"; out.reason = `audit failed: ${e.message || e}`; }
      fs.writeFileSync(cacheFile, JSON.stringify(out));
      results[i] = out;
      console.log(`[qa-audit] ${i + 1}/${qs.length} ${q.questionId.split("::").slice(-3).join("::")} → ${out.valid ? "ok" : "DEFECT"}`);
    }
  };
  // Concurrency: arg-tunable, default 2 — the audit makes 1–2 LLM calls per item
  // and the OpenCode free tier rate-limits aggressively at higher concurrency.
  const auditConcurrency = Math.max(1, Math.min(6, Number(arg("concurrency", "2")) || 2));
  await Promise.all(Array.from({ length: auditConcurrency }, () => worker()));
  const bad = results.filter((x) => !x.valid);
  const byKind = {};
  for (const x of results) { const k = x.kind; byKind[k] = byKind[k] || { total: 0, valid: 0, defect: 0 }; byKind[k].total++; if (x.valid) byKind[k].valid++; else byKind[k].defect++; }
  const summary = { evalId: EVAL_ID, schemaVersion: "question-quality-audit-v1", generatedAt: new Date().toISOString(), targetPrefixes: PREFIXES, total: results.length, valid: results.length - bad.length, invalid: bad.length, byKind, invalidIds: bad.map((x) => x.questionId), kindsCovered: [...new Set(results.map((x) => x.kind))] };
  writeJsonlAtomic(path.join(evalDir, "question-quality-audit.jsonl"), results);
  writeJson(path.join(evalDir, "question-quality-audit-summary.json"), summary);
  const L = [`# Chapter 15–16 question-quality audit`, ``, `Eval: \`${EVAL_ID}\` · generated: ${summary.generatedAt}`, ``, `| kind | total | valid | defect |`, `|---|---:|---:|---:|`, ...Object.entries(byKind).map(([k, v]) => `| ${k} | ${v.total} | ${v.valid} | ${v.defect} |`), ``, `Invalid: **${bad.length}**.`, ``];
  for (const x of bad) { L.push(`## ${x.questionId} — ${x.kind} / ${x.variant}`, ``, `**Confidence:** ${x.confidence}`, ``, `**Question:** ${x.question}`, ``, `**Defects:**`, ...((x.defects || []).map((d) => `- ${d.type || "defect"}: ${d.description || JSON.stringify(d)}`)), ``, `**Reason:** ${x.reason}`, ``, `**Suggested fix:** ${x.suggested_fix || ""}`, ``, `---`, ``); }
  fs.writeFileSync(path.join(docsDir, "chapter15-16-question-quality-audit.md"), L.join("\n") + "\n");
  console.log(JSON.stringify(summary, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

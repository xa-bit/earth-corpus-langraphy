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
const SOURCE_SCAFFOLD_RE = /\b(according to (?:the )?(?:passage|text|source|section|chunk|block|textbook|excerpt)|in this (?:passage|chunk|section|block|excerpt)|the (?:passage|chunk|source|section|block|textbook|excerpt) (?:states|says|explains|mentions|provides|shows)|the source (?:states|says)|the block (?:states|says)|from the (?:passage|section|text|chunk|block))\b/i;
const PSEUDO_TRAP_RE = /^(?:none\b|n\/?a\b|not applicable|no (?:false|real|actual)? ?premise|no correction|nothing)\b/i;
const TRAP_CORRECT_REF_RE = /^(?:the (?:statement|claim|assertion) is (?:correct|true|valid)|this (?:statement|claim) is (?:correct|true|valid))\b/i;
const OPEN_HINT_RE = /\b(if not|if any|whether|is (?:this|it|the (?:statement|claim|assertion)) (?:correct|true|valid)|do you agree|check whether|identify (?:the )?(?:error|mistake|issue|problem|flaw)|what is wrong|what is the (?:error|problem|mistake)|comment on|spot the error|false premise|counterexample|trap|explain why or why not|is it possible that|can (?:this|these|the) .* (?:exist|hold|coexist))\b/i;

// Full open-item snapshot: the old audit only saw the question + one reference
// string, which is why answer/thinking derivation errors and source-scaffolded
// trap answers passed. Include both answer and thinking plus parent base context.
function openSnapshot(q, byQ) {
  const answer = str(q.answer || q.referenceAnswer || "");
  const reference = str(q.referenceAnswer || q.answer || "");
  const thinking = str(q.thinking || "");
  let related_base = null;
  if (q.kind === "counterexample" && q.baseQuestionId && byQ.get(q.baseQuestionId)) {
    const b = byQ.get(q.baseQuestionId);
    related_base = { question: str(b.question), reference_answer: str(b.referenceAnswer || b.answer || ""), answer: str(b.answer || ""), focusPoint: str(b.focusPoint || ""), chainStepIds: list(b.chainStepIds) };
  }
  return {
    questionId: q.questionId, variant: q.variant, question: str(q.question), reference_answer: reference, answer, thinking,
    assumptions: list(q.assumptions), chainStepIds: list(q.chainStepIds), focusPoint: str(q.focusPoint || ""), evidenceQuotes: list(q.evidenceQuotes), counterexample: q.counterexample || null, related_base,
  };
}

function deterministicOpenDefects(q, byQ) {
  const out = [];
  const add = (type, description) => out.push({ type, severity: "material", description });
  const ref = str(q.referenceAnswer || q.answer || "");
  const answer = str(q.answer || q.referenceAnswer || "");
  const thinking = str(q.thinking || "");
  for (const [label, text] of [["question", str(q.question)], ["reference_answer", ref], ["answer", answer], ["thinking", thinking]]) {
    const m = text && text.match(SOURCE_SCAFFOLD_RE);
    if (m) add("source_scaffolding", `${label} contains source-scaffolding phrase "${m[0]}"; base/trap answers and thinking must be self-contained`);
    const dollars = text ? (text.match(/\$/g) || []).length : 0;
    if (dollars % 2) add("unbalanced_math", `${label} has an odd number of $ math delimiters`);
  }
  if (q.kind === "counterexample") {
    const ce = q.counterexample || {};
    const fp = str(ce.falsePremise || ce.false_premise);
    if (!fp) add("pseudo_trap", "counterexample.falsePremise is missing");
    else if (PSEUDO_TRAP_RE.test(fp) || /^no correction\b/i.test(str(ce.expectedCorrection || ce.expected_correction))) add("pseudo_trap", `trap has no real false premise/correction (falsePremise="${fp.slice(0, 100)}")`);
    if (!str(ce.whyFalse || ce.why_false) || !str(ce.expectedCorrection || ce.expected_correction)) add("pseudo_trap", "trap counterexample metadata is incomplete");
    if (TRAP_CORRECT_REF_RE.test(ref) || TRAP_CORRECT_REF_RE.test(answer) || TRAP_CORRECT_REF_RE.test(thinking)) add("pseudo_trap", "trap reference/answer/thinking says the statement/claim is correct; a trap must be genuinely false");
    if (!thinking) add("missing_thinking", "trap item has no thinking derivation");
    if (OPEN_HINT_RE.test(str(q.question))) add("hint_leakage", `trap public text contains hint phrase "${(str(q.question).match(OPEN_HINT_RE) || [''])[0]}"`);
    if (q.baseQuestionId && byQ.get(q.baseQuestionId)) {
      const b = byQ.get(q.baseQuestionId);
      const shared = list(q.chainStepIds).filter((s) => list(b.chainStepIds).includes(s));
      if (!shared.length) add("base_trap_misalignment", `trap has no shared chain_step_ids with its base QA ${q.baseQuestionId}`);
    }
  }
  if (q.kind === "qa") {
    if (!ref) add("missing_reference_answer", "base QA has no reference answer");
    if (!thinking) { /* base QA thinking is optional; only generated later for selected items */ }
  }
  return out;
}

function universalClaimsOpen(q) {
  const texts = [["question", str(q.question)], ["reference_answer", str(q.referenceAnswer || q.answer || "")], ["answer", str(q.answer || q.referenceAnswer || "")], ["thinking", str(q.thinking || "")]];
  const out = [];
  for (const [label, text] of texts) {
    UNIVERSAL_RE.lastIndex = 0;
    const hits = uniq((text.match(UNIVERSAL_RE) || []).map((w) => w.toLowerCase()));
    if (hits.length) out.push({ label, quantifiers: hits, text: text.slice(0, 500) });
  }
  return out;
}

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
  const ONLY = String(arg("only", "")).split(",").map((x) => x.trim()).filter(Boolean);
  const OUT_SUFFIX = String(arg("out-suffix", "") || (ONLY.length ? "-subset" : ""));
  const allQs = readJsonl(path.join(step4, "section-questions.jsonl")).filter((q) => q.generationType === "chapter14-15-block-qa-round" && PREFIXES.some((p) => String(q.sectionKey || "").startsWith(p)));
  let qs = allQs;
  if (ONLY.length) qs = qs.filter((q) => ONLY.some((en) => String(q.questionId).endsWith(en) || String(q.questionId).includes(en)));
  const byQ = new Map(allQs.map((q) => [q.questionId, q]));
  const src = buildSource();
  const openAuditRev = sha1(JSON.stringify({ audit: getPrompt("open-question-audit")?.currentText || "", critic: getPrompt("open-question-critic")?.currentText || "" })).slice(0, 12);
  const objectiveAuditRev = sha1(JSON.stringify({ audit: getPrompt("ds-question-audit")?.currentText || "", critic: getPrompt("ds-question-critic")?.currentText || "" })).slice(0, 12);
  const cfg = getRawModel("deepseek-v4.1-flash");
  const cacheDir = path.join(evalDir, "quality-audit-cache"); fs.mkdirSync(cacheDir, { recursive: true });
  const results = new Array(qs.length); let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++; if (i >= qs.length) return;
      const q = qs[i]; const ck = `${short(q.chunkId)}#${q.blockIndex}`;
      const block = { section_key: q.sectionKey, block_heading: q.blockHeading, block_text: src.text.get(ck) || "", small_chain: src.bl.get(ck)?.smallChain || null, known_source_errors: activeErrorsForChunk(TEXTBOOK_ERROR_ROWS, String(q.chunkId || ""), q.sectionKey).filter((r) => r.wrongQuote).map((r) => ({ wrongQuote: r.wrongQuote, correctedQuote: r.correctedQuote || "", explanation: r.explanation || "", guidance: r.guidance || "Treat the corrected fact as ground truth.", status: r.status })) };
      const detOpen = (q.kind === "qa" || q.kind === "counterexample") ? deterministicOpenDefects(q, byQ) : [];
      const cacheFile = path.join(cacheDir, `${sha1(JSON.stringify({ q, block, universal: universalClaims(q), universalOpen: universalClaimsOpen(q), detOpen, openRev: openAuditRev, objectiveRev: objectiveAuditRev, v: 5 }))}.json`);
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
          const item = openSnapshot(q, byQ);
          const universal = universalClaimsOpen(q);
          const payload = { ...block, item, related_base: item.related_base, universal_claims: universal, deterministic_flags: detOpen };
          if (detOpen.length) {
            out.valid = false; out.defects = detOpen; out.deterministic_defects = detOpen; out.reason = detOpen.map((d) => d.description).join("; ").slice(0, 1500); out.suggested_fix = "Fix the deterministic open-item defect(s) before any LLM pass; see defects."; out.confidence = "high";
          } else {
            const oa = await callJson("open-question-audit", payload, cfg, 3000);
            const oaDefects = list(oa.material_defects).map((d) => ({ ...(d && typeof d === "object" ? d : { description: String(d) }), severity: d?.severity || "material" }));
            const oaObj = { valid: oa.valid === true, material_defects: oaDefects, minor_notes: list(oa.minor_notes), reason: str(oa.reason), suggested_fix: str(oa.suggested_fix), confidence: str(oa.confidence || "medium") };
            const oaInvalid = oaObj.valid === false || oaDefects.some((d) => lower(d.severity) === "material");
            let critic = null;
            if (!oaInvalid) {
              const cr = await callJson("open-question-critic", { ...payload, first_pass_audit: oaObj }, cfg, 2600);
              const crDefects = list(cr.defects).map((d) => ({ ...(d && typeof d === "object" ? d : { description: String(d) }), severity: d?.severity || (cr.material_defect_found ? "material" : "minor") }));
              critic = { material_defect_found: cr.material_defect_found === true, defects: crDefects, confidence: str(cr.confidence || "medium"), reason: str(cr.reason), suggested_fix: str(cr.suggested_fix) };
            }
            const invalid = oaInvalid || Boolean(critic?.material_defect_found);
            out.valid = !invalid; out.question_audit = oaObj; out.question_critic = critic;
            out.defects = [...oaDefects, ...((critic?.defects) || [])].filter((d) => lower(d?.severity) === "material" || invalid);
            out.minor_notes = oaObj.minor_notes; out.reason = [oaObj.reason, critic?.reason].filter(Boolean).join(" | ").slice(0, 1800); out.suggested_fix = critic?.suggested_fix || oaObj.suggested_fix || "";
            out.confidence = (oaObj.confidence === "low" || critic?.confidence === "low") ? "low" : (oaObj.confidence === "medium" || critic?.confidence === "medium") ? "medium" : "high";
          }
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
  const summary = { evalId: EVAL_ID, schemaVersion: "question-quality-audit-v2", generatedAt: new Date().toISOString(), targetPrefixes: PREFIXES, total: results.length, valid: results.length - bad.length, invalid: bad.length, byKind, invalidIds: bad.map((x) => x.questionId), kindsCovered: [...new Set(results.map((x) => x.kind))] };
  writeJsonlAtomic(path.join(evalDir, `question-quality-audit${OUT_SUFFIX}.jsonl`), results);
  writeJson(path.join(evalDir, `question-quality-audit-summary${OUT_SUFFIX}.json`), summary);
  const L = [`# Chapter 15–16 question-quality audit`, ``, `Eval: \`${EVAL_ID}\` · generated: ${summary.generatedAt}`, ``, `| kind | total | valid | defect |`, `|---|---:|---:|---:|`, ...Object.entries(byKind).map(([k, v]) => `| ${k} | ${v.total} | ${v.valid} | ${v.defect} |`), ``, `Invalid: **${bad.length}**.`, ``];
  for (const x of bad) { L.push(`## ${x.questionId} — ${x.kind} / ${x.variant}`, ``, `**Confidence:** ${x.confidence}`, ``, `**Question:** ${x.question}`, ``, `**Defects:**`, ...((x.defects || []).map((d) => `- ${d.type || "defect"}: ${d.description || JSON.stringify(d)}`)), ``, `**Reason:** ${x.reason}`, ``, `**Suggested fix:** ${x.suggested_fix || ""}`, ``, `---`, ``); }
  fs.writeFileSync(path.join(docsDir, `chapter15-16-question-quality-audit${OUT_SUFFIX}.md`), L.join("\n") + "\n");
  console.log(JSON.stringify(summary, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

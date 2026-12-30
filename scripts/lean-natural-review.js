#!/usr/bin/env node
"use strict";
/**
 * Natural-language Lean reviews for Local Stage Preview.
 *
 *   --mode=equations     kernel-verified equations -> Chinese natural-language cards (equation-nl.json)
 *   --mode=questions     gate records + equation cards -> per-question natural-language reviews (lean-natural-language.jsonl)
 *   --mode=small-chains  audit every block's small logic chain against Lean records (small-chain-verification.jsonl)
 *   --mode=all           all three, in this order
 *
 * Inputs live under <output-root>/<book>/earth corpus graphy/lean-gate/<gate-id>/.
 * Nothing is written into the textbook-lean project; no Lean source code is
 * included in the generated natural-language artifacts.
 */
const fs = require("fs");
const path = require("path");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { getRawModel } = require("../src/workflow/services/config-store");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");
const L = require("../src/workflow/services/lean-knowledge");
const N = require("../src/workflow/services/lean-natural");

const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const str = (v) => String(v == null ? "" : v).trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const readJson = (p, f = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return f; } };
const readJsonl = (p) => { try { return fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); } catch { return []; } };
const writeJson = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 1) + "\n"); };
const writeJsonl = (p, rows) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, rows.map((x) => JSON.stringify(x)).join("\n") + "\n"); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pool(items, limit, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }

const ROOT = path.resolve(arg("output-root", "/Users/xsc/d/try/book-lean-pilot"));
const BOOK = arg("book", "Introduction to Geophysical Fluid Dynamics");
const RUN = "section-chunks-review-v1";
const GATE_ID = arg("gate-id", "ch15-lean-gate-v1");
const MODE = arg("mode", "all");
const MODEL = arg("model", "deepseek-v4.1-flash");
const CONCURRENCY = Math.max(1, Math.min(4, Number(arg("concurrency", "2")) || 2));
const FORCE = arg("force", "") === "1";
const SNAPSHOT = arg("lean-snapshot", L.DEFAULT_SNAPSHOT);
const PREFIXES = str(arg("target-prefixes", "15.")).split(",").map((x) => x.trim()).filter(Boolean);

const bookRoot = path.join(ROOT, BOOK);
const shop = path.join(bookRoot, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const gateDir = path.join(bookRoot, "earth corpus graphy", "lean-gate", GATE_ID);
const cacheDir = path.join(gateDir, "nl-cache");

function compactEq(e) {
  return {
    equation: e.equationNumber || e.label, raw_latex: e.rawLatex, normalized: e.normalized || undefined,
    assumptions: (e.assumptions || []).map((a) => ({ statement: a.statement, kind: a.kind, explicitInSource: a.explicitInSource, necessary: a.necessary, formalizationSideCondition: a.formalizationSideCondition, explanation: a.explanation })),
    limitations: e.limitations || [], semantic_status: e.semanticStatus,
    derivation: e.derivation || undefined, source_equation_numbers: e.declaration?.sourceEquationNumbers || [],
  };
}

async function callJson(promptId, payload, maxTokens = 7000) {
  const prompt = getPrompt(promptId);
  if (!prompt || !prompt.currentText) throw new Error(`prompt not found: ${promptId}`);
  const cfg = getRawModel(MODEL);
  if (!cfg) throw new Error(`model not found: ${MODEL}`);
  const promptText = prompt.currentText.split("{{payload}}").join(JSON.stringify(payload, null, 1));
  let lastErr = "";
  for (let a = 1; a <= 4; a++) {
    try {
      const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens, reasoningId: "effort:none" }, promptText, { timeoutMs: 300000, retries: 1 });
      const parsed = extractJsonFromLLMOutput(raw);
      if (parsed && typeof parsed === "object") return parsed;
      lastErr = "unparseable JSON";
    } catch (e) {
      lastErr = String(e.message || e);
      if (!/429|rate|timeout/i.test(lastErr)) break;
      await sleep(4000 * a);
    }
  }
  throw new Error(lastErr);
}

// textbook-lean's extracted raw_latex for the two-line (15.76) is truncated to its
// first line; the Lean declaration itself is the full two-sided expression. Keep the
// natural-language card complete so reviewers see both sides.
const EQUATION_NL_OVERRIDES = {
  "15.76": {
    equation: "15.76",
    statement_nl: "展开后的双侧限制更新式：c̃ᵢⁿ⁺¹ = c̃ᵢⁿ − C[c̃ᵢⁿ + Φᵢ₊₁/₂·(1−C)/2·(c̃ᵢ₊₁ⁿ − c̃ᵢⁿ)] + C[c̃ᵢ₋₁ⁿ + Φᵢ₋₁/₂·(1−C)/2·(c̃ᵢⁿ − c̃ᵢ₋₁ⁿ)]，其中 C 为库朗数、Φ 为限制因子。",
    preconditions_nl: ["C 为给定的库朗数（通常 0<C<1）", "Φᵢ₊₁/₂、Φᵢ₋₁/₂ 为给定限制因子（源文取正）", "c̃ᵢⁿ、c̃ᵢ₊₁ⁿ、c̃ᵢ₋₁ⁿ 为旧时间层的相邻单元值"],
    scope_nl: "Lean 记录了完整的双侧展开表达式，但未证明它与 (15.74)/(15.75) 的等价性，也未证明 TVD 或相容性。",
  },
};

async function buildEquationNl(snapshot) {
  const outFile = path.join(gateDir, "equation-nl.json");
  const prev = readJson(outFile, null);
  const sections = [...new Set(snapshot.equations.filter((e) => e.leanVerified && PREFIXES.some((p) => String(e.sectionKey || "").startsWith(p))).map((e) => e.sectionKey))].sort();
  const equations = {};
  for (const sec of sections) {
    const cacheFile = path.join(cacheDir, `eq-${sec}.json`);
    let rec = !FORCE ? readJson(cacheFile, null) : null;
    if (!rec || !rec.equations) {
      const secEqs = snapshot.equations.filter((e) => e.leanVerified && e.sectionKey === sec);
      console.log(`[equation-nl] ${sec}: ${secEqs.length} verified equations`);
      const parsed = await callJson("lean-equation-nl", { section_key: sec, equations: secEqs.map(compactEq) }, 8000);
      const eqs = arr(parsed.equations).map((x) => ({ equation: str(x.equation), statement_nl: str(x.statement_nl), preconditions_nl: arr(x.preconditions_nl).map(str), scope_nl: str(x.scope_nl) })).filter((x) => x.equation && x.statement_nl);
      rec = { sectionKey: sec, equations: eqs, at: new Date().toISOString(), missing: secEqs.map((e) => e.equationNumber).filter((n) => !eqs.some((x) => x.equation === n)) };
      writeJson(cacheFile, rec);
      if (rec.missing.length) console.warn(`[equation-nl] ${sec}: missing NL for ${rec.missing.join(", ")}`);
    }
    for (const x of rec.equations) equations[x.equation] = { ...(EQUATION_NL_OVERRIDES[x.equation] || {}), ...x, ...(EQUATION_NL_OVERRIDES[x.equation] || {}) };
  }
  const out = { schemaVersion: "lean-equation-nl-v1", generatedAt: new Date().toISOString(), sourceGate: GATE_ID, snapshotHash: snapshot.contentHash, equations };
  writeJson(outFile, out);
  console.log(`equation-nl: ${Object.keys(equations).length} equations -> ${outFile}`);
  return equations;
}

function buildQuestionNl(gateRecords, items, equationNl) {
  const byId = new Map(items.map((q) => [q.questionId, q]));
  const out = [];
  for (const g of gateRecords) {
    const item = byId.get(g.questionId);
    if (!item) { console.warn(`[question-nl] missing item ${g.questionId}`); continue; }
    const rec = N.composeQuestionNaturalLanguage({ gate: g, item, equationNl });
    rec.questionId = g.questionId; rec.sectionKey = g.sectionKey || item.sectionKey || ""; rec.kind = g.kind || item.kind || "";
    rec.blockIndex = item.blockIndex;
    out.push(rec);
  }
  writeJsonl(path.join(gateDir, "lean-natural-language.jsonl"), out);
  const summary = { schemaVersion: "lean-natural-language-v1", generatedAt: new Date().toISOString(), sourceGate: GATE_ID, total: out.length, byStatus: out.reduce((m, x) => { m[x.status] = (m[x.status] || 0) + 1; return m; }, {}) };
  writeJson(path.join(gateDir, "lean-natural-language-summary.json"), summary);
  console.log(`question-nl: ${out.length} items, ${JSON.stringify(summary.byStatus)}`);
  return out;
}

async function buildSmallChains(snapshot) {
  const blockRows = readJsonl(path.join(step4, "block-logic.jsonl")).filter((r) => r && PREFIXES.some((p) => String(r.sectionKey || "").startsWith(p)));
  const innerDir = path.join(shop, "previews", "inner-segments", RUN);
  const blockText = new Map();
  for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
    const j = readJson(path.join(innerDir, f), null);
    for (const seg of j?.segments || []) blockText.set(`${String(j.chunkId).split("::").pop()}#${seg.index}`, seg.text || "");
  }
  let done = 0, errors = 0;
  const results = await pool(blockRows, CONCURRENCY, async (row) => {
    const small = row.smallChain && typeof row.smallChain === "object" ? row.smallChain : {};
    const hash = N.smallChainHash(small);
    const blockKey = `${String(row.chunkId).split("::").pop()}#${row.blockIndex}`;
    const cacheFile = path.join(cacheDir, `small-${hash}.json`);
    let hit = !FORCE ? readJson(cacheFile, null) : null;
    if (hit && hit.chainHash === hash) { done++; return hit; }
    const verified = L.verifiedForSection(snapshot, row.sectionKey).map(compactEq);
    const unverified = L.unverifiedForSection(snapshot, row.sectionKey).map((e) => ({ equation: e.equationNumber || e.label, raw_latex: e.rawLatex, formalization_status: e.formalizationStatus }));
    const payload = {
      block: { blockKey, sectionKey: row.sectionKey, sectionTitle: row.sectionTitle || "", blockIndex: row.blockIndex, heading: row.heading || "", source_text: blockText.get(blockKey) || "" },
      small_chain: { chainTitle: small.chainTitle || "", problem: small.problem || "", steps: arr(small.steps), result: small.result || "", conditions: arr(small.conditions) },
      lean_verified_equations: verified,
      lean_unverified_equations: unverified,
      block_scope_rule: "Only verified equations whose formula/relation is actually part of this block's small chain or source text are authoritative for this chain. Do not import a later-block result as an established fact unless this chain/source states it; Lean proving it elsewhere does not make it part of this chain. If a step needs such a result and the chain itself does not state it, record a scope/precondition gap.",
    };
    let parsed = null, lastErr = "";
    for (let a = 1; a <= 3 && !parsed; a++) {
      try {
        parsed = await callJson("lean-small-chain-audit", payload, 4200);
      } catch (e) { lastErr = String(e.message || e); if (!/429|rate|timeout/i.test(lastErr)) break; await sleep(4000 * a); }
    }
    if (!parsed) {
      errors++; done++;
      return { blockKey, chunkId: row.chunkId, blockIndex: row.blockIndex, sectionKey: row.sectionKey, sectionTitle: row.sectionTitle || "", heading: row.heading || "", chainHash: hash, status: "error", error: lastErr.slice(0, 300), natural_language: "Lean 小链审核调用失败，请重跑。", step_reviews: [], used_verified_equations: [], used_unverified_equations: [], missing_preconditions: [], defects: [], at: new Date().toISOString() };
    }
    const allowed = ["verified", "partial", "needs_formalization", "fail"];
    const status = allowed.includes(str(parsed.status)) ? str(parsed.status) : "partial";
    const out = {
      blockKey, chunkId: row.chunkId, blockIndex: row.blockIndex, sectionKey: row.sectionKey, sectionTitle: row.sectionTitle || "", heading: row.heading || "", chainHash: hash,
      status, headline: str(parsed.headline || ""), natural_language: str(parsed.natural_language || ""),
      step_reviews: arr(parsed.step_reviews).map((x) => ({ step_index: Number(x.step_index), math_claim: str(x.math_claim || ""), verified_equations: arr(x.verified_equations).map(str), unverified_equations: arr(x.unverified_equations).map(str), natural_language: str(x.natural_language || ""), status: str(x.status || "partial") })),
      used_verified_equations: arr(parsed.used_verified_equations).map(str), used_unverified_equations: arr(parsed.used_unverified_equations).map((x) => typeof x === "string" ? x : str(x.equation || x.formula || x)),
      missing_preconditions: arr(parsed.missing_preconditions).map(str),
      defects: arr(parsed.defects).map((d) => ({ severity: str(d.severity || "material"), type: str(d.type || "other"), description: str(d.description || ""), fix: str(d.fix || "") })),
      confidence: str(parsed.confidence || "medium"), at: new Date().toISOString(),
    };
    writeJson(cacheFile, out);
    done++; if (done % 5 === 0 || done === blockRows.length) console.log(`[small-chain] ${done}/${blockRows.length} (errors ${errors})`);
    return out;
  });
  writeJsonl(path.join(gateDir, "small-chain-verification.jsonl"), results);
  const summary = { schemaVersion: "lean-small-chain-verification-v1", generatedAt: new Date().toISOString(), sourceGate: GATE_ID, total: results.length, errors, byStatus: results.reduce((m, x) => { m[x.status] = (m[x.status] || 0) + 1; return m; }, {}), bySection: results.reduce((m, x) => { m[x.sectionKey] = m[x.sectionKey] || {}; m[x.sectionKey][x.status] = (m[x.sectionKey][x.status] || 0) + 1; return m; }, {}) };
  writeJson(path.join(gateDir, "small-chain-verification-summary.json"), summary);
  console.log(`small-chain: ${results.length} blocks, ${JSON.stringify(summary.byStatus)}, errors ${errors}`);
  return results;
}

(async () => {
  const snapshot = L.loadLeanSnapshot(SNAPSHOT);
  fs.mkdirSync(cacheDir, { recursive: true });
  let equationNl = readJson(path.join(gateDir, "equation-nl.json"), null)?.equations || null;
  if (MODE === "all" || MODE === "equations") equationNl = await buildEquationNl(snapshot);
  if (MODE === "all" || MODE === "questions") {
    if (!equationNl) { equationNl = readJson(path.join(gateDir, "equation-nl.json"), null)?.equations || {}; }
    const gateRecords = readJsonl(path.join(gateDir, "lean-verification.jsonl"));
    let items = readJsonl(path.join(gateDir, "pilot-items.jsonl"));
    if (!items.length) items = readJsonl(path.join(step4, "section-questions.jsonl")).filter((q) => PREFIXES.some((p) => String(q.sectionKey || "").startsWith(p)));
    buildQuestionNl(gateRecords, items, equationNl);
  }
  if (MODE === "all" || MODE === "small-chains") await buildSmallChains(snapshot);
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

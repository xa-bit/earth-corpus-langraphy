#!/usr/bin/env node
"use strict";
// LLM-based notation legend repair for Ch2-6 block-QA items.
// Replaces generic dictionary definitions that can contradict the item usage
// (e.g. U = "horizontal velocity scale" in a rotating-frame item where U is
// the absolute-velocity x-component). Validates symbol coverage deterministically
// and feeds missing-symbol feedback back to the model.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJsonFromLLMOutput } = require("../src/core/classification/server/llm-util");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");

const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const has = (n) => process.argv.includes(`--${n}`);
const ROOT = arg("output-root", "/Users/xsc/d/try/book");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = arg("run-id", "section-chunks-review-v2");
const MODEL = arg("model", "deepseek-v4.1-flash");
const CONCURRENCY = Math.max(1, Math.min(12, Number(arg("concurrency", "8")) || 8));
const DRY = has("dry-run");
const FORCE = has("force");
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const QF = path.join(step4, "section-questions.jsonl");
const cacheDir = path.join(step4, "notation-repair-cache");
const now = new Date().toISOString();

const GREEK = new Set("alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega".split(" "));
const IGNORE_MACROS = new Set("frac sqrt partial nabla left right big Big bigg Bigg mathbf mathcal mathrm mathit mathsf text operatorname tilde bar widehat hat vec dot ddot prime quad qquad cdot times approx sim le ge neq ll gg to rightarrow leftarrow equiv propto sum int infty cdots ldots dots exp log ln sin cos tan lim max min det dfrac tfrac Delta mathring".split(" "));
const CANON = { varepsilon: "epsilon", varphi: "phi", vartheta: "theta", varrho: "rho", varpi: "pi" };
const LOWER_IGNORE = new Set(["d", "e", "i", "j", "n", "m", "l", "s", "k"]); // source may use k; keep only for missing-warning severity

function normalizeMacro(m) { return CANON[m] || m; }
function pubParts(q) { return [q.statement || q.question || "", ...(q.options || []).map((o) => o.text || ""), ...(q.assumptions || []).map(String)]; }
function pubText(q) { return pubParts(q).join("\n"); }
function extractMath(text) {
  return [...text.matchAll(/\$\$(.+?)\$\$|\$(.+?)\$/gs)].map((m) => m[1] || m[2] || "");
}
function importantTokens(q) {
  let text = pubText(q);
  text = text.replace(/\\text\{[^{}]*\}/g, " ").replace(/\\mathrm\{[^{}]*\}/g, " ").replace(/\\operatorname\{[^{}]*\}/g, " ");
  text = text.replace(/\\mathcal\{O\}\s*(?:\([^)]*\))?/g, " ").replace(/\\mathcal\{?O\}?/g, " ");
  const toks = new Set();
  for (const math of extractMath(text)) {
    const cleaned = math.replace(/\[[^\]]*\]/g, " "); // dimension brackets / intervals
    for (const m of cleaned.matchAll(/\\([A-Za-z]+)/g)) {
      const c = m[1];
      if (IGNORE_MACROS.has(c) || !GREEK.has(c)) continue;
      if (c === "pi") continue; // standard constant
      toks.add("\\" + normalizeMacro(c));
    }
    const nomac = cleaned.replace(/\\[A-Za-z]+/g, " ").replace(/\bO\s*\(/g, " ");
    for (const m of nomac.matchAll(/(?<![A-Za-z])([A-Za-z])(?![A-Za-z])/g)) {
      const c = m[1];
      // Uppercase: physical quantities, constants, matrices, bases. Lowercase: variables too.
      if (LOWER_IGNORE.has(c)) continue;
      toks.add(c);
    }
    for (const ch of "αβγδεζηθικλμνξπρστυφχψωΓΔΘΛΞΠΣΥΦΨΩ") if (cleaned.includes(ch) && ch !== "π") toks.add(ch);
  }
  return [...toks];
}
function notationTokenSet(symbols) {
  const set = new Set();
  for (const item of symbols || []) {
    const sym = String(item.symbol || "");
    for (const m of sym.matchAll(/\\([A-Za-z]+)/g)) {
      const c = m[1];
      if (GREEK.has(c)) set.add("\\" + normalizeMacro(c));
    }
    const nomac = sym.replace(/\\[A-Za-z]+/g, " ");
    for (const m of nomac.matchAll(/[A-Za-z]/g)) set.add(m[0]);
    for (const ch of "αβγδεζηθικλμνξπρστυφχψωΓΔΘΛΞΠΣΥΦΨΩ") if (sym.includes(ch)) set.add(ch);
  }
  return set;
}
function normaliseSymbols(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    let sym = String(item.symbol || "").trim();
    let def = String(item.definition || item.reason || "").replace(/\s+/g, " ").trim();
    if (!sym || !def) continue;
    if (!sym.startsWith("$")) sym = "$" + sym.replace(/^\$+|\$+$/g, "") + "$";
    const key = sym.replace(/\s+/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    if (def.length > 260) def = def.slice(0, 257) + "…";
    out.push({ symbol: sym, definition: def });
  }
  return out;
}
function renderNotation(symbols, assumptions) {
  const lines = ["**Notation（符号说明）**"];
  for (const s of symbols) lines.push(`- ${s.symbol} — ${s.definition}`);
  if (!symbols.length) lines.push("- No mathematical symbols are used in this item.");
  const asm = [...new Set((assumptions || []).map((x) => String(x || "").trim()).filter(Boolean))];
  if (asm.length) {
    lines.push("", "**Assumptions（假设与约定）**");
    for (const a of asm) lines.push(`- ${a}`);
  }
  return { notation: lines.join("\n"), notationSymbols: symbols, notationAssumptions: asm };
}

async function pool(items, limit, fn) {
  const out = new Array(items.length); let next = 0;
  const worker = async () => { while (true) { const i = next++; if (i >= items.length) return; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

(async () => {
  const qs = readJsonl(QF);
  let targets = qs.filter((q) => q.generationType === "chapter14-15-block-qa-round" && /^[2-6]\./.test(String(q.sectionKey || "")) && q.excludedFromActiveEval !== true);
  const onlyKinds = arg("kinds", "").split(",").map((x) => x.trim()).filter(Boolean);
  if (onlyKinds.length) targets = targets.filter((q) => onlyKinds.includes(q.kind));
  const onlyQids = arg("question-ids", "").split(",").map((x) => x.trim()).filter(Boolean);
  if (onlyQids.length) targets = targets.filter((q) => onlyQids.some((s) => q.questionId === s || q.questionId.endsWith("::" + s)));
  if (has("retry-failed")) {
    const prev = readJson(path.join(step4, "notation-repair-summary.json"), null);
    const failed = new Set((prev && prev.failedItems || []).map((x) => x.questionId));
    targets = targets.filter((q) => failed.has(q.questionId));
    console.log(`retry-failed: ${targets.length} items`);
  }
  console.log(`notation repair: ${targets.length} items, model=${MODEL}, concurrency=${CONCURRENCY}`);
  const promptInfo = getPrompt("notation-repair");
  if (!promptInfo) throw new Error("missing prompt notation-repair");
  const promptText = promptInfo.currentText;
  const promptRev = crypto.createHash("sha256").update(promptText).digest("hex").slice(0, 12);
  const cfg = getRawModel(MODEL);
  if (!cfg) throw new Error(`model not configured: ${MODEL}`);
  fs.mkdirSync(cacheDir, { recursive: true });

  const before = targets.map((q) => ({
    questionId: q.questionId, kind: q.kind, sectionKey: q.sectionKey,
    oldSymbols: q.notationSymbols || [], oldNotation: q.notation || "",
  }));
  const beforeMissing = before.map((b) => {
    const q = targets.find((x) => x.questionId === b.questionId);
    const have = notationTokenSet(b.oldSymbols);
    return { questionId: b.questionId, missing: importantTokens(q).filter((t) => !have.has(t)), oldSymbols: b.oldSymbols };
  });
  const beforeProblemCount = beforeMissing.filter((x) => x.missing.length).length;

  const started = Date.now();
  const results = await pool(targets, CONCURRENCY, async (q, idx) => {
    const payload = {
      kind: q.kind === "trueFalse" ? "trueFalse" : q.kind === "singleChoice" ? "singleChoice" : q.kind === "multiChoice" ? "multiChoice" : q.kind,
      question: q.kind === "trueFalse" ? (q.statement || q.question || "") : (q.question || ""),
      options: (q.options || []).map((o) => ({ label: o.label, text: o.text })),
      assumptions: q.assumptions || [],
    };
    const hash = crypto.createHash("sha1").update(JSON.stringify([RUN, q.questionId, promptRev, payload])).digest("hex");
    const cacheFile = path.join(cacheDir, `${hash}.json`);
    if (!FORCE && fs.existsSync(cacheFile)) {
      const hit = readJson(cacheFile, null);
      if (hit && hit.promptRevision === promptRev) return { q, ...hit.result, symbols: hit.result.symbols || hit.result.notationSymbols || null, cacheHit: true };
    }
    let last = null, lastErr = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      const p = { ...payload };
      if (last && last.missing.length) p.review_feedback = { missing_symbols: last.missing, instruction: "Add the missing symbols with definitions that match the item. Do not remove existing correct symbols." };
      try {
        const raw = await chatCompletion({ ...cfg, temperature: 0, maxTokens: 2200, reasoningId: "effort:none" }, promptText.replace("{{payload}}", () => JSON.stringify(p, null, 1)), { timeoutMs: 180000, retries: 0 });
        const parsed = extractJsonFromLLMOutput(raw);
        const symbols = normaliseSymbols(parsed && parsed.symbols);
        if (symbols === null) throw new Error("symbols missing/unparseable");
        const have = notationTokenSet(symbols);
        const missing = importantTokens(q).filter((t) => !have.has(t));
        last = { symbols, missing };
        if (!missing.length) break;
        lastErr = `missing symbols: ${missing.join(", ")}`;
      } catch (e) { lastErr = String(e.message || e); }
    }
    if (!last) return { q, error: lastErr, symbols: q.notationSymbols || null, missing: null };
    const rendered = renderNotation(last.symbols, q.assumptions);
    const result = { ...rendered, symbols: last.symbols, missing: last.missing, source: "llm-notation-audit-2027-01-02" };
    try { writeJson(cacheFile, { promptRevision: promptRev, questionId: q.questionId, at: now, result }); } catch { /* optional */ }
    if ((idx + 1) % 25 === 0) console.log(`  ${idx + 1}/${targets.length} (${Math.round((Date.now() - started) / 1000)}s)`);
    return { q, ...result };
  });

  const failed = results.filter((r) => r.error);
  const applied = results.filter((r) => !r.error);
  const withWarnings = applied.filter((r) => Array.isArray(r.missing) && r.missing.length);
  // Build before->after examples for report
  const examples = [];
  for (const r of applied) {
    const b = before.find((x) => x.questionId === r.q.questionId);
    if (!b) continue;
    const oldDefs = new Map((b.oldSymbols || []).map((s) => [String(s.symbol), String(s.definition)]));
    const newDefs = new Map((r.symbols || []).map((s) => [String(s.symbol), String(s.definition)]));
    const added = [...newDefs.keys()].filter((k) => !oldDefs.has(k));
    const changed = [...newDefs.keys()].filter((k) => oldDefs.has(k) && oldDefs.get(k) !== newDefs.get(k));
    if (added.length || changed.length) {
      examples.push({ questionId: r.q.questionId, sectionKey: r.q.sectionKey, added, changed: changed.map((k) => ({ symbol: k, old: oldDefs.get(k), new: newDefs.get(k) })) });
    }
  }
  const summary = {
    runId: RUN, model: MODEL, promptRevision: promptRev, at: now,
    targets: targets.length, applied: applied.length, failed: failed.length, withMissingWarnings: withWarnings.length,
    beforeItemsWithMissingImportantSymbols: beforeProblemCount,
    beforeMissingDetail: beforeMissing.filter((x) => x.missing.length).slice(0, 80),
    examples: examples.slice(0, 80),
    warningItems: withWarnings.map((r) => ({ questionId: r.q.questionId, missing: r.missing })),
    failedItems: failed.map((r) => ({ questionId: r.q.questionId, error: r.error })),
  };
  writeJson(path.join(step4, "notation-repair-summary.json"), summary);
  if (DRY) { console.log(JSON.stringify({ ...summary, examples: examples.length }, null, 2)); return; }

  // apply to full question list
  const byId = new Map(applied.map((r) => [r.q.questionId, r]));
  for (const q of qs) {
    const r = byId.get(q.questionId);
    if (!r) continue;
    q.notationSymbols = r.symbols;
    q.notationAssumptions = r.notationAssumptions;
    q.notation = r.notation;
    q.notationSource = "llm-notation-audit-2027-01-02";
    q.notationUpdatedAt = now;
    if (q.assessmentMeta && typeof q.assessmentMeta === "object") q.assessmentMeta.notation = r.notation;
  }
  writeJsonlAtomic(QF, qs);
  // sync section-questions mirrors
  const mirrorDir = path.join(step4, "section-questions");
  let mirrors = 0;
  for (const f of fs.readdirSync(mirrorDir)) {
    if (!f.endsWith(".json")) continue;
    const p = path.join(mirrorDir, f); const j = readJson(p, null); if (!j || !Array.isArray(j.items)) continue;
    let changed = false;
    for (let i = 0; i < j.items.length; i++) { const q = qs.find((x) => x.questionId === j.items[i].questionId); if (q && byId.has(q.questionId)) { j.items[i] = q; changed = true; } }
    if (changed) { writeJson(p, j); mirrors++; }
  }
  // sync active evaluation rows' notation fields (so archived rows are coherent too)
  const evalId = arg("eval-id", "section-ch2-6-benchmark-eval-v2");
  const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", evalId);
  const rf = path.join(evalDir, "results.jsonl");
  let synced = 0;
  if (fs.existsSync(rf)) {
    const rows = readJsonl(rf);
    for (const row of rows) {
      const q = qs.find((x) => x.questionId === row.questionId);
      if (!q || !byId.has(q.questionId)) continue;
      row.notation = q.notation;
      row.notationSymbols = q.notationSymbols;
      row.notationAssumptions = q.notationAssumptions;
      synced++;
    }
    writeJsonlAtomic(rf, rows);
  }
  summary.appliedTo = { questions: applied.length, mirrors, evalRowsSynced: synced, evalId };
  writeJson(path.join(step4, "notation-repair-summary.json"), summary);
  console.log(JSON.stringify({ ok: true, targets: targets.length, applied: applied.length, failed: failed.length, warnings: withWarnings.length, beforeProblemCount, examples: examples.length, mirrors, synced, seconds: Math.round((Date.now() - started) / 1000), warningItems: summary.warningItems.slice(0, 30), failedItems: failed.map((f) => ({ q: f.q.questionId, e: f.error })) }, null, 2));
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

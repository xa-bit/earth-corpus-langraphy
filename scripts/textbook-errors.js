#!/usr/bin/env node
"use strict";
/**
 * Textbook-error registry CLI.
 *
 *   # Detect suspected source errors from a DS post-analysis (question-fault
 *   # rows whose arbitration corrected key differs from the evaluated key):
 *   node scripts/textbook-errors.js --detect --output-root=/path/to/root \
 *     --book="Introduction to Geophysical Fluid Dynamics" \
 *     --eval-id=section-ch13-16-block-qa-final-v5
 *
 *   # Record/repair one error deterministically (quote spans must exist in the
 *   # chunk text and the affected items):
 *   node scripts/textbook-errors.js --repair \
 *     --output-root=... --book="..." --run-id=section-chunks-review-v1 \
 *     --chunk-id=...::c113 --section-key=16.5 --block-index=6 \
 *     --wrong='with the lower bound approached by the longest wave $(k_x^2 + k_y^2 \to \infty)$' \
 *     --correct='with the lower bound approached by the longest wave $(k_x^2 + k_y^2 \to 0)$' \
 *     --explanation='...' --evidence='...' --affected='...::c113::qb6::base1::tf'
 *
 *   # Regenerate the review report:
 *   node scripts/textbook-errors.js --report
 *
 * Objective correctness of generated items takes priority over matching the
 * textbook: the repair patches the AFFECTED ITEMS (statement/question, focus,
 * rationale) away from the wrong source text; the source text itself is never
 * mutated — the registry entry is the standing marker used by (a) generation
 * prompts (known_source_errors) and (b) the Textbook Errors web page.
 */
const fs = require("fs");
const path = require("path");
const arg = (n, d = "") => { const h = process.argv.find((x) => x.startsWith(`--${n}=`)); return h ? h.slice(n.length + 3) : d; };
const readJsonl = (p) => fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const safe = (s) => String(s).replace(/[^a-zA-Z0-9._-]+/g, "_");

const te = require("../src/workflow/services/textbook-errors");
const OUT = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
const BOOK = arg("book", "Introduction to Geophysical Fluid Dynamics");
const RUN = arg("run-id", "section-chunks-review-v1");
const bookDir = path.join(OUT, BOOK);
const reviewRoot = path.join(bookDir, "earth corpus graphy-section-review");
const docsDir = path.join(__dirname, "..", "docs");

function chunkRows() {
  const p = path.join(reviewRoot, "step 03-titles", RUN, "chunks.jsonl");
  return readJsonl(p);
}

function findChunkText(chunkIdSuffix) {
  const rows = chunkRows();
  const c = rows.find((x) => String(x.chunkId).endsWith(chunkIdSuffix)) || rows.find((x) => x.chunkId === chunkIdSuffix);
  return c ? { chunk: c, text: c.text || "" } : null;
}

async function detect() {
  const evalId = arg("eval-id", "section-ch13-16-block-qa-final-v5");
  const evalDir = path.join(bookDir, "earth corpus graphy", "evaluations", evalId);
  const rows = readJsonl(path.join(evalDir, "ds-post-analysis.jsonl"));
  const questions = readJsonl(path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions.jsonl"));
  const chunks = chunkRows();
  let created = 0, updated = 0;
  for (const r of rows) {
    if (r.fault !== "question") continue;
    const corr = r.corrected_key ?? (r.arbitration && r.arbitration.corrected_key);
    if (corr == null) continue;
    const chunkId = String(r.chunkId || "");
    const chunk = chunks.find((x) => x.chunkId === chunkId);
    const text = chunk ? (chunk.content || chunk.sourceText || chunk.text || "") : "";
    // locate the item's distinctive text inside the chunk to anchor the wrong span
    const stmt = String(r.question || "");
    const probe = stmt.split(/[.;]/).map((s) => s.trim()).filter((s) => s.length > 40)
      .sort((a, b) => b.length - a.length)[0] || stmt.slice(0, 160);
    const span = te.locateSpan(text, probe);
    const entry = te.upsertError(bookDir, {
      chunkId, sectionKey: r.sectionKey, blockIndex: r.blockIndex ?? null,
      status: "open", detectedBy: `ds-post-analysis arbitration (${evalId})`,
      errorType: "source_physics_error",
      wrongQuote: span ? text.slice(span[0], span[1]) : probe,
      correctedQuote: "",
      explanation: r.why || (r.arbitration && r.arbitration.reason) || "",
      evidence: (r.arbitration && r.arbitration.reason) || "",
      affectedItemIds: [r.questionId],
      itemSnapshot: { kind: r.kind, statement: stmt, evaluatedKey: r.evaluatedKey, correctedKey: corr },
      suggestedKey: corr,
    });
    created++; void updated;
    console.log(`detected ${entry.errorId} ${chunkId} ${r.sectionKey} -> status ${entry.status}`);
  }
  console.log(`detect done: ${created} processed (registry: ${te.loadTextbookErrors(bookDir).length} entries)`);
}

async function repair() {
  const chunkId = arg("chunk-id");
  const wrong = arg("wrong");
  const correct = arg("correct");
  if (!chunkId || !wrong || !correct) throw new Error("--chunk-id, --wrong, --correct are required");
  const affected = arg("affected", "").split(",").map((s) => s.trim()).filter(Boolean);
  // item-side quote may differ from the source span (wording, latex spacing);
  // fall back to the source quote when no item-specific pair is given
  const itemWrong = arg("item-wrong", "") || wrong;
  const itemCorrect = arg("item-correct", "") || correct;
  const qFile = path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions.jsonl");
  const questions = readJsonl(qFile);
  const chunk = findChunkText(chunkId.split("::").pop());
  const text = chunk ? (chunk.chunk.content || chunk.chunk.sourceText || chunk.chunk.text || "") : "";
  const span = te.locateSpan(text, wrong);
  if (!span) throw new Error(`wrong quote not found in chunk ${chunkId} text`);
  const entry = te.upsertError(bookDir, {
    chunkId: chunk.chunkId, sectionKey: arg("section-key", chunk.chunk.sectionKey || ""), blockIndex: Number(arg("block-index", "0")) || null,
    status: "repair_applied", detectedBy: arg("detected-by", "manual review"),
    errorType: arg("type", "source_physics_error"),
    wrongQuote: wrong, correctedQuote: correct,
    explanation: arg("explanation", ""), evidence: arg("evidence", ""),
    affectedItemIds: affected, span: [span[0], span[1]],
    guidance: arg("guidance", `The source text here is wrong; generate answers/thinking from the corrected fact: ${correct}`),
  });
  // patch affected items: replace whitespace-tolerant occurrences of wrong with correct
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wrongRe = new RegExp(escRe(wrong).replace(/\\\s+/g, "\\s+").replace(/\\ /g, "\\s+"), "g");
  let patched = 0;
  for (const q of questions) {
    if (!affected.includes(q.questionId)) continue;
    const patch = { fields: [] };
    const patchString = (obj, field) => {
      if (typeof obj[field] !== "string") return;
      const v = obj[field];
      let out;
      if (v.includes(itemWrong)) out = v.split(itemWrong).join(itemCorrect);
      else {
        const sp = te.locateSpan(v, itemWrong);
        if (!sp) return;
        out = v.slice(0, sp[0]) + itemCorrect + v.slice(sp[1]);
      }
      if (out !== v) { patch.fields.push(field); obj[field] = out; }
    };
    for (const field of ["statement", "question", "focusPoint", "rationale", "referenceAnswer", "answer"]) patchString(q, field);
    if (Array.isArray(q.options)) for (const o of q.options) patchString(o, "text");
    // keep the assessment snapshot in sync (UI + audits read assessmentMeta first)
    if (q.assessmentMeta && typeof q.assessmentMeta === "object") {
      patchString(q.assessmentMeta, "stem");
      patchString(q.assessmentMeta, "statement");
      if (Array.isArray(q.assessmentMeta.options)) for (const o of q.assessmentMeta.options) patchString(o, "text");
    }
    if (patch.fields.length) {
      q.sourceErrorFix = { errorId: entry.errorId, at: new Date().toISOString(), fields: patch.fields, wrong: itemWrong, correct: itemCorrect };
      patched++;
    }
  }
  fs.writeFileSync(qFile, questions.map((q) => JSON.stringify(q)).join("\n") + "\n");
  // refresh per-section cache if present
  const cacheDir = path.join(reviewRoot, "step 04-knowledge-questions", RUN, "section-questions");
  const suffix = chunkId.split("::").pop();
  const cacheFile = fs.existsSync(cacheDir)
    ? path.join(cacheDir, fs.readdirSync(cacheDir).find((f) => f === `${safe(suffix)}.json` || f.endsWith(`_${safe(suffix)}.json`)) || "")
    : "";
  if (cacheFile && fs.existsSync(cacheFile)) {
    const j = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    const rowsKey = ["questions", "rows", "items"].find((k) => Array.isArray(j[k]));
    if (rowsKey) {
      for (const row of j[rowsKey]) {
        for (const field of ["statement", "question", "focusPoint", "rationale"]) {
          if (typeof row[field] !== "string") continue;
          const sp = te.locateSpan(row[field], itemWrong);
          if (sp) row[field] = row[field].slice(0, sp[0]) + itemCorrect + row[field].slice(sp[1]);
        }
        if (Array.isArray(row.options)) for (const o of row.options) {
          if (typeof o.text !== "string") continue;
          const sp = te.locateSpan(o.text, itemWrong);
          if (sp) o.text = o.text.slice(0, sp[0]) + itemCorrect + o.text.slice(sp[1]);
        }
      }
      j.sourceErrorFix = { errorId: entry.errorId, at: new Date().toISOString() };
      fs.writeFileSync(cacheFile, JSON.stringify(j, null, 1));
    }
  }
  console.log(JSON.stringify({ errorId: entry.errorId, patchedItems: patched, span, affected }, null, 1));
}

async function report() {
  const rows = te.loadTextbookErrors(bookDir);
  const L = ["# Textbook-error registry — review report", ""];
  L.push(`Book: \`${BOOK}\` · registry: \`${te.registryFile(bookDir).replace(OUT + "/", "")}\` · generated: ${new Date().toISOString().slice(0, 19)}Z`, "");
  L.push("Policy: **objective correctness of generated items takes priority over matching the textbook**. The source text is never mutated; each entry marks the wrong span (highlighted in the web UI) and guards answer/thinking generation via `known_source_errors`.", "");
  L.push(`| errorId | status | chunk | section | affected items |`, `|---|---|---|---|---|`);
  for (const r of rows) L.push(`| \`${r.errorId}\` | ${r.status} | ${String(r.chunkId).split("::").pop()} | ${r.sectionKey || ""} | ${(r.affectedItemIds || []).map((i) => `\`${String(i).split("::").slice(-4).join("::")}\``).join(", ")} |`);
  L.push("");
  for (const r of rows) {
    L.push(`## ${r.errorId} — ${r.status}`, "");
    L.push(`- **Chunk/section:** ${r.chunkId} (${r.sectionKey || "?"})${r.blockIndex != null ? ` · block ${r.blockIndex}` : ""}`);
    L.push(`- **Detected by:** ${r.detectedBy}`);
    L.push(`- **Wrong source text:**`);
    L.push("", "```", r.wrongQuote, "```", "");
    if (r.correctedQuote) L.push(`- **Corrected text (used by items):**`, "", "```", r.correctedQuote, "```", "");
    if (r.explanation) L.push(`- **Explanation:** ${r.explanation}`);
    if (r.evidence && r.evidence !== r.explanation) L.push(`- **Evidence:** ${r.evidence}`);
    L.push(`- **Affected items:**`, ...(r.affectedItemIds || []).map((i) => `  - \`${i}\``));
    L.push("", "---", "");
  }
  const out = path.join(docsDir, "textbook-errors.md");
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(out, L.join("\n") + "\n");
  console.log("report written:", out, `(${rows.length} entries)`);
}

(async () => {
  const has = (n) => process.argv.includes(`--${n}`) || arg(n, "") !== "";
  if (has("detect")) return detect();
  if (has("repair")) return repair();
  if (has("report")) return report();
  // default: print registry summary
  const rows = te.loadTextbookErrors(bookDir);
  console.log(JSON.stringify(rows, null, 1));
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });

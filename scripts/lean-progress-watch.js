#!/usr/bin/env node
"use strict";
// Read-only Lean progress detector for textbook-lean → earth-corpus generation.
// Primary source: textbook-lean workspace coverage report (current per-chapter
// total / kernel-verified counts), cross-checked with textbook-lean git log.
// Explicitly ignores chapters 15 and 16: those are old pilot results awaiting
// regeneration and must not be mistaken for current Lean completion.
//
// Usage:
//   node scripts/lean-progress-watch.js [--lean-root=...] [--run-id=...] [--eval-id=...]
//   node scripts/lean-progress-watch.js --watch --interval-sec=60
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { readJsonl } = require("../src/workflow/services/store");

const arg = (name, fallback = "") => { const hit = process.argv.find((x) => x.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : fallback; };
const has = (name) => process.argv.includes(`--${name}`);
const REPO = path.resolve(__dirname, "..");
const LEAN_ROOT = path.resolve(arg("lean-root", "/Users/xsc/d/git project/textbook-lean"));
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = arg("run-id", "section-chunks-review-v2");
const EVAL_ID = arg("eval-id", "section-ch2-6-benchmark-eval-v2");
const ROOT = arg("output-root", "/Users/xsc/d/try/book");
const STEP4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const COVERAGE = path.join(LEAN_ROOT, "workspace", "books", "book_gfd_ce60786f", "reports", "coverage.json");
const OUT = arg("out", path.join(REPO, "data", "lean", "lean-progress.json"));
const LEGACY_OLD = new Set([15, 16]);
const INTRO_SKIP = new Set([1]);

function gitLog() {
  try {
    return execFileSync("git", ["-C", LEAN_ROOT, "log", "--oneline", "-80"], { encoding: "utf8" }).split("\n").filter(Boolean);
  } catch { return []; }
}
function commitStatus(commits) {
  const out = new Map();
  for (const line of commits) {
    const complete = line.match(/Chapter\s+(\d+)\s+Lean complete\s*\((\d+)\/(\d+)\)/i);
    if (complete) { const n = +complete[1]; if (!out.has(n)) out.set(n, { line, complete: +complete[2] >= +complete[3], verified: +complete[2], total: +complete[3] }); }
    const batch = line.match(/chapter\s+(\d+)\s+(\d+)\s*(?:→|->)\s*(\d+)\/(\d+)/i);
    if (batch) { const n = +batch[1]; if (!out.has(n)) out.set(n, { line, complete: +batch[3] >= +batch[4], verified: +batch[3], total: +batch[4] }); }
  }
  return out;
}
function aggregateCoverage(rows) {
  const by = new Map();
  for (const r of rows) {
    let ch = r.chapter_id;
    if (ch) ch = String(ch).split("-").pop(); else ch = String(r.selected_section || "").split(".")[0];
    ch = String(ch).replace(/^ch/i, "").replace(/^0+/, "");
    if (!/^\d+$/.test(ch)) continue;
    if (!by.has(ch)) by.set(ch, { total: 0, verified: 0, extracted: 0, formalized: 0 });
    const x = by.get(ch); x.total += r.total_equations || 0; x.verified += r.kernel_verified || 0; x.extracted += r.extracted_equations || 0; x.formalized += r.derivation_reconstructed || 0;
  }
  return by;
}
function dbLiveProgress() {
  // Coverage report files can lag the SQLite workspace (and can be mid-rebuild).
  // Read fresh per-chapter equation total and kernel-verified declarations from
  // the workspace DB and take max(report, DB) so progress never goes backwards.
  const dbPath = path.join(LEAN_ROOT, "workspace", "database", "textbook-lean.sqlite");
  const out = new Map();
  try {
    if (!fs.existsSync(dbPath)) return out;
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(dbPath, { readOnly: true });
    const totals = db.prepare("select chapter_id, count(*) n from equations group by chapter_id").all();
    const verified = db.prepare("select d.chapter_id ch, count(distinct d.id) n from verification_results v join lean_declarations d on v.declaration_id = d.id where v.kernel_verified = 1 and v.exit_code = 0 and v.fresh = 1 and d.chapter_id is not null group by d.chapter_id").all();
    db.close();
    const num = (id) => { let x = String(id || "").split("-").pop(); x = x.replace(/^ch/i, "").replace(/^0+/, ""); return /^\d+$/.test(x) ? x : ""; };
    for (const r of totals) { const ch = num(r.chapter_id); if (ch) out.set(ch, { complete: false, dbTotal: r.n, dbVerified: 0 }); }
    for (const r of verified) { const ch = num(r.ch); if (!out.has(ch)) out.set(ch, { complete: false }); out.get(ch).dbVerified = r.n; }
  } catch { /* DB mid-rebuild/locked: fall back to report only */ }
  return out;
}
function generatedChapters() {
  try {
    const qs = readJsonl(path.join(STEP4, "section-questions.jsonl"));
    return new Set(qs.filter((q) => q.generationType === "chapter14-15-block-qa-round").map((q) => String(q.sectionKey || "").split(".")[0]).filter((x) => /^\d+$/.test(x)).map(Number));
  } catch { return new Set(); }
}
function evaluatedChapters() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID, "config.json"), "utf8"));
    const rows = readJsonl(path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID, "results.jsonl"));
    return [...new Set(rows.map((r) => String(r.sectionKey || "").split(".")[0]).filter((x) => /^\d+$/.test(x)).map(Number))].sort((a, b) => a - b);
  } catch { return []; }
}

function detect() {
  if (!fs.existsSync(COVERAGE)) throw new Error(`Lean coverage report not found: ${COVERAGE}`);
  const stat = fs.statSync(COVERAGE);
  const coverageRows = JSON.parse(fs.readFileSync(COVERAGE, "utf8"));
  const cov = aggregateCoverage(coverageRows);
  const live = dbLiveProgress();
  for (const [ch, l] of live) {
    if (!cov.has(ch)) cov.set(ch, { total: l.dbTotal || 0, verified: l.dbVerified || 0, extracted: 0, formalized: 0 });
    else { const c = cov.get(ch); c.total = Math.max(c.total || 0, l.dbTotal || 0); c.verified = Math.max(c.verified || 0, l.dbVerified || 0); }
  }
  const commits = gitLog();
  const git = commitStatus(commits);
  const generated = generatedChapters();
  const evaluated = new Set(evaluatedChapters());
  // Manual overrides: generated chapters that are old legacy and should not count as new generation.
  // Ch13 and Ch14 were regenerated from Lean on 2027-01-02, so they are no longer in
  // this set; Ch15/16 old block-QA items remain legacy (and old Lean results) until
  // those chapters are explicitly regenerated.
  const legacyGenerated = new Set([15, 16]);
  const chapters = [...cov.entries()].map(([num, c]) => {
    const n = Number(num);
    const legacyOld = LEGACY_OLD.has(n);
    const complete = c.total > 0 && c.verified >= c.total;
    const inProgress = !complete && c.verified > 0;
    const g = git.get(n) || null;
    const generatedHere = generated.has(n) && !legacyGenerated.has(n);
    const introSkip = INTRO_SKIP.has(n);
    let state = "not_started";
    if (legacyOld) state = "legacy_old_awaiting_regeneration";
    else if (complete) state = "lean_complete";
    else if (inProgress) state = "lean_in_progress";
    else state = "not_started";
    const pendingGeneration = state === "lean_complete" && !generatedHere && !introSkip;
    return {
      chapter: n, total: c.total, verified: c.verified, remaining: Math.max(0, c.total - c.verified),
      complete, inProgress, state, legacyOld, introSkip, generatedHere, evaluated: evaluated.has(n),
      pendingGeneration,
      liveDb: live.get(num) ? { verified: live.get(num).dbVerified || 0, total: live.get(num).dbTotal || 0 } : null,
      git: g ? { verified: g.verified, total: g.total, complete: g.complete, line: g.line.slice(0, 180) } : null,
    };
  }).filter((c) => c.total > 0).sort((a, b) => a.chapter - b.chapter);
  const completed = chapters.filter((c) => c.complete && !c.legacyOld).map((c) => c.chapter);
  const inProgress = chapters.filter((c) => c.inProgress && !c.legacyOld).map((c) => ({ chapter: c.chapter, verified: c.verified, total: c.total }));
  const pending = chapters.filter((c) => c.pendingGeneration).map((c) => c.chapter);
  const legacy = chapters.filter((c) => c.legacyOld).map((c) => ({ chapter: c.chapter, verified: c.verified, total: c.total, note: "old pilot result; awaiting regeneration; excluded from completion and generation" }));
  const latestActive = [...chapters].filter((c) => !c.legacyOld && c.verified > 0).sort((a, b) => b.chapter - a.chapter)[0] || null;
  const latestComplete = [...chapters].filter((c) => c.complete && !c.legacyOld).sort((a, b) => b.chapter - a.chapter)[0] || null;
  const state = {
    schemaVersion: "lean-progress-v1", generatedAt: new Date().toISOString(),
    leanRoot: LEAN_ROOT, coveragePath: COVERAGE, coverageMtime: stat.mtime.toISOString(),
    leanHead: commits[0] || null,
    // The old 15–16 pilot results are never treated as current completion.
    legacyOldChapters: [...LEGACY_OLD].sort((a, b) => a - b),
    generatedChaptersHere: [...generated].filter((n) => !legacyGenerated.has(n)).sort((a, b) => a - b),
    evaluatedChapters: [...evaluated].sort((a, b) => a - b),
    completed, inProgress, pendingGeneration: pending, legacyExcluded: legacy,
    latestActiveChapter: latestActive ? { chapter: latestActive.chapter, verified: latestActive.verified, total: latestActive.total } : null,
    latestCompletedChapter: latestComplete ? latestComplete.chapter : null,
    chapters,
    notes: [
      "Chapter 1 is Lean-complete but Introduction is skipped by project policy.",
      "Chapters 15 and 16 in textbook-lean are old pilot results awaiting regeneration and are deliberately ignored (never counted as completed/pending).",
      "Generation is allowed only for lean_complete chapters not yet generated here; in-progress chapters are reported but not generated.",
    ],
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(state, null, 2) + "\n");
  return state;
}
function printState(s) {
  console.log(`Lean progress @ ${s.generatedAt} (coverage mtime ${s.coverageMtime})`);
  console.log(`head: ${s.leanHead || "?"}`);
  console.log(`complete (non-legacy): ${s.completed.join(", ") || "(none)"}`);
  console.log(`in progress: ${s.inProgress.map((x) => `${x.chapter} ${x.verified}/${x.total}`).join(", ") || "(none)"}`);
  console.log(`pending generation: ${s.pendingGeneration.join(", ") || "(none)"}`);
  console.log(`legacy old excluded: ${s.legacyExcluded.map((x) => `${x.chapter} ${x.verified}/${x.total}`).join(", ") || "(none)"}`);
  console.log(`latest active: ${s.latestActiveChapter ? `${s.latestActiveChapter.chapter} ${s.latestActiveChapter.verified}/${s.latestActiveChapter.total}` : "-"}; latest complete: ${s.latestCompletedChapter ?? "-"}`);
}
(function main() {
  try {
    if (has("watch")) {
      const interval = Math.max(10, Number(arg("interval-sec", "60")) || 60) * 1000;
      const tick = () => { try { printState(detect()); } catch (e) { console.error(e.message); } };
      tick();
      setInterval(tick, interval);
    } else {
      const s = detect();
      if (has("json")) console.log(JSON.stringify(s, null, 2)); else printState(s);
    }
  } catch (e) { console.error(e && e.stack ? e.stack : e); process.exit(1); }
})();

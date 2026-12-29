#!/usr/bin/env node
"use strict";
/**
 * Export the textbook-lean verification state into a compact, versioned snapshot
 * that earth-corpus-langraphy can use for generation calibration and the
 * post-generation Lean math gate.
 *
 * Source of truth: textbook-lean SQLite workspace(s).
 * Read-only: never modifies the textbook-lean database.
 *
 * Usage:
 *   node scripts/export-textbook-lean.js \
 *     [--lean-root="/Users/xsc/d/git project/textbook-lean"] \
 *     [--out="data/lean/gfd-textbook-lean-snapshot.json"] \
 *     [--workspaces=workspace,workspace-prog]
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const arg = (name, fallback = "") => {
  const hit = process.argv.find((x) => x.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const str = (v) => String(v == null ? "" : v).trim();
const parseJson = (v, fallback) => { try { return v == null || v === "" ? fallback : JSON.parse(v); } catch { return fallback; } };
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

const REPO_ROOT = path.resolve(__dirname, "..");
const LEAN_ROOT = path.resolve(arg("lean-root", "/Users/xsc/d/git project/textbook-lean"));
const OUT = path.resolve(arg("out", path.join(REPO_ROOT, "data", "lean", "gfd-textbook-lean-snapshot.json")));
const WORKSPACES = str(arg("workspaces", "workspace,workspace-prog")).split(",").map((x) => x.trim()).filter(Boolean);
const BOOK_ID = "book_gfd_ce60786f";

function readWorkspace(ws) {
  const dbPath = path.join(LEAN_ROOT, ws, "database", "textbook-lean.sqlite");
  if (!fs.existsSync(dbPath)) return { workspace: ws, db: dbPath, missing: true, equations: [] };
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const book = db.prepare("select * from books where id = ?").get(BOOK_ID);
  const chapters = db.prepare("select * from chapters where book_id = ? order by ordinal").all(BOOK_ID);
  const sections = db.prepare("select * from sections where book_id = ? order by number").all(BOOK_ID);
  const secById = new Map(sections.map((s) => [s.id, s]));
  const chapById = new Map(chapters.map((c) => [c.id, c]));
  const eqs = db.prepare("select * from equations where book_id = ? order by chapter_id, source_section, cast(equation_number as real), line_start, id").all(BOOK_ID);
  const decls = new Map(db.prepare("select * from lean_declarations where book_id = ?").all(BOOK_ID).map((d) => [d.id, d]));
  const verByDecl = new Map();
  for (const v of db.prepare("select * from verification_results order by checked_at desc, id desc").all()) {
    if (!verByDecl.has(v.declaration_id)) verByDecl.set(v.declaration_id, v);
  }
  const semByEq = new Map();
  for (const s of db.prepare("select * from semantic_reviews order by created_at desc, id desc").all()) {
    if (!semByEq.has(s.equation_id)) semByEq.set(s.equation_id, s);
  }
  const specs = new Map(db.prepare("select * from formalization_specs").all().map((s) => [s.equation_id, s]));
  const assumpById = new Map(db.prepare("select * from assumptions where book_id = ?").all(BOOK_ID).map((a) => [a.id, a]));
  const eqAssump = new Map();
  for (const ea of db.prepare("select * from equation_assumptions").all()) {
    if (!eqAssump.has(ea.equation_id)) eqAssump.set(ea.equation_id, []);
    eqAssump.get(ea.equation_id).push(ea.assumption_id);
  }
  const derivByTarget = new Map();
  for (const d of db.prepare("select * from derivations where book_id = ?").all(BOOK_ID)) {
    if (!derivByTarget.has(d.target_equation_id)) derivByTarget.set(d.target_equation_id, []);
    derivByTarget.get(d.target_equation_id).push(d);
  }
  const normalizeAssumption = (a) => ({
    statement: str(a.statement), explanation: str(a.explanation),
    kind: str(a.kind || "other"), explicitInSource: !!a.explicit_in_source,
    necessaryForTheorem: !!a.necessary_for_theorem,
    introducedDuringFormalization: !!a.introduced_during_formalization,
    leanRepresentation: a.lean_representation == null ? null : str(a.lean_representation),
  });
  const equations = eqs.map((e) => {
    if (!e.chapter_id || !chapById.has(e.chapter_id)) return null;
    const chapter = chapById.get(e.chapter_id);
    const section = secById.get(e.section_id) || null;
    const decl = e.lean_declaration_id ? decls.get(e.lean_declaration_id) : null;
    const ver = decl ? verByDecl.get(decl.id) : null;
    const semantic = semByEq.get(e.id) || null;
    const spec = specs.get(e.id) || null;
    const assumptions = (eqAssump.get(e.id) || []).map((id) => assumpById.get(id)).filter(Boolean).map(normalizeAssumption);
    // Fallback to assumption_ids_json if the join table lacks entries
    if (!assumptions.length) {
      for (const id of parseJson(e.assumption_ids_json, [])) { const a = assumpById.get(id); if (a) assumptions.push(normalizeAssumption(a)); }
    }
    const limitations = [];
    const expectations = spec ? parseJson(spec.semantic_expectations_json, {}) : {};
    for (const x of [...(expectations.limitations || []), ...(parseJson(spec?.limitations_json, []) || [])]) if (str(x) && !limitations.includes(str(x))) limitations.push(str(x));
    const derivation = (derivByTarget.get(e.id) || [])[0] || null;
    const placeholders = parseJson(ver?.placeholders_json, []);
    const customAxioms = parseJson(ver?.custom_axioms_json, []);
    const leanVerified = Boolean(ver && Number(ver.kernel_verified) === 1 && Number(ver.exit_code) === 0 && Number(ver.fresh) === 1 && placeholders.length === 0 && customAxioms.length === 0);
    return {
      id: e.id,
      chapterId: e.chapter_id,
      chapterNumber: String(chapter.number ?? "").replace(/^0+/, "") || str(chapter.number),
      chapterTitle: str(chapter.title),
      sectionKey: str(section?.number || e.source_section),
      sectionTitle: str(section?.title),
      equationNumber: e.equation_number == null ? null : str(e.equation_number),
      label: e.equation_number == null ? str(e.id).split("-eq").pop() : `(${str(e.equation_number)})`,
      rawLatex: str(e.raw_latex || e.raw),
      normalized: str(e.normalized),
      formalizationStatus: str(e.formalization_status || "extracted"),
      semanticStatus: str(e.semantic_status || "not_started"),
      leanVerified,
      declaration: decl ? {
        name: str(decl.name), kind: str(decl.kind), module: str(decl.module_name),
        sourceEquationNumbers: parseJson(decl.source_equation_numbers_json, []),
      } : null,
      verification: ver ? {
        kernelVerified: Number(ver.kernel_verified) === 1, exitCode: Number(ver.exit_code), fresh: Number(ver.fresh) === 1,
        placeholders, customAxioms, checkedAt: ver.checked_at || null, failureReason: ver.failure_reason || null,
        leanVersion: ver.actual_lean_version || null, mathlibRevision: ver.actual_mathlib_revision || null,
      } : null,
      assumptions,
      limitations,
      semanticReview: semantic ? {
        status: str(semantic.status), recommendation: str(semantic.recommendation || ""),
        findings: parseJson(semantic.findings_json, []),
        additionalAssumptions: parseJson(semantic.additional_assumptions_json, []),
        createdAt: semantic.created_at || null,
      } : null,
      derivation: derivation ? {
        title: str(derivation.title), summary: str(derivation.summary), status: str(derivation.status),
        unresolvedQuestions: parseJson(derivation.unresolved_questions_json, []),
      } : null,
    };
  }).filter(Boolean);
  db.close();
  return { workspace: ws, db: dbPath, missing: false, book: book ? { id: book.id, title: str(book.title), sha256: str(book.source_sha256) } : null, chapters, sections, equations };
}

function main() {
  const workspaces = WORKSPACES.map(readWorkspace).filter((w) => !w.missing);
  if (!workspaces.length) throw new Error(`No textbook-lean workspace found under ${LEAN_ROOT} (looked for ${WORKSPACES.join(", ")})`);
  // Precedence: later workspaces override earlier entries for the same equation key; workspace-prog (ch1-5) and workspace (ch15-16) are complementary.
  const bySection = new Map();
  const merged = new Map();
  const sourceOf = new Map();
  for (const w of workspaces) {
    for (const e of w.equations) {
      const key = `${e.chapterNumber}::${e.equationNumber || e.id}`;
      // Prefer a kernel-verified record; then the one with a declaration/verification; otherwise keep first.
      const prev = merged.get(key);
      if (!prev || (!prev.leanVerified && e.leanVerified) || (!prev.declaration && e.declaration)) { merged.set(key, e); sourceOf.set(key, w.workspace); }
    }
  }
  const equations = [...merged.entries()].map(([key, eq]) => ({ ...eq, snapshotKey: key, sourceWorkspace: sourceOf.get(key) }));
  equations.sort((a, b) => Number(a.chapterNumber) - Number(b.chapterNumber) || String(a.sectionKey).localeCompare(String(b.sectionKey), undefined, { numeric: true }) || String(a.equationNumber || "").localeCompare(String(b.equationNumber || ""), undefined, { numeric: true }) || String(a.id).localeCompare(String(b.id)));
  const chapters = [];
  for (const eq of equations) {
    let ch = chapters.find((c) => c.chapterNumber === eq.chapterNumber);
    if (!ch) { ch = { chapterNumber: eq.chapterNumber, title: eq.chapterTitle, sections: [] }; chapters.push(ch); }
    let sec = ch.sections.find((s) => s.sectionKey === eq.sectionKey);
    if (!sec) { sec = { sectionKey: eq.sectionKey, title: eq.sectionTitle, totalEquations: 0, leanVerified: 0, semanticReviewed: 0 }; ch.sections.push(sec); }
    sec.totalEquations++;
    if (eq.leanVerified) sec.leanVerified++;
    if (eq.semanticStatus === "reviewed") sec.semanticReviewed++;
  }
  const stats = {
    equations: equations.length,
    leanVerified: equations.filter((e) => e.leanVerified).length,
    semanticReviewed: equations.filter((e) => e.semanticStatus === "reviewed").length,
    chapters: chapters.map((c) => ({ chapter: c.chapterNumber, title: c.title, total: c.sections.reduce((s, x) => s + x.totalEquations, 0), leanVerified: c.sections.reduce((s, x) => s + x.leanVerified, 0), sections: c.sections })),
  };
  const snapshot = {
    schemaVersion: "textbook-lean-snapshot-v1",
    generatedAt: new Date().toISOString(),
    source: { leanRoot: LEAN_ROOT, workspaces: workspaces.map((w) => ({ workspace: w.workspace, db: w.db })), bookId: BOOK_ID, bookTitle: workspaces.find((w) => w.book)?.book?.title || "Introduction to Geophysical Fluid Dynamics" },
    stats,
    equations,
  };
  snapshot.contentHash = sha256(JSON.stringify(equations));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(snapshot) + "\n", "utf8");
  console.log(JSON.stringify({ out: OUT, bytes: fs.statSync(OUT).size, contentHash: snapshot.contentHash.slice(0, 16), stats: { equations: stats.equations, leanVerified: stats.leanVerified, semanticReviewed: stats.semanticReviewed, chapters: stats.chapters.map((c) => ({ chapter: c.chapter, total: c.total, leanVerified: c.leanVerified })) } }, null, 1));
}
main();

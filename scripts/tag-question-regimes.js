#!/usr/bin/env node
"use strict";
// Explicit data-regime versioning for the two question-set families.
// - legacy section-level rows: generationType=section_logic_questions_only -> questionSetVersion=legacy-section-v1
// - block-round rows keep their questionSetVersion (block-qa-v1 / block-qa-v2)
// No question text/options/key/content is changed; only metadata is normalized.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const step4 = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const qFile = path.join(step4, "section-questions.jsonl");
const qs = readJsonl(qFile);
const now = new Date().toISOString();
let legacy = 0, block = 0;
for (const q of qs) {
  if (q.generationType === "chapter14-15-block-qa-round") {
    q.dataRegime = q.questionSetVersion || "block-qa-v1";
    block++;
  } else if (q.generationType === "section_logic_questions_only" || !q.generationType) {
    if (!q.questionSetVersion) q.questionSetVersion = "legacy-section-v1";
    q.dataRegime = "legacy-section-v1";
    q.regimeTaggedAt = q.regimeTaggedAt || now;
    legacy++;
  } else {
    q.dataRegime = q.dataRegime || q.generationType;
  }
}
writeJsonlAtomic(qFile, qs);
let files = 0;
for (const f of fs.readdirSync(path.join(step4, "section-questions")).filter((x) => x.endsWith(".json"))) {
  const p = path.join(step4, "section-questions", f);
  const j = readJson(p, null); if (!j?.items) continue;
  let changed = false;
  for (const it of j.items) {
    const q = qs.find((x) => x.questionId === it.questionId);
    if (!q) continue;
    for (const k of ["dataRegime", "questionSetVersion"]) if (q[k] !== undefined && it[k] !== q[k]) { it[k] = q[k]; changed = true; }
  }
  if (changed) { j.dataRegimes = [...new Set(j.items.map((it) => it.dataRegime).filter(Boolean))]; writeJson(p, j); files++; }
}
console.log(JSON.stringify({ tagged: qs.length, legacy, block, perSectionFilesUpdated: files, regimes: [...new Set(qs.map((q) => q.dataRegime))] }));

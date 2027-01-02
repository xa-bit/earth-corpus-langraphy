"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ledgerLib = require("../../scripts/error-ledger");
const {
  DETECTORS,
  createLedger,
  createSeedLedger,
  loadLedger,
  saveLedger,
  recordError,
  mergeEntries,
  reopenEntry,
  runCheck,
  chapterOf,
  normalizeChapter,
  normalizeKey,
  tokenize,
  tokenSet,
  jaccard,
  findSimilarEntry,
  detectNotationIssues,
  detectOptionTruthIssues,
  detectSourceScaffoldingIssue,
  seedEntrySpecs,
  parseArgs,
} = ledgerLib;

const REPO_ROOT = path.resolve(__dirname, "../..");
const SCRIPT = path.join(REPO_ROOT, "scripts", "error-ledger.js");
const SEED_PATH = path.join(REPO_ROOT, "data", "error-ledger.json");
const T0 = "2027-01-02T00:00:00.000Z";
const T1 = "2027-01-02T00:00:01.000Z";
const T2 = "2027-01-02T00:00:02.000Z";

function tempDir(prefix = "error-ledger-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeRun(root, runId, rows) {
  const dir = path.join(root, runId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "section-questions.jsonl");
  fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  return file;
}

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: options.cwd || REPO_ROOT,
    encoding: "utf8",
  });
}

// --- fixtures -------------------------------------------------------------

const CLEAN_NOTATION = [
  "**Notation（符号说明）**",
  "- $f$ — Coriolis parameter",
  "- $u$ — horizontal velocity component",
  "- $v$ — meridional velocity component",
  "",
  "**Assumptions（假设与约定）**",
  "- The flow is steady and geostrophic on an f-plane.",
].join("\n");

const CLEAN_SYMBOLS = [
  { symbol: "$f$", definition: "Coriolis parameter" },
  { symbol: "$u$", definition: "horizontal velocity component" },
  { symbol: "$v$", definition: "meridional velocity component" },
];

function cleanMc(overrides = {}) {
  return {
    id: "book::c50::qb1::base1::mc",
    runId: "fixture",
    kind: "multiChoice",
    assessmentKind: "multiChoice",
    sectionKey: "7.1",
    sectionTitle: "7.1 Geostrophic flows",
    chunkTitle: "Geostrophic Flows and Vorticity Dynamics — Section 7.1 Geostrophic flows",
    question: "Which statements about steady geostrophic flow on an f-plane are correct?",
    options: [
      { label: "A", text: "The pressure gradient balances the Coriolis force." },
      { label: "B", text: "The flow is along isobars." },
      { label: "C", text: "The flow can cross isobars freely." },
    ],
    correctOptions: ["A", "B"],
    optionTruth: {
      A: { truth: true, reason: "Geostrophic balance." },
      B: { truth: true, reason: "Along isobars at leading order." },
      C: { truth: false, reason: "Cross-isobar flow is ageostrophic." },
    },
    rationale: "A and B follow from geostrophic balance; C is false because geostrophic flow is along isobars.",
    notation: CLEAN_NOTATION,
    notationSymbols: CLEAN_SYMBOLS,
    notationSource: "llm-notation-audit-2027-01-02",
    status: "generated",
    ...overrides,
  };
}

function cleanQa(overrides = {}) {
  return {
    id: "book::c50::qb2::base1",
    runId: "fixture",
    kind: "qa",
    assessmentKind: "qa",
    sectionKey: "7.2",
    sectionTitle: "7.2 Geostrophic flows over irregular bottom",
    chunkTitle: "Geostrophic Flows and Vorticity Dynamics — Section 7.2 Geostrophic flows over irregular bottom",
    question: "Explain geostrophic balance on an f-plane.",
    answer: "The pressure gradient force balances the Coriolis force.",
    referenceAnswer: "The pressure gradient force balances the Coriolis force.",
    rationale: "The pressure gradient force balances the Coriolis force.",
    status: "generated",
    ...overrides,
  };
}

function scaffoldMc(overrides = {}) {
  return cleanMc({
    id: "book::c50::qb9::base1::mc",
    sectionKey: "7.9",
    sectionTitle: "7.9 Source-recall item",
    question: "Which statements about the 2004 tsunami warning are supported by the discussion?",
    rationale: "A and B match the intended claims; C contradicts them.",
    ...overrides,
  });
}

function cleanTrueFalse(overrides = {}) {
  return {
    id: "book::c50::qb3::base1::tf",
    runId: "fixture",
    kind: "trueFalse",
    assessmentKind: "trueFalse",
    sectionKey: "7.3",
    sectionTitle: "7.3 Generalization to non-geostrophic flows",
    question: "Determine whether the following statement is true or false: On an f-plane, steady geostrophic flow is along isobars.",
    statement: "On an f-plane, steady geostrophic flow is along isobars.",
    expectedAnswer: true,
    rationale: "Geostrophic balance makes the pressure gradient force perpendicular to the velocity, hence along-isobar flow.",
    notation: [
      "**Notation（符号说明）**",
      "- $f$ — Coriolis parameter",
      "",
      "**Assumptions（假设与约定）**",
      "- The flow is steady on an f-plane.",
    ].join("\n"),
    notationSymbols: [{ symbol: "$f$", definition: "Coriolis parameter" }],
    notationSource: "llm-notation-audit-2027-01-02",
    status: "generated",
    ...overrides,
  };
}

// --- tests ----------------------------------------------------------------

test("normalises keys and tokenises mixed English/Chinese text", () => {
  assert.equal(normalizeKey("Source Scaffolding!"), "source-scaffolding");
  assert.equal(normalizeKey("optionTruth_Key_Mismatch"), "option-truth-key-mismatch");
  assert.equal(normalizeKey("  Post-Hoc Reason Mismatch "), "posthoc-reason-mismatch");
  assert.equal(normalizeKey("source_scaffolding"), "source-scaffolding");
  assert.equal(normalizeKey("已知误差"), "已知误差");

  assert.equal(normalizeChapter("Chapter 07"), "7");
  assert.equal(normalizeChapter("appendix b"), "B");
  assert.equal(normalizeChapter("7"), "7");
  assert.equal(chapterOf({ sectionKey: "7.2" }), "7");
  assert.equal(chapterOf({ sectionTitle: "A.1 Equations in spherical coordinates" }), "A");
  assert.equal(chapterOf({ chunkTitle: "Chapter 12" }), "12");
  assert.equal(chapterOf({ chunkTitle: "Introduction — Section 1.2 Importance" }), "1");

  assert.ok(tokenize("已知误差的相似合并").length > 0);
  assert.ok(jaccard(tokenSet("source scaffolding"), tokenSet("source scaffolding in rationale")) > 0.5);
  assert.ok(jaccard(tokenSet("optionTruth true set"), tokenSet("option truth true set")) === 1);
});

test("parseArgs supports --key=value, --key value, repeated options and boolean flags", () => {
  const parsed = parseArgs([
    "record",
    "--summary",
    "Source scaffolding in rationale",
    "--example=a",
    "--example",
    "b",
    "--external",
    "--json",
    "--run-id=r1",
    "--no-merge=false",
  ]);
  assert.equal(parsed._[0], "record");
  assert.equal(parsed.summary, "Source scaffolding in rationale");
  assert.deepEqual(parsed.example, ["a", "b"]);
  assert.equal(parsed.external, true);
  assert.equal(parsed.json, true);
  assert.equal(parsed.runId, "r1");
  assert.equal(parsed.noMerge, false);
  assert.throws(() => parseArgs(["list", "--bogus=1"]), /Unknown option/);
  assert.throws(() => parseArgs(["record", "--summary"]), /requires a value/);
});

test("record similarity-merges into an existing family and preserves distinct examples and sources", () => {
  const ledger = createLedger({ now: T0 });
  const first = recordError(
    ledger,
    {
      key: "source-scaffolding",
      summary: "Source scaffolding in public stems",
      detector: "source_scaffolding",
      examples: ['item A: "supported by the discussion"'],
      sources: ["docs/ch2-6-scope-update-2027-01-02.md"],
    },
    { now: T1 }
  );
  assert.equal(first.action, "created");
  assert.equal(first.entry.id, "err-source-scaffolding");
  assert.equal(first.entry.manual, false);
  assert.equal(first.entry.occurrences, 1);

  // No key: similarity on the family key phrase + tokens must merge.
  const second = recordError(
    ledger,
    {
      summary: "Source scaffolding in rationale text",
      examples: ['item B: "The text states that Ek is small"', 'item A: "supported by the discussion"'],
      sources: ["docs/base-trap-objective-lessons-audit.md", "docs/ch2-6-scope-update-2027-01-02.md"],
    },
    { now: T2 }
  );
  assert.equal(ledger.entries.length, 1);
  assert.equal(second.action, "merged");
  assert.equal(second.entry.id, first.entry.id);
  assert.equal(second.entry.occurrences, 2);
  assert.deepEqual(second.entry.examples, [
    'item A: "supported by the discussion"',
    'item B: "The text states that Ek is small"',
  ]);
  assert.equal(second.entry.sources.length, 2);
  assert.deepEqual(second.entry.sources, [
    "docs/ch2-6-scope-update-2027-01-02.md",
    "docs/base-trap-objective-lessons-audit.md",
  ]);
  assert.ok(second.entry.events.some((e) => e.type === "recorded" && e.merged === true));
  assert.ok(second.entry.events.some((e) => e.type === "recorded" && e.merged === false));

  // A dissimilar family stays separate.
  const third = recordError(
    ledger,
    {
      summary: "Option truth disagrees with the keyed answer",
      detector: "option_truth_key_mismatch",
      examples: ["item C: optionTruth says A,B true but key is A"],
      sources: ["docs/ch1-6-benchmark-workflow-2027-01-02.md"],
    },
    { now: T2 }
  );
  assert.equal(third.action, "created");
  assert.equal(ledger.entries.length, 2);
  assert.notEqual(third.entry.id, first.entry.id);

  // Recording against an existing entry by explicit id merges and counts.
  const fourth = recordError(
    ledger,
    {
      id: first.entry.id,
      summary: "Source scaffolding again",
      detector: "source_scaffolding",
      examples: ['item D: "according to the discussion"'],
      sources: ["external review 2027-01-02"],
      external: false,
    },
    { now: T2 }
  );
  assert.equal(fourth.action, "merged");
  assert.equal(fourth.entry.occurrences, 3);
  assert.ok(fourth.entry.examples.includes('item D: "according to the discussion"'));
  assert.ok(fourth.entry.sources.includes("external review 2027-01-02"));
  assert.equal(fourth.entry.recurred, false);
});

test("Chinese records also similarity-merge by normalised key / token overlap", () => {
  const ledger = createLedger({ now: T0 });
  const first = recordError(ledger, { summary: "已知误差：符号定义错误", examples: ["例1"] }, { now: T1 });
  const second = recordError(ledger, { summary: "已知误差：符号定义缺失", examples: ["例2"] }, { now: T2 });
  assert.equal(first.action, "created");
  assert.equal(second.action, "merged");
  assert.equal(ledger.entries.length, 1);
  assert.equal(second.entry.occurrences, 2);
  assert.deepEqual(second.entry.examples, ["例1", "例2"]);
  assert.equal(second.entry.manual, true);
});

test("five consecutive clean chapter checks whitelist a family and later checks skip it", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const runId = "run-clean";
  writeRun(root, runId, [cleanMc(), cleanQa()]);
  const dataPath = path.join(dir, "ledger.json");

  const ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "source-scaffolding",
      summary: "Source scaffolding in public stems",
      detector: "source_scaffolding",
      examples: ["seed example"],
      sources: ["docs/ch2-6-scope-update-2027-01-02.md"],
    },
    { now: T0 }
  );
  saveLedger(dataPath, ledger);

  for (let i = 1; i <= 4; i += 1) {
    const res = runCli([
      "check",
      `--run-id=${runId}`,
      "--chapter=7",
      `--output-root=${root}`,
      `--data=${dataPath}`,
      "--json",
    ]);
    assert.equal(res.status, 0, res.stderr);
    const report = JSON.parse(res.stdout);
    assert.equal(report.hits.length, 0);
    assert.equal(report.checked.length, 1);
    assert.equal(report.checked[0].id, created.entry.id);
    assert.equal(report.checked[0].result, "clean");
    assert.equal(report.checked[0].consecutiveClean, i);
    assert.equal(report.checked[0].neededCleanChecks, 5);
    assert.equal(report.checked[0].status, "active");
    assert.equal(report.checked[0].whitelistedNow, false);
    assert.equal(report.whitelistedNow.length, 0);
    assert.equal(report.scannedItemCount, 2);
  }
  const after4 = loadLedger(dataPath).entries[0];
  assert.equal(after4.status, "active");
  assert.equal(after4.consecutiveClean, 4);
  assert.equal(after4.whitelistedAt, null);
  assert.equal(after4.whitelistedAt, null);
  assert.equal(after4.recurred, false);

  const res5 = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(res5.status, 0, res5.stderr);
  const report5 = JSON.parse(res5.stdout);
  assert.equal(report5.hits.length, 0);
  assert.equal(report5.clean.length, 1);
  assert.equal(report5.clean[0].consecutiveClean, 5);
  assert.equal(report5.clean[0].whitelistedNow, true);
  assert.equal(report5.whitelistedNow.length, 1);
  assert.equal(report5.whitelistedNow[0].id, created.entry.id);
  assert.ok(report5.whitelistedNow[0].whitelistedAt);

  const after5 = loadLedger(dataPath).entries[0];
  assert.equal(after5.status, "whitelisted");
  assert.equal(after5.consecutiveClean, 5);
  assert.equal(after5.totalChecks, 5);
  assert.equal(after5.cleanChecks, 5);
  assert.equal(after5.whitelistedAt, report5.whitelistedNow[0].whitelistedAt);
  assert.equal(after5.previousWhitelistedAt, null);
  assert.equal(after5.recurred, false);
  assert.ok(after5.events.some((e) => e.type === "whitelisted" && e.consecutiveClean === 5));
  assert.equal(after5.events.filter((e) => e.type === "check_clean").length, 4);

  // Once whitelisted, even a chapter full of scaffolding is not re-checked:
  // the entry is skipped, with no match, no state change, no new event.
  const hitRun = "run-hit";
  writeRun(root, hitRun, [scaffoldMc({ id: "book::c50::qb9::base1::mc", sectionKey: "7.9" })]);
  const eventsBefore = after5.events.length;
  const occBefore = after5.occurrences;
  const resSkip = runCli([
    "check",
    `--run-id=${hitRun}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(resSkip.status, 0, resSkip.stderr);
  const skipReport = JSON.parse(resSkip.stdout);
  assert.equal(skipReport.hits.length, 0);
  assert.equal(skipReport.checked.length, 0);
  assert.equal(skipReport.clean.length, 0);
  assert.deepEqual(skipReport.whitelistedSkipped.map((x) => x.id), [created.entry.id]);

  const afterSkip = loadLedger(dataPath).entries[0];
  assert.equal(afterSkip.status, "whitelisted");
  assert.equal(afterSkip.consecutiveClean, 5);
  assert.equal(afterSkip.whitelistedAt, after5.whitelistedAt);
  assert.equal(afterSkip.occurrences, occBefore);
  assert.equal(afterSkip.events.length, eventsBefore);
  assert.equal(afterSkip.totalChecks, 5);
});

test("a detector hit resets the clean streak, updates lastSeen/examples and counts the re-detection", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const hitRun = "run-hit";
  const cleanRun = "run-clean";
  writeRun(root, hitRun, [scaffoldMc()]);
  writeRun(root, cleanRun, [cleanMc(), cleanQa()]);

  const ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "source-scaffolding",
      summary: "Source scaffolding in public stems",
      detector: "source_scaffolding",
      examples: ["seed example"],
      sources: ["docs/seed.md"],
      occurrences: 3,
    },
    { now: T0 }
  );
  const entryId = created.entry.id;

  const hitReport = runCheck(ledger, { runId: hitRun, chapter: "7", outputRoot: root, now: T1 });
  assert.equal(hitReport.hits.length, 1);
  assert.equal(hitReport.hits[0].id, entryId);
  assert.equal(hitReport.hits[0].matchedItemCount, 1);
  assert.deepEqual(hitReport.hits[0].matchedItemIds, ["book::c50::qb9::base1::mc"]);
  assert.ok(hitReport.hits[0].matchCount >= 1);
  assert.equal(hitReport.checked[0].result, "hit");
  assert.equal(hitReport.checked[0].consecutiveClean, 0);
  assert.equal(hitReport.checked[0].occurrences, 4);

  let entry = ledger.entries[0];
  assert.equal(entry.consecutiveClean, 0);
  assert.equal(entry.occurrences, 4);
  assert.equal(entry.totalChecks, 1);
  assert.equal(entry.cleanChecks, 0);
  assert.equal(entry.lastSeenAt, T1);
  assert.equal(entry.lastSeenRunId, hitRun);
  assert.equal(entry.lastSeenChapter, "7");
  assert.deepEqual(entry.lastSeenItemIds, ["book::c50::qb9::base1::mc"]);
  assert.equal(entry.lastMatchCount, hitReport.hits[0].matchCount);
  assert.ok(entry.lastMatches.length >= 1);
  assert.equal(entry.lastMatches[0].code, "source_scaffolding");
  assert.ok(entry.examples.includes("seed example"));
  assert.ok(entry.examples.some((x) => x.includes("book::c50::qb9::base1::mc") && x.includes("supported by the discussion")));
  assert.ok(entry.events.some((e) => e.type === "check_hit" && e.matchCount === hitReport.hits[0].matchCount));

  for (let i = 1; i <= 4; i += 1) {
    const report = runCheck(ledger, { runId: cleanRun, chapter: "7", outputRoot: root, now: T2 });
    assert.equal(report.hits.length, 0);
    assert.equal(ledger.entries[0].consecutiveClean, i);
    assert.equal(ledger.entries[0].totalChecks, 1 + i);
  }
  assert.equal(ledger.entries[0].consecutiveClean, 4);

  // A second hit resets the streak again (it does not whitelist on the fifth total check).
  const hitAgain = runCheck(ledger, { runId: hitRun, chapter: "7", outputRoot: root, now: T2 });
  assert.equal(hitAgain.hits.length, 1);
  assert.equal(ledger.entries[0].consecutiveClean, 0);
  assert.equal(ledger.entries[0].status, "active");
  assert.equal(ledger.entries[0].occurrences, 5);

  // Five consecutive clean checks after the last hit whitelist it.
  for (let i = 1; i <= 5; i += 1) {
    runCheck(ledger, { runId: cleanRun, chapter: "7", outputRoot: root, now: T2 });
  }
  assert.equal(ledger.entries[0].status, "whitelisted");
  assert.equal(ledger.entries[0].consecutiveClean, 5);
  assert.ok(ledger.entries[0].whitelistedAt);
});

test("external reopen from whitelist sets recurrence flags, resets the streak, preserves examples and resumes checking", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const cleanRun = "run-clean";
  const hitRun = "run-hit";
  writeRun(root, cleanRun, [cleanMc(), cleanQa()]);
  writeRun(root, hitRun, [scaffoldMc()]);
  const dataPath = path.join(dir, "ledger.json");

  let ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "source-scaffolding",
      summary: "Source scaffolding in public stems",
      detector: "source_scaffolding",
      examples: ["historical example A"],
      sources: ["docs/seed.md"],
      occurrences: 2,
    },
    { now: T0 }
  );
  const entryId = created.entry.id;
  saveLedger(dataPath, ledger);
  for (let i = 0; i < 5; i += 1) {
    runCheck(ledger, { runId: cleanRun, chapter: "7", outputRoot: root });
  }
  saveLedger(dataPath, ledger);
  const whitelisted = loadLedger(dataPath).entries[0];
  assert.equal(whitelisted.status, "whitelisted");
  assert.equal(whitelisted.recurrenceCount, 0);
  const oldWhitelistedAt = whitelisted.whitelistedAt;
  const occBefore = whitelisted.occurrences;
  assert.ok(oldWhitelistedAt);

  // CLI reopen: external analysis found the historical error again.
  const res = runCli([
    "reopen",
    `--id=${entryId}`,
    "--source=external",
    "--note=external reviewer saw the phrase again",
    "--example=external example B",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(res.status, 0, res.stderr);
  const reopenedResponse = JSON.parse(res.stdout);
  assert.equal(reopenedResponse.ok, true);
  assert.equal(reopenedResponse.reopened, true);
  assert.equal(reopenedResponse.action, "reopened");
  assert.equal(reopenedResponse.entry.id, entryId);

  let entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.status, "active");
  assert.equal(entry.recurred, true);
  assert.equal(entry.recurrenceCount, 1);
  assert.ok(entry.reopenedAt);
  assert.equal(entry.previousWhitelistedAt, oldWhitelistedAt);
  assert.equal(entry.whitelistedAt, null);
  assert.equal(entry.lastRecurrenceSource, "external");
  assert.equal(entry.lastRecurrenceAt, entry.reopenedAt || entry.lastRecurrenceAt);
  assert.ok(entry.lastRecurrenceAt);
  assert.equal(entry.consecutiveClean, 0);
  assert.ok(entry.lastCleanAt === null);
  assert.equal(entry.occurrences, occBefore + 1);
  assert.ok(entry.examples.includes("historical example A"));
  assert.ok(entry.examples.includes("external example B"));
  assert.ok(entry.sources.includes("docs/seed.md"));
  assert.ok(entry.events.some((e) => e.type === "reopened" && e.source === "external" && e.previousWhitelistedAt === oldWhitelistedAt));

  // Future checks resume: a hit is detected again.
  ledger = loadLedger(dataPath);
  const hitReport = runCheck(ledger, { runId: hitRun, chapter: "7", outputRoot: root });
  assert.equal(hitReport.hits.length, 1);
  assert.equal(hitReport.hits[0].id, entryId);
  entry = ledger.entries[0];
  assert.equal(entry.consecutiveClean, 0);
  assert.equal(entry.status, "active");
  assert.equal(entry.recurred, true);
  assert.equal(entry.recurrenceCount, 1);

  // Five clean checks whitelist it again; recurrence history is retained.
  for (let i = 0; i < 5; i += 1) {
    runCheck(ledger, { runId: cleanRun, chapter: "7", outputRoot: root });
  }
  assert.equal(ledger.entries[0].status, "whitelisted");
  assert.equal(ledger.entries[0].recurred, true);
  assert.equal(ledger.entries[0].recurrenceCount, 1);
  const secondWhitelistedAt = ledger.entries[0].whitelistedAt;
  assert.ok(secondWhitelistedAt);
  saveLedger(dataPath, ledger);

  // CLI record --external against a whitelisted family: merge + reopen with recurrence flags.
  const recRes = runCli([
    "record",
    "--external",
    "--key=source-scaffolding",
    "--summary=Source scaffolding found again by external analysis",
    "--example=external example C",
    "--source=external analysis 2027-01-02",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(recRes.status, 0, recRes.stderr);
  const rec = JSON.parse(recRes.stdout);
  assert.equal(rec.action, "reopened");
  assert.equal(rec.reopened, true);
  assert.equal(rec.entry.id, entryId);
  entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.status, "active");
  assert.equal(entry.recurred, true);
  assert.equal(entry.recurrenceCount, 2);
  assert.equal(entry.previousWhitelistedAt, secondWhitelistedAt);
  assert.equal(entry.whitelistedAt, null);
  assert.equal(entry.lastRecurrenceSource, "external");
  assert.equal(entry.consecutiveClean, 0);
  assert.ok(entry.examples.includes("historical example A"));
  assert.ok(entry.examples.includes("external example B"));
  assert.ok(entry.examples.includes("external example C"));
  assert.ok(entry.events.some((e) => e.type === "reopened" && e.recurrenceCount === 2 && e.source === "external"));

  // External record on an already-active family marks recurrence but is not a whitelist reopen.
  const rec2Res = runCli([
    "record",
    "--external",
    "--key=source-scaffolding",
    "--summary=Source scaffolding: external recurrence on an active family",
    "--example=external example D",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(rec2Res.status, 0, rec2Res.stderr);
  const rec2 = JSON.parse(rec2Res.stdout);
  assert.equal(rec2.action, "recurred");
  entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.status, "active");
  assert.equal(entry.recurrenceCount, 3);
  assert.equal(entry.recurred, true);
  assert.equal(entry.lastRecurrenceSource, "external");
  assert.equal(entry.recurrenceCount, 3);
  assert.equal(entry.consecutiveClean, 0);
  assert.ok(entry.events.some((e) => e.type === "external_recurrence" && e.recurrenceCount === 3));
});

test("real source-scaffolding detector works on a temp fixture, honours the chapter filter and fails safely on an empty chapter", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const runId = "run-real-detector";
  const ch7Hit = scaffoldMc({ id: "book::c50::qb9::base1::mc", sectionKey: "7.9" });
  const ch7Clean = cleanMc();
  const ch7Excluded = scaffoldMc({
    id: "book::c50::qb8::base1::trap",
    kind: "counterexample",
    assessmentKind: "counterexample",
    sectionKey: "7.8",
    excludedFromActiveEval: true,
    exclusionReason: "source_scaffolding in public stem",
  });
  const ch8HitIfWronglyScanned = cleanMc({
    id: "book::c51::qb1::base1::mc",
    sectionKey: "8.1",
    sectionTitle: "8.1 The Ekman layer",
    chunkTitle: "The Ekman Layer — Section 8.1 The Ekman layer",
    rationale: "The text states that Ekman layers are thin; the key is A.",
  });
  writeRun(root, runId, [ch7Hit, ch7Clean, ch7Excluded, ch8HitIfWronglyScanned]);
  const dataPath = path.join(dir, "ledger.json");

  const ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "source-scaffolding",
      summary: "Source scaffolding in public stems",
      detector: "source_scaffolding",
      examples: ["historical example"],
      sources: ["docs/seed.md"],
    },
    { now: T0 }
  );
  saveLedger(dataPath, ledger);

  const res = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(res.status, 0, res.stderr);
  const report = JSON.parse(res.stdout);
  assert.equal(report.itemCount, 4);
  assert.equal(report.chapterItemCount, 3);
  assert.equal(report.scannedItemCount, 2);
  assert.equal(report.excludedItemCount, 1);
  assert.equal(report.hits.length, 1);
  assert.equal(report.hits[0].id, created.entry.id);
  assert.equal(report.hits[0].matchedItemCount, 1);
  assert.deepEqual(report.hits[0].matchedItemIds, ["book::c50::qb9::base1::mc"]);
  assert.ok(report.hits[0].matches.every((m) => m.itemId === "book::c50::qb9::base1::mc"));
  assert.ok(report.hits[0].matches.some((m) => m.field === "question" && m.code === "source_scaffolding" && /supported by the discussion/i.test(m.excerpt)));
  assert.equal(report.results, undefined);

  let entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.consecutiveClean, 0);
  assert.equal(entry.lastSeenChapter, "7");
  assert.equal(entry.lastSeenRunId, runId);
  assert.equal(entry.lastSeenAt, report.hits[0].matches.length ? entry.lastSeenAt : null);
  assert.ok(entry.lastSeenAt);
  assert.ok(entry.examples.some((x) => x.includes("book::c50::qb9::base1::mc")));
  assert.ok(!entry.examples.some((x) => x.includes("book::c51::qb1::base1::mc")));
  assert.ok(!entry.examples.some((x) => x.includes("book::c50::qb8::base1::trap")));

  // --include-excluded opts the excluded row back into the scan.
  const resExcluded = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    "--include-excluded",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(resExcluded.status, 0, resExcluded.stderr);
  const reportExcluded = JSON.parse(resExcluded.stdout);
  assert.equal(reportExcluded.scannedItemCount, 3);
  assert.equal(reportExcluded.excludedItemCount, 1);
  assert.equal(reportExcluded.hits[0].matchedItemCount, 2);
  assert.deepEqual(
    reportExcluded.hits[0].matchedItemIds.slice().sort(),
    ["book::c50::qb8::base1::trap", "book::c50::qb9::base1::mc"]
  );

  // --fail-on-hit exits 2 after reporting; default exits 0 even with hits.
  const resFail = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--fail-on-hit",
    "--json",
  ]);
  assert.equal(resFail.status, 2);
  const reportFail = JSON.parse(resFail.stdout);
  assert.equal(reportFail.hits.length, 1);

  // Empty chapter: refuse to record a false clean check / no state mutation.
  const before = loadLedger(dataPath);
  const beforeEntry = JSON.parse(JSON.stringify(before.entries[0]));
  const resEmpty = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=9",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(resEmpty.status, 1);
  const err = JSON.parse(resEmpty.stdout);
  assert.equal(err.ok, false);
  assert.match(err.error, /No items found for chapter 9/);
  assert.match(resEmpty.stderr, /No items found for chapter 9/);
  const after = loadLedger(dataPath);
  assert.deepEqual(after.entries[0], beforeEntry);
  assert.equal(after.checks.length, before.checks.length);
});

test("real notation detector flags missing/generic/mislabelled notation on a temp fixture and passes clean items", (t) => {
  // Direct unit checks for the item-aware rules.
  const oldU = cleanMc({
    id: "book::c13::qb3::base1::mc",
    sectionKey: "2.1",
    question: "In a rotating frame, $U,V$ are the components of the absolute velocity in the rotating basis. Which statements are correct?",
    notation: [
      "**Notation（符号说明）**",
      "- $x,y,z$ — generic Cartesian coordinates",
      "- $u,v,w$ — generic velocity components",
      "- $U$ — horizontal velocity scale",
      "",
      "**Assumptions（假设与约定）**",
      "- The rotation is counterclockwise.",
    ].join("\n"),
    notationSymbols: [
      { symbol: "$x,y,z$", definition: "generic Cartesian coordinates" },
      { symbol: "$u,v,w$", definition: "generic velocity components" },
      { symbol: "$U$", definition: "horizontal velocity scale" },
    ],
    notationSource: undefined,
  });
  const oldUIssues = detectNotationIssues(oldU);
  const oldUCodes = oldUIssues.map((i) => i.code);
  assert.ok(oldUCodes.includes("u_horizontal_velocity_scale"), oldUCodes.join(","));
  assert.ok(oldUCodes.includes("missing_symbol_v"), oldUCodes.join(","));
  assert.ok(oldUCodes.includes("unaudited_notation_source"), oldUCodes.join(","));

  // The repaired version of a similar item has U/V entries and an LLM-audit source.
  const fixedU = cleanMc({
    question: oldU.question,
    notation: [
      "**Notation（符号说明）**",
      "- $U$ — x-component of the absolute velocity expressed in the rotating basis",
      "- $V$ — y-component of the absolute velocity expressed in the rotating basis",
      "",
      "**Assumptions（假设与约定）**",
      "- The rotation is counterclockwise.",
    ].join("\n"),
    notationSymbols: [
      { symbol: "$U$", definition: "x-component of the absolute velocity expressed in the rotating basis" },
      { symbol: "$V$", definition: "y-component of the absolute velocity expressed in the rotating basis" },
    ],
    notationSource: "llm-notation-audit-2027-01-02",
  });
  assert.deepEqual(detectNotationIssues(fixedU), []);

  // S = salinity / c = phase speed on a source-term + concentration item.
  const salinity = cleanTrueFalse({
    id: "book::c44::qb2::tf",
    sectionKey: "6.1",
    statement:
      "In the augmented advection-diffusion equation for the scalar concentration $c$, the source term $S$ on the right-hand side depends on the process, and the sink is $-Kc$.",
    notation: [
      "**Notation（符号说明）**",
      "- $S$ — salinity",
      "- $c$ — phase speed",
      "- $K$ — linear decay coefficient",
      "",
      "**Assumptions（假设与约定）**",
      "- No specific form is assumed for the source.",
    ].join("\n"),
    notationSymbols: [
      { symbol: "$S$", definition: "salinity" },
      { symbol: "$c$", definition: "phase speed" },
      { symbol: "$K$", definition: "linear decay coefficient" },
    ],
    notationSource: "llm-notation-audit-2027-01-02",
  });
  const salinityCodes = detectNotationIssues(salinity).map((i) => i.code);
  assert.ok(salinityCodes.includes("s_salinity_for_source_term"), salinityCodes.join(","));
  assert.ok(salinityCodes.includes("c_phase_speed_for_concentration"), salinityCodes.join(","));
  assert.ok(!salinityCodes.includes("unaudited_notation_source"));

  // Missing notation on an objective item; no-math placeholder and clean items are fine.
  const missing = cleanMc({ id: "book::c50::qb1::base1::mc", notation: undefined, notationSymbols: undefined, notationSource: undefined });
  assert.deepEqual(detectNotationIssues(missing).map((i) => i.code), ["missing_notation"]);

  const noMathPlaceholder = cleanTrueFalse({
    id: "book::c1::qb1::base1::tf",
    statement: "Geophysical fluid dynamics encompasses both liquid and gaseous phases but only larger-scale motions.",
    question: "Determine whether the following statement is true or false: Geophysical fluid dynamics encompasses both phases.",
    expectedAnswer: true,
    notation: "**Notation（符号说明）**\n- Symbols follow the definitions in the assumptions below.\n\n**Assumptions（假设与约定）**\n- Standard GFD scope.",
    notationSymbols: [],
    notationSource: undefined,
  });
  assert.deepEqual(detectNotationIssues(noMathPlaceholder), []);

  assert.deepEqual(detectNotationIssues(cleanMc({ question: "Which states about geostrophic flow are correct?" })), []);
  assert.deepEqual(detectNotationIssues(cleanTrueFalse()), []);

  // Integration: check() scans a chapter and reports exactly the bad items.
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const runId = "run-notation";
  const badU = {
    ...oldU,
    id: "book::c50::qb9::base1::mc",
    sectionKey: "7.9",
    sectionTitle: "7.9 Rotating frame",
  };
  const badMissing = cleanMc({
    id: "book::c50::qb10::base1::mc",
    sectionKey: "7.10",
    sectionTitle: "7.10 Missing notation",
    notation: undefined,
    notationSymbols: undefined,
    notationSource: undefined,
  });
  const badSalinity = {
    ...salinity,
    id: "book::c50::qb11::base1::tf",
    sectionKey: "7.11",
    sectionTitle: "7.11 Source term",
  };
  const cleanOne = cleanMc({ id: "book::c50::qb1::base1::mc", sectionKey: "7.1" });
  const cleanTwo = cleanTrueFalse();
  writeRun(root, runId, [badU, badMissing, badSalinity, cleanOne, cleanTwo]);
  const dataPath = path.join(dir, "ledger.json");

  const ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "notation-generic-or-missing",
      summary: "Generic notation dictionary and missing notation",
      detector: "notation_generic_or_missing",
      examples: ["historical notation example"],
      sources: ["docs/notation-audit-ch2-6-2027-01-02.md"],
    },
    { now: T0 }
  );
  saveLedger(dataPath, ledger);

  const res = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(res.status, 0, res.stderr);
  const report = JSON.parse(res.stdout);
  assert.equal(report.hits.length, 1);
  const hit = report.hits[0];
  assert.equal(hit.id, created.entry.id);
  assert.equal(hit.matchedItemCount, 3);
  assert.deepEqual(
    hit.matchedItemIds.slice().sort(),
    ["book::c50::qb10::base1::mc", "book::c50::qb11::base1::tf", "book::c50::qb9::base1::mc"]
  );
  const byItem = new Map(hit.matches.map((m) => [m.itemId, m]));
  assert.ok(byItem.get("book::c50::qb9::base1::mc").codes.includes("u_horizontal_velocity_scale"));
  assert.ok(byItem.get("book::c50::qb9::base1::mc").codes.includes("missing_symbol_v"));
  assert.deepEqual(byItem.get("book::c50::qb10::base1::mc").codes, ["missing_notation"]);
  assert.ok(byItem.get("book::c50::qb11::base1::tf").codes.includes("s_salinity_for_source_term"));
  assert.ok(byItem.get("book::c50::qb11::base1::tf").codes.includes("c_phase_speed_for_concentration"));
  assert.ok(!hit.matchedItemIds.includes(cleanOne.id));
  assert.ok(!hit.matchedItemIds.includes(cleanTwo.id));

  const entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.consecutiveClean, 0);
  assert.equal(entry.lastMatchCount, 3);
  assert.equal(entry.lastMatches.length, 3);
  assert.ok(entry.examples.some((x) => x.includes("book::c50::qb10::base1::mc") && x.includes("missing_notation")));
  assert.ok(entry.examples.some((x) => x.includes("book::c50::qb9::base1::mc")));
  assert.ok(entry.events.some((e) => e.type === "check_hit" && e.matchCount === 3));
});

test("real optionTruth/answer-key detector catches MC/SC/TF inconsistencies and passes clean items", (t) => {
  // Direct unit checks.
  const mcMismatch = cleanMc({
    id: "book::c50::qb9::base1::mc",
    correctOptions: ["A"],
    optionTruth: {
      A: { truth: true, reason: "true" },
      B: { truth: true, reason: "also true" },
      C: { truth: false, reason: "false" },
    },
  });
  assert.ok(detectOptionTruthIssues(mcMismatch).some((i) => i.code === "option_truth_key_mismatch"));

  const scMismatch = {
    id: "book::c50::qb9::base1::sc",
    kind: "singleChoice",
    options: [{ label: "A", text: "one" }, { label: "B", text: "two" }],
    correctOption: "B",
    optionTruth: { A: { truth: true, reason: "x" }, B: { truth: false, reason: "y" } },
  };
  assert.ok(detectOptionTruthIssues(scMismatch).some((i) => i.code === "option_truth_key_mismatch"));

  const tfMismatch = cleanTrueFalse({
    id: "book::c50::qb9::base1::tf",
    expectedAnswer: true,
    conclusion: false,
    optionTruth: { T: { truth: false, reason: "x" }, F: { truth: true, reason: "y" } },
  });
  const tfCodes = detectOptionTruthIssues(tfMismatch).map((i) => i.code);
  assert.ok(tfCodes.includes("tf_conclusion_expected_mismatch"), tfCodes.join(","));
  assert.ok(tfCodes.includes("tf_option_truth_expected_mismatch"), tfCodes.join(","));

  const missingKeyLabel = cleanMc({
    id: "book::c50::qb9::base1::mc",
    correctOptions: ["A", "D"],
    optionTruth: { A: { truth: true }, B: { truth: false } },
  });
  const labelCodes = detectOptionTruthIssues(missingKeyLabel).map((i) => i.code);
  assert.ok(labelCodes.includes("key_label_not_in_options"));
  assert.ok(labelCodes.includes("incomplete_option_truth"));
  assert.ok(labelCodes.includes("option_truth_key_mismatch"));

  assert.deepEqual(detectOptionTruthIssues(cleanMc({ question: "Which states about geostrophic flow are correct?" })), []);
  assert.deepEqual(detectOptionTruthIssues(cleanTrueFalse()), []);
  // Absent optionTruth is not a mismatch for old rows (only key structure is checked).
  const noTruthTable = cleanMc({ optionTruth: undefined, question: "Which states about geostrophic flow are correct?" });
  assert.deepEqual(detectOptionTruthIssues(noTruthTable), []);

  // Integration via check on one chapter.
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const runId = "run-option-truth";
  const badMc = { ...mcMismatch, sectionKey: "7.9", sectionTitle: "7.9 MC mismatch" };
  const badSc = { ...scMismatch, sectionKey: "7.9", sectionTitle: "7.9 SC mismatch" };
  const badTf = { ...tfMismatch, sectionKey: "7.9", sectionTitle: "7.9 TF mismatch" };
  const cleanOne = cleanMc({ id: "book::c50::qb1::base1::mc", sectionKey: "7.1" });
  const cleanTwo = cleanTrueFalse();
  writeRun(root, runId, [badMc, badSc, badTf, cleanOne, cleanTwo]);
  const dataPath = path.join(dir, "ledger.json");

  const ledger = createLedger({ now: T0 });
  const created = recordError(
    ledger,
    {
      key: "option-truth-key-mismatch",
      summary: "OptionTruth / answer-key mismatch",
      detector: "option_truth_key_mismatch",
      examples: ["historical optionTruth mismatch"],
      sources: ["docs/ch1-6-benchmark-workflow-2027-01-02.md"],
    },
    { now: T0 }
  );
  saveLedger(dataPath, ledger);

  const res = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(res.status, 0, res.stderr);
  const report = JSON.parse(res.stdout);
  assert.equal(report.hits.length, 1);
  const hit = report.hits[0];
  assert.equal(hit.id, created.entry.id);
  assert.equal(hit.matchedItemCount, 3);
  assert.deepEqual(
    hit.matchedItemIds.slice().sort(),
    ["book::c50::qb9::base1::mc", "book::c50::qb9::base1::sc", "book::c50::qb9::base1::tf"]
  );
  const byItem = new Map(hit.matches.map((m) => [m.itemId, m]));
  assert.ok(byItem.get("book::c50::qb9::base1::mc").codes.includes("option_truth_key_mismatch"));
  assert.ok(byItem.get("book::c50::qb9::base1::sc").codes.includes("option_truth_key_mismatch"));
  assert.ok(byItem.get("book::c50::qb9::base1::tf").codes.includes("tf_conclusion_expected_mismatch"));
  assert.ok(!hit.matchedItemIds.includes(cleanOne.id));
  assert.ok(!hit.matchedItemIds.includes(cleanTwo.id));
});

test("manual entries with no detector are clearly flagged and never auto-whitelisted", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "step4");
  const runId = "run-manual";
  writeRun(root, runId, [cleanMc(), cleanQa()]);
  const dataPath = path.join(dir, "ledger.json");

  // Create a manual entry through the CLI (no --detector).
  const rec = runCli([
    "record",
    "--summary=Snapshot drift between evaluation rows and current questions",
    "--example=first double-check used repaired questions and produced 84 flipped cells",
    "--source=docs/double-check-wrong-answers-2027-01-02.md",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(rec.status, 0, rec.stderr);
  const created = JSON.parse(rec.stdout);
  assert.equal(created.action, "created");
  assert.equal(created.entry.manual, true);
  assert.equal(created.entry.detector, null);
  assert.equal(created.entry.status, "active");
  assert.equal(created.entry.consecutiveClean, 0);
  const id = created.entry.id;

  for (let i = 0; i < 6; i += 1) {
    const res = runCli([
      "check",
      `--run-id=${runId}`,
      "--chapter=7",
      `--output-root=${root}`,
      `--data=${dataPath}`,
      "--json",
    ]);
    assert.equal(res.status, 0, res.stderr);
    const report = JSON.parse(res.stdout);
    assert.equal(report.checked.length, 0);
    assert.equal(report.clean.length, 0);
    assert.equal(report.whitelistedNow.length, 0);
    assert.equal(report.manualSkipped.length, 1);
    assert.equal(report.manualSkipped[0].id, id);
    assert.equal(report.manualSkipped[0].manual, true);
    assert.match(report.manualSkipped[0].reason, /manual/i);
  }

  const entry = loadLedger(dataPath).entries[0];
  assert.equal(entry.manual, true);
  assert.equal(entry.detector, null);
  assert.equal(entry.status, "active");
  assert.equal(entry.consecutiveClean, 0);
  assert.equal(entry.totalChecks, 0);
  assert.equal(entry.cleanChecks, 0);
  assert.equal(entry.whitelistedAt, null);
  assert.equal(entry.events.filter((e) => e.type === "check_clean" || e.type === "whitelisted").length, 0);

  // list --json exposes the manual flag; human list says "manual (no detector)".
  const listJson = runCli(["list", `--data=${dataPath}`, "--json"]);
  assert.equal(listJson.status, 0, listJson.stderr);
  const listed = JSON.parse(listJson.stdout);
  assert.equal(listed.counts.manual, 1);
  assert.equal(listed.entries[0].manual, true);
  assert.equal(listed.entries[0].detector, null);
  const listHuman = runCli(["list", `--data=${dataPath}`]);
  assert.equal(listHuman.status, 0, listHuman.stderr);
  assert.match(listHuman.stdout, /manual \(no detector\)/);
  assert.match(listHuman.stdout, /1 manual/);

  // Human check output flags manual entries too.
  const checkHuman = runCli([
    "check",
    `--run-id=${runId}`,
    "--chapter=7",
    `--output-root=${root}`,
    `--data=${dataPath}`,
  ]);
  assert.equal(checkHuman.status, 0, checkHuman.stderr);
  assert.match(checkHuman.stdout, /MANUAL \[/);
  assert.match(checkHuman.stdout, /will not be auto-whitelisted/);

  // Unknown detector is rejected before anything is written.
  const before = fs.readFileSync(dataPath, "utf8");
  const bad = runCli([
    "record",
    "--summary=Should not be recorded",
    "--detector=does_not_exist",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Unknown detector/);
  assert.match(JSON.parse(bad.stdout).error, /Unknown detector/);
  assert.equal(fs.readFileSync(dataPath, "utf8"), before);

  // A detector-backed record created in the same way is not manual and can whitelist.
  const det = runCli([
    "record",
    "--summary=Source scaffolding in public stems",
    "--detector=source_scaffolding",
    "--example=seed",
    `--data=${dataPath}`,
    "--json",
  ]);
  assert.equal(det.status, 0, det.stderr);
  const detEntry = JSON.parse(det.stdout).entry;
  assert.equal(detEntry.manual, false);
  assert.equal(detEntry.detector, "source_scaffolding");
  for (let i = 0; i < 5; i += 1) {
    runCli(["check", `--run-id=${runId}`, "--chapter=7", `--output-root=${root}`, `--data=${dataPath}`]);
  }
  const after = loadLedger(dataPath);
  const manual = after.entries.find((e) => e.id === id);
  const detectorEntry = after.entries.find((e) => e.id === detEntry.id);
  assert.equal(manual.status, "active");
  assert.equal(manual.whitelistedAt, null);
  assert.equal(detectorEntry.status, "whitelisted");
  assert.ok(detectorEntry.whitelistedAt);
});

test("explicit merge combines families, keeps both examples/sources and removes the source entry", (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dataPath = path.join(dir, "ledger.json");
  const ledger = createLedger({ now: T0 });

  const a = recordError(
    ledger,
    {
      key: "reason-answer-mismatch",
      summary: "Post-hoc reason contradicts the parsed answer",
      examples: ["example A: post-hoc reason says true but parsed answer is false"],
      sources: ["docs/ch1-6-benchmark-workflow-2027-01-02.md"],
    },
    { now: T1 }
  );
  const b = recordError(
    ledger,
    {
      key: "explanation-key-conflict",
      summary: "Explanation text disagrees with the option truth table",
      examples: ["example B: explanation marks C true while key says C false"],
      sources: ["docs/c13-qb3-rotating-frame-recheck-2027-01-02.md"],
    },
    { now: T2 }
  );
  assert.equal(a.action, "created");
  assert.equal(b.action, "created");
  assert.equal(ledger.entries.length, 2);
  const fromId = b.entry.id;
  const intoId = a.entry.id;
  saveLedger(dataPath, ledger);

  const res = runCli(["merge", `--from=${fromId}`, `--into=${intoId}`, `--data=${dataPath}`, "--json"]);
  assert.equal(res.status, 0, res.stderr);
  const merged = JSON.parse(res.stdout);
  assert.equal(merged.ok, true);
  assert.equal(merged.target.id, intoId);
  assert.deepEqual(merged.mergedIds, [fromId]);
  assert.equal(merged.mergedCount, 1);

  const after = loadLedger(dataPath);
  assert.equal(after.entries.length, 1);
  const target = after.entries[0];
  assert.equal(target.id, intoId);
  assert.equal(target.occurrences, 2);
  assert.deepEqual(target.examples, [
    "example A: post-hoc reason says true but parsed answer is false",
    "example B: explanation marks C true while key says C false",
  ]);
  assert.deepEqual(target.sources, [
    "docs/ch1-6-benchmark-workflow-2027-01-02.md",
    "docs/c13-qb3-rotating-frame-recheck-2027-01-02.md",
  ]);
  assert.ok(target.aliases.includes("explanation-key-conflict"));
  assert.ok(target.events.some((e) => e.type === "merged" && e.fromId === fromId));
  assert.ok(target.events.some((e) => e.type === "recorded" && e.merged === false));
  assert.ok(!after.entries.some((e) => e.id === fromId));

  // Merging via the API and merging multiple source ids.
  const ledger2 = createLedger({ now: T0 });
  const one = recordError(ledger2, { key: "disk-full-manifest", summary: "Disk full while writing the artifact manifest", examples: ["a"], sources: ["s1"] }, { now: T1 });
  const two = recordError(ledger2, { key: "stale-dashboard-row", summary: "Stale dashboard row after cache refresh", examples: ["b"], sources: ["s2"] }, { now: T1 });
  const three = recordError(ledger2, { key: "wrong-summary-totals", summary: "Wrong totals in the final statistics export", examples: ["c"], sources: ["s3"] }, { now: T1 });
  assert.equal(ledger2.entries.length, 3);
  const combined = mergeEntries(ledger2, {
    fromIds: [two.entry.id, three.entry.id],
    intoId: one.entry.id,
    now: T2,
  });
  assert.equal(ledger2.entries.length, 1);
  assert.equal(combined.target.occurrences, 3);
  assert.deepEqual(combined.target.examples, ["a", "b", "c"]);
  assert.deepEqual(combined.target.sources, ["s1", "s2", "s3"]);
  assert.equal(combined.mergedIds.length, 2);

  // Bad merge target/source errors are reported, not silently ignored.
  const badTarget = runCli(["merge", `--from=${intoId}`, "--into=no-such-entry", `--data=${dataPath}`, "--json"]);
  assert.equal(badTarget.status, 1);
  assert.match(badTarget.stderr, /Target entry not found/);
  const missingFrom = runCli(["merge", "--from=no-such-source", `--into=${intoId}`, `--data=${dataPath}`, "--json"]);
  assert.equal(missingFrom.status, 1);
  assert.match(missingFrom.stderr, /Source entry not found/);
});

test("seeded ledger contains real historical families, only registered detectors, and manual entries with null detectors", () => {
  assert.ok(fs.existsSync(SEED_PATH), "data/error-ledger.json must exist");
  const ledger = loadLedger(SEED_PATH);
  assert.equal(ledger.version, 1);
  assert.ok(Array.isArray(ledger.entries));
  // data/error-ledger.json is a live persistent store: seeded families plus any
  // learned/manual entries recorded later. Seed-integrity assertions apply to
  // seeded entries only, so learned entries do not invalidate this test.
  const seededEntries = ledger.entries.filter((e) => e.events.some((ev) => ev.type === "seeded"));
  assert.ok(seededEntries.length >= 5 && seededEntries.length <= 8, `expected ~5-8 seed families, got ${seededEntries.length}`);
  // The live store may have advanced seeded entries to whitelisted after five
  // clean chapter checks; the pristine seed factory below must still start active.
  assert.ok(seededEntries.every((e) => e.occurrences > 0));
  assert.ok(seededEntries.every((e) => e.examples.length >= 1));
  assert.ok(seededEntries.every((e) => e.sources.length >= 1));
  assert.ok(seededEntries.every((e) => e.events.some((ev) => ev.type === "seeded")));
  assert.equal(new Set(seededEntries.map((e) => e.id)).size, seededEntries.length);
  assert.equal(new Set(seededEntries.map((e) => e.key)).size, seededEntries.length);

  const ids = seededEntries.map((e) => e.id);
  for (const required of [
    "source-scaffolding",
    "notation-generic-or-missing",
    "option-truth-key-mismatch",
    "answer-key-defect",
    "missing-precondition-or-boundary-condition",
    "posthoc-reason-mismatch",
    "snapshot-drift",
  ]) {
    assert.ok(ids.includes(required), `missing seed family ${required}`);
  }

  const detectorBacked = seededEntries.filter((e) => e.detector);
  const manual = seededEntries.filter((e) => !e.detector);
  assert.equal(detectorBacked.length, 3);
  assert.equal(manual.length, 4);
  const expectedDetectors = {
    "source-scaffolding": "source_scaffolding",
    "notation-generic-or-missing": "notation_generic_or_missing",
    "option-truth-key-mismatch": "option_truth_key_mismatch",
  };
  for (const e of detectorBacked) {
    assert.ok(DETECTORS[e.detector], `registered detector expected for ${e.id}`);
    assert.equal(e.manual, false, `${e.id} should not be manual`);
    assert.equal(e.detector, expectedDetectors[e.id]);
  }
  for (const e of manual) {
    assert.equal(e.detector, null, `${e.id} must have null detector`);
    assert.equal(e.manual, true, `${e.id} must be flagged manual`);
    assert.match(e.summary, /manual/i);
  }

  // Source references are real repo docs, not invented paths.
  for (const e of seededEntries) {
    for (const src of e.sources) {
      if (/^https?:/.test(src)) continue;
      assert.ok(fs.existsSync(path.join(REPO_ROOT, src)), `${e.id} references missing source file ${src}`);
    }
  }

  // Seed examples are distinct and grounded in the documented historical items.
  const allExamples = seededEntries.flatMap((e) => e.examples);
  assert.equal(new Set(allExamples).size, allExamples.length);
  const byId = new Map(seededEntries.map((e) => [e.id, e]));
  assert.ok(byId.get("source-scaffolding").examples.some((x) => x.includes("c2::qb1::base3::mc") && /supported by the discussion/i.test(x)));
  assert.ok(byId.get("notation-generic-or-missing").examples.some((x) => x.includes("c13::qb3::base1::mc") && /horizontal velocity scale/i.test(x)));
  assert.ok(byId.get("notation-generic-or-missing").examples.some((x) => x.includes("c44::qb2::tf") && /salinity/i.test(x)));
  assert.ok(byId.get("option-truth-key-mismatch").examples.some((x) => x.includes("c16::qb2::base1::mc")));
  assert.ok(byId.get("answer-key-defect").examples.some((x) => x.includes("c108::qb4::tf")));
  assert.ok(byId.get("missing-precondition-or-boundary-condition").examples.some((x) => x.includes("c103::qb2::base1::mc")));
  assert.ok(byId.get("posthoc-reason-mismatch").examples.some((x) => x.includes("c32::qb4::base2::tf")));
  assert.ok(byId.get("snapshot-drift").examples.some((x) => x.includes("c106::qb6::mc")));

  // createSeedLedger / seedEntrySpecs agree with the persisted file.
  const specs = seedEntrySpecs();
  assert.equal(specs.length, seededEntries.length);
  assert.deepEqual(specs.map((s) => s.id), ids);
  const built = createSeedLedger({ now: T0 });
  assert.equal(built.entries.length, seededEntries.length);
  assert.deepEqual(built.entries.map((e) => e.id), ids);
  assert.ok(built.entries.every((e) => e.status === "active" && e.whitelistedAt === null));
  assert.equal(typeof DETECTORS.source_scaffolding.detect, "function");
  assert.equal(typeof DETECTORS.notation_generic_or_missing.detect, "function");
  assert.equal(typeof DETECTORS.option_truth_key_mismatch.detect, "function");
});

test("source-scaffolding helper reports real scaffolding and suppresses only its documented benign shapes", () => {
  assert.deepEqual(detectSourceScaffoldingIssue("Which statements are supported by the discussion?").hit, "supported by the discussion");
  assert.equal(detectSourceScaffoldingIssue("According to the discussion, which is correct?").hit, "According to the discussion");
  assert.equal(detectSourceScaffoldingIssue("The text states that Ek is small.").hit, "The text");
  assert.equal(detectSourceScaffoldingIssue("The source states the result.").hit, "The source states");
  assert.equal(detectSourceScaffoldingIssue("As presented in the introductory discussion, which is correct?").hit, "As presented in the introductory discussion");

  // Benign forms kept by the shared helper's contract / documented cleanup.
  assert.equal(detectSourceScaffoldingIssue("The source term S is placed on the right-hand side."), null);
  assert.equal(detectSourceScaffoldingIssue("Name the four error types by source; read the order off from the source terms."), null);
  assert.equal(detectSourceScaffoldingIssue("Both change little during the passage of a gravity wave."), null);
  assert.equal(detectSourceScaffoldingIssue("Wave energy propagates downward away from the source."), null);
  assert.equal(detectSourceScaffoldingIssue("As discussed for example by Burchard and Deleersnijder (2001), this is robust."), null);
  assert.equal(detectSourceScaffoldingIssue("According to the Lax-Richtmyer equivalence theorem, consistency and stability imply convergence."), null);
});

test("live-data smoke: chapter 2 is clean and chapter 7 detects notation gaps (opt-in via ERROR_LEDGER_LIVE_SMOKE=1)", (t) => {
  if (process.env.ERROR_LEDGER_LIVE_SMOKE !== "1") {
    t.skip("set ERROR_LEDGER_LIVE_SMOKE=1 to run the optional live-dataset smoke test");
    return;
  }
  const questionsPath = path.join(
    "/Users/xsc/d/try/book",
    "Introduction to Geophysical Fluid Dynamics",
    "earth corpus graphy-section-review",
    "step 04-knowledge-questions",
    "section-chunks-review-v2",
    "section-questions.jsonl"
  );
  if (!fs.existsSync(questionsPath)) {
    t.skip("optional live dataset is not present in this environment");
    return;
  }
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dataPath = path.join(dir, "ledger.json");
  fs.copyFileSync(SEED_PATH, dataPath);

  // Chapter 2 (Coriolis Force) was fully repaired; all three detector families stay clean.
  const ch2 = runCli(["check", "--run-id=section-chunks-review-v2", "--chapter=2", `--data=${dataPath}`, "--json"]);
  assert.equal(ch2.status, 0, ch2.stderr);
  const ch2Report = JSON.parse(ch2.stdout);
  assert.equal(ch2Report.chapter, "2");
  assert.ok(ch2Report.scannedItemCount > 0);
  assert.equal(ch2Report.hits.length, 0, JSON.stringify(ch2Report.hits));
  assert.equal(ch2Report.checked.length, 3);
  assert.equal(ch2Report.clean.length, 3);
  assert.equal(ch2Report.whitelistedNow.length, 0);
  assert.equal(ch2Report.manualSkipped.length, 4);
  assert.equal(ch2Report.totals.matchCount, 0);

  // Chapter 7 legacy items have no notation legend on the 24 objective items:
  // the notation family is re-detected (not whitelisted) while manual families are skipped.
  const ch7 = runCli(["check", "--run-id=section-chunks-review-v2", "--chapter=7", `--data=${dataPath}`, "--json"]);
  assert.equal(ch7.status, 0, ch7.stderr);
  const ch7Report = JSON.parse(ch7.stdout);
  assert.equal(ch7Report.chapter, "7");
  const notationHit = ch7Report.hits.find((h) => h.id === "notation-generic-or-missing");
  assert.ok(notationHit, "expected notation-generic-or-missing hit on chapter 7");
  assert.ok(notationHit.matchCount >= 24);
  assert.ok(notationHit.matches.some((m) => m.codes.includes("missing_notation")));
  assert.equal(ch7Report.manualSkipped.length, 4);
  assert.ok(ch7Report.manualSkipped.every((m) => m.manual === true));

  // A real seeding-plus-check round trip never mutates the repository seed file.
  const seedBefore = fs.readFileSync(SEED_PATH, "utf8");
  runCli(["check", "--run-id=section-chunks-review-v2", "--chapter=2", `--data=${dataPath}`, "--json"]);
  assert.equal(fs.readFileSync(SEED_PATH, "utf8"), seedBefore);
});

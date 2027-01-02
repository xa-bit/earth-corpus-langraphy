#!/usr/bin/env node
"use strict";
/**
 * All-cell model-evaluation check (2027-01-02)
 *
 * Extends the prior wrong-answer double insurance to EVERY (question, model) cell:
 *   pass 1 = frozen results.jsonl verdict
 *   pass 2 = independent re-run at temperature 0 for every cell
 *            (prior double-check cover for previously-wrong questions is reused when
 *             still valid; cells of originally-correct questions get a fresh pass 2)
 *   pass 3 = run only where pass 1 and pass 2 disagree; the pass-3 verdict is final
 *
 * Rule: both rounds correct -> correct; both rounds wrong -> wrong;
 *       one correct / one wrong -> third round, whose verdict is final.
 *
 * Writes (in the eval directory, tag default "all-cell-check"):
 *   <tag>-cells.jsonl, <tag>-questions.jsonl, <tag>-summary.json, <tag>.md
 * Progress files: <tag>-retest-progress.jsonl, <tag>-third-progress.jsonl
 * NEVER modifies results.jsonl or summary.json.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { evalSingle, snapshotQuestionFromRow, TRANSIENT_RETRY_POLICY } = require("./evaluate-block-round");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const arg = (n, d = "") => { const hit = process.argv.find((x) => x.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const num = (n, d) => { const v = Number(arg(n, String(d))); return Number.isFinite(v) ? v : d; };
const log = (...a) => console.log(...a);
const now = () => new Date().toISOString();
const uniq = (a) => [...new Set(a)];

async function pool(items, limit, fn) {
  const out = new Array(items.length); let next = 0;
  const worker = async () => { while (true) { const i = next++; if (i >= items.length) return; try { out[i] = await fn(items[i], i); } catch (e) { out[i] = { __error: e }; } } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

function classifyQuestion(modelKeys, cellsByKey) {
  const finalError = modelKeys.filter((k) => cellsByKey[k].finalVerdict === "error");
  const finalWrong = modelKeys.filter((k) => cellsByKey[k].finalVerdict === "wrong");
  const finalCorrect = modelKeys.filter((k) => cellsByKey[k].finalVerdict === "correct");
  const originalWrong = modelKeys.filter((k) => cellsByKey[k].originalVerdict === "wrong");
  const originalNonCorrect = modelKeys.filter((k) => cellsByKey[k].originalVerdict !== "correct");
  const retestWrong = modelKeys.filter((k) => cellsByKey[k].retestVerdict === "wrong");
  const retestError = modelKeys.filter((k) => cellsByKey[k].retestVerdict === "error");
  const thirdRound = modelKeys.filter((k) => cellsByKey[k].thirdRoundUsed);
  const flipped = modelKeys.filter((k) => cellsByKey[k].originalVerdict !== cellsByKey[k].retestVerdict);
  let classification;
  if (finalError.length) classification = "error_unresolved";
  else if (finalWrong.length === modelKeys.length) classification = "both_models_final_wrong_confirmed";
  else if (finalWrong.length > 0) classification = "single_model_final_wrong_cross_model_mixed";
  else if (originalNonCorrect.length) classification = "all_models_final_correct_after_process_review";
  else if (thirdRound.length || flipped.length) classification = "all_models_final_correct_after_retest_check";
  else classification = "all_models_final_correct";
  const bothModelsBothRoundsCorrect = modelKeys.every((k) => cellsByKey[k].originalVerdict === "correct" && cellsByKey[k].retestVerdict === "correct");
  const bothModelsFinalCorrect = finalWrong.length === 0 && finalError.length === 0;
  return {
    classification, finalWrongModels: finalWrong, finalCorrectModels: finalCorrect, finalErrorModels: finalError,
    originalWrongModels: originalWrong, retestWrongModels: retestWrong, retestErrorModels: retestError,
    thirdRoundModels: thirdRound, flippedModels: flipped,
    overturnedModels: modelKeys.filter((k) => cellsByKey[k].originalVerdict === "wrong" && cellsByKey[k].finalVerdict === "correct"),
    newlyWrongModels: modelKeys.filter((k) => cellsByKey[k].originalVerdict === "correct" && cellsByKey[k].finalVerdict === "wrong"),
    thirdDecidedFinalWrongModels: finalWrong.filter((k) => cellsByKey[k].thirdRoundUsed),
    thirdDecidedFinalCorrectModels: finalCorrect.filter((k) => cellsByKey[k].thirdRoundUsed),
    bothModelsBothRoundsCorrect, bothModelsFinalCorrect,
    bothFinalWrong: finalWrong.length === modelKeys.length,
  };
}

async function main() {
  const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
  const evalId = arg("eval-id", "section-ch2-19-benchmark-eval-v11");
  const tag = arg("tag", "all-cell-check");
  const concurrency = Math.max(1, Math.min(8, Math.round(num("concurrency", 6))));
  const temperature = num("temperature", 0);
  const limit = Math.max(0, Math.round(num("limit", 0)) || 0);
  const reuseWrongCheck = arg("reuse-wrong-check", "1") !== "0";
  const invalidate = new Set(arg("invalidate-question-ids", "").split(",").map((x) => x.trim()).filter(Boolean));
  const retryBaseDelayMs = num("retry-base-ms", TRANSIENT_RETRY_POLICY.retryBaseDelayMs);
  const maxRetryDelayMs = num("retry-max-delay-ms", TRANSIENT_RETRY_POLICY.maxRetryDelayMs);
  const transientRetries = Math.round(num("transient-retries", TRANSIENT_RETRY_POLICY.transientRetries));
  const timeoutMs = Math.round(num("timeout-ms", 240000));
  const retries = Math.round(num("generic-retries", TRANSIENT_RETRY_POLICY.retries));

  const evalDir = path.join(outputRoot, BOOK, "earth corpus graphy", "evaluations", evalId);
  const cfg = readJson(path.join(evalDir, "config.json"), null);
  if (!cfg) throw new Error(`eval config missing: ${evalDir}`);
  const rows = readJsonl(path.join(evalDir, "results.jsonl"));
  const modelKeys = (Array.isArray(cfg.models) ? cfg.models : []).map((m) => m.key || m).filter(Boolean);
  const rawModels = new Map(modelKeys.map((k) => { const m = getRawModel(k); if (!m) throw new Error(`model config missing: ${k}`); return [k, { ...m, key: k }]; }));
  const byCell = new Map(rows.map((r) => [`${r.questionId}\u0000${r.modelKey}`, r]));
  let qids = uniq(rows.filter((r) => modelKeys.includes(r.modelKey)).map((r) => r.questionId));
  if (limit) qids = qids.slice(0, limit);

  // Prior wrong-answer double-check (pass 2 for questions wrong in round 1; pass 3 for disagreements).
  const priorPath = path.join(evalDir, "double-check-wrong-answers.jsonl");
  const priorCells = fs.existsSync(priorPath) ? readJsonl(priorPath) : [];
  const priorByKey = new Map(priorCells.map((c) => [`${c.questionId}\u0000${c.modelKey}`, c]));

  const retestProgressPath = path.join(evalDir, `${tag}-retest-progress.jsonl`);
  const thirdProgressPath = path.join(evalDir, `${tag}-third-progress.jsonl`);
  const loadProgress = (p) => {
    const m = new Map();
    if (!fs.existsSync(p)) return m;
    for (const l of readFileLines(p)) { try { const x = JSON.parse(l); if (x && x.questionId && x.modelKey) m.set(`${x.questionId}\u0000${x.modelKey}`, x); } catch { /* ignore partial line */ } }
    return m;
  };
  function readFileLines(p) { try { return fs.readFileSync(p, "utf8").split(/\r?\n/).filter(Boolean); } catch { return []; } }
  const retestProg = loadProgress(retestProgressPath);
  const thirdProg = loadProgress(thirdProgressPath);
  const appendProgress = (p, rec) => fs.appendFileSync(p, JSON.stringify(rec) + "\n");

  const cells = [];
  const tasks = [];
  for (const qid of qids) {
    for (const key of modelKeys) {
      const row = byCell.get(`${qid}\u0000${key}`);
      const originalVerdict = row ? row.verdict : "missing";
      const origAnswer = row ? (row.answerParsed !== undefined ? row.answerParsed : null) : null;
      const invalid = invalidate.has(qid);
      const prior = !invalid && reuseWrongCheck ? priorByKey.get(`${qid}\u0000${key}`) : null;
      const priorValid = Boolean(prior && prior.originalVerdict === originalVerdict && (prior.retestVerdict === "correct" || prior.retestVerdict === "wrong" || prior.retestVerdict === "error"));
      const prog = retestProg.get(`${qid}\u0000${key}`) || null;
      const progValid = Boolean(!invalid && prog && (prog.originalVerdict == null || prog.originalVerdict === originalVerdict) && (prog.retestVerdict === "correct" || prog.retestVerdict === "wrong" || prog.retestVerdict === "error"));
      const cell = { questionId: qid, modelKey: key, sectionKey: row ? row.sectionKey : "", kind: row ? row.kind : "",
        originalVerdict, originalAnswer: origAnswer, originalRowPresent: Boolean(row),
        retestSource: null, retestVerdict: null, retestAnswer: null, retestRaw: null, retestOptionTruth: null,
        retestReasoningConclusion: null, retestConsistencyError: null, retestOptionTruthConsistency: null,
        retestNote: "", retestLatencyMs: null, retestError: null, retestErrorKind: null, retestErrorTransient: null,
        retestAttempts: null, retestTransientRetriesUsed: null,
        thirdSource: null, thirdVerdict: null, thirdAnswer: null, thirdRaw: null, thirdOptionTruth: null,
        thirdReasoningConclusion: null, thirdConsistencyError: null, thirdOptionTruthConsistency: null,
        thirdNote: "", thirdLatencyMs: null, thirdError: null, thirdErrorKind: null, thirdErrorTransient: null,
        thirdAttempts: null, thirdTransientRetriesUsed: null,
      };
      if (priorValid) {
        cell.retestSource = "reused-wrong-answer-double-check";
        for (const k of ["retestVerdict", "retestAnswer", "retestOptionTruth", "retestNote", "retestLatencyMs", "retestError", "retestErrorKind", "retestErrorTransient", "retestAttempts", "retestTransientRetriesUsed"]) cell[k] = prior[k] === undefined ? null : prior[k];
        cell.retestOptionTruth = prior.retestOptionTruth || null;
        if (prior.thirdRoundUsed && prior.thirdVerdict != null) {
          cell.thirdSource = "reused-wrong-answer-double-check";
          for (const k of ["thirdVerdict", "thirdAnswer", "thirdOptionTruth", "thirdNote", "thirdLatencyMs", "thirdError", "thirdErrorKind", "thirdErrorTransient", "thirdAttempts", "thirdTransientRetriesUsed"]) cell[k] = prior[k] === undefined ? null : prior[k];
        }
      } else if (progValid) {
        Object.assign(cell, prog); // progress records are complete retest records
        cell.retestSource = prog.retestSource || "progress-resume";
      } else {
        cell.retestSource = "new";
        tasks.push({ qid, key, row });
      }
      cells.push(cell);
    }
  }
  log(`all-cell check ${evalId}: ${qids.length} questions × ${modelKeys.length} models = ${cells.length} cells; new pass2 calls=${tasks.length}`);

  // ---- Pass 2 for cells not covered by prior wrong-answer double-check / progress ----
  const retestOpts = { temperature, retries, transientRetries, retryBaseDelayMs, maxRetryDelayMs, timeoutMs };
  let done = 0;
  const retestResults = await pool(tasks, concurrency, async (task) => {
    const { qid, key, row } = task;
    if (!row) return { questionId: qid, modelKey: key, retestSource: "new", retestVerdict: "error", retestError: "result row missing", retestErrorKind: "missing_row", retestAnswer: null, retestRaw: null, retestNote: "result row missing", retestAttempts: 0 };
    const q = snapshotQuestionFromRow(row);
    let r;
    try {
      r = await evalSingle(rawModels.get(key), q, retestOpts);
    } catch (e) {
      r = { raw: "", answerParsed: null, verdict: "error", score: 0, note: String(e.message || e).slice(0, 300), error: String(e.message || e).slice(0, 300), errorKind: "unexpected", errorTransient: false, attempts: 1, transientRetriesUsed: 0, latencyMs: 0 };
    }
    done++;
    if (done % 20 === 0 || done >= tasks.length) log(`  pass2 ${done}/${tasks.length}`);
    return {
      questionId: qid, modelKey: key, retestSource: "new",
      retestVerdict: r.verdict, retestAnswer: r.answerParsed === undefined ? null : r.answerParsed,
      retestRaw: r.raw || null, retestOptionTruth: r.optionTruth || null,
      retestReasoningConclusion: r.reasoningConclusion === undefined ? null : r.reasoningConclusion,
      retestConsistencyError: r.consistencyError || null, retestOptionTruthConsistency: r.optionTruthConsistency === undefined ? null : r.optionTruthConsistency,
      retestNote: r.note || "", retestLatencyMs: r.latencyMs == null ? null : r.latencyMs,
      retestError: r.verdict === "error" ? (r.error || r.note || null) : null,
      retestErrorKind: r.verdict === "error" ? (r.errorKind || "unknown") : null,
      retestErrorTransient: r.verdict === "error" ? Boolean(r.errorTransient) : null,
      retestAttempts: r.attempts == null ? 1 : r.attempts,
      retestTransientRetriesUsed: r.transientRetriesUsed == null ? 0 : r.transientRetriesUsed,
    };
  });
  // Guard: a task error must not leave a null cell.
  for (let i = 0; i < tasks.length; i++) {
    const rr = retestResults[i]; const cell = cells.find((c) => c.questionId === tasks[i].qid && c.modelKey === tasks[i].key);
    if (!rr || rr.__error) {
      const msg = rr && rr.__error ? String(rr.__error.message || rr.__error).slice(0, 300) : "unexpected pass2 worker failure";
      Object.assign(cell, { retestSource: "new", retestVerdict: "error", retestError: msg, retestErrorKind: "unexpected", retestNote: msg, retestAttempts: 1, retestLatencyMs: 0 });
    } else {
      const progRec = { ...rr, originalVerdict: cell.originalVerdict };
      Object.assign(cell, rr);
      appendProgress(retestProgressPath, progRec);
      retestProg.set(`${rr.questionId}\u0000${rr.modelKey}`, progRec);
    }
  }

  // ---- Pass 3: every cell where original and retest disagree ----
  const thirdTasks = [];
  for (const cell of cells) {
    if (cell.originalVerdict !== cell.retestVerdict) {
      const key = `${cell.questionId}\u0000${cell.modelKey}`;
      const prog = thirdProg.get(key);
      const haveReuse = cell.thirdVerdict != null;
      if (haveReuse) continue;
      if (prog && prog.thirdRoundBase && prog.thirdRoundBase === `${cell.originalVerdict}>${cell.retestVerdict}` && prog.thirdVerdict != null) {
        Object.assign(cell, prog); cell.thirdSource = prog.thirdSource || "progress-resume"; continue;
      }
      thirdTasks.push(cell);
    }
  }
  log(`pass3: ${thirdTasks.length} new disagreement cell(s) to run (already available: ${cells.filter((c) => c.originalVerdict !== c.retestVerdict && c.thirdVerdict != null).length})`);
  let done3 = 0;
  const thirdResults = await pool(thirdTasks, concurrency, async (cell) => {
    const row = byCell.get(`${cell.questionId}\u0000${cell.modelKey}`);
    if (!row) return { questionId: cell.questionId, modelKey: cell.modelKey, thirdSource: "new", thirdVerdict: "error", thirdError: "result row missing", thirdErrorKind: "missing_row", thirdNote: "third-round error: result row missing", thirdAttempts: 0 };
    const q = snapshotQuestionFromRow(row);
    let r;
    try { r = await evalSingle(rawModels.get(cell.modelKey), q, retestOpts); }
    catch (e) { r = { raw: "", answerParsed: null, verdict: "error", score: 0, note: String(e.message || e).slice(0, 300), error: String(e.message || e).slice(0, 300), errorKind: "unexpected", errorTransient: false, attempts: 1, transientRetriesUsed: 0, latencyMs: 0 }; }
    done3++;
    if (done3 % 10 === 0 || done3 >= thirdTasks.length) log(`  pass3 ${done3}/${thirdTasks.length}`);
    return {
      questionId: cell.questionId, modelKey: cell.modelKey, thirdSource: "new",
      thirdVerdict: r.verdict, thirdAnswer: r.answerParsed === undefined ? null : r.answerParsed,
      thirdRaw: r.raw || null, thirdOptionTruth: r.optionTruth || null,
      thirdReasoningConclusion: r.reasoningConclusion === undefined ? null : r.reasoningConclusion,
      thirdConsistencyError: r.consistencyError || null, thirdOptionTruthConsistency: r.optionTruthConsistency === undefined ? null : r.optionTruthConsistency,
      thirdNote: r.note || "", thirdLatencyMs: r.latencyMs == null ? null : r.latencyMs,
      thirdError: r.verdict === "error" ? (r.error || r.note || null) : null,
      thirdErrorKind: r.verdict === "error" ? (r.errorKind || "unknown") : null,
      thirdErrorTransient: r.verdict === "error" ? Boolean(r.errorTransient) : null,
      thirdAttempts: r.attempts == null ? 1 : r.attempts,
      thirdTransientRetriesUsed: r.transientRetriesUsed == null ? 0 : r.transientRetriesUsed,
    };
  });
  for (let i = 0; i < thirdTasks.length; i++) {
    const target = thirdTasks[i]; const rr = thirdResults[i];
    if (!rr || rr.__error) {
      const msg = rr && rr.__error ? String(rr.__error.message || rr.__error).slice(0, 300) : "unexpected pass3 worker failure";
      Object.assign(target, { thirdSource: "new", thirdVerdict: "error", thirdError: msg, thirdErrorKind: "unexpected", thirdNote: msg, thirdAttempts: 1, thirdLatencyMs: 0 });
    } else {
      Object.assign(target, rr);
      const rec = { ...rr, thirdRoundBase: `${target.originalVerdict}>${target.retestVerdict}` };
      appendProgress(thirdProgressPath, rec);
      thirdProg.set(`${rr.questionId}\u0000${rr.modelKey}`, rec);
    }
  }

  // ---- Decide final verdicts ----
  for (const cell of cells) {
    cell.thirdRoundUsed = cell.originalVerdict !== cell.retestVerdict;
    if (cell.thirdRoundUsed) {
      cell.finalVerdict = cell.thirdVerdict == null ? "error" : cell.thirdVerdict;
      cell.finalSource = "third-round";
      cell.finalAnswer = cell.thirdAnswer;
      cell.finalOptionTruth = cell.thirdOptionTruth;
      cell.finalRaw = cell.thirdRaw;
    } else {
      cell.finalVerdict = cell.originalVerdict;
      cell.finalSource = "original+retest-agree";
      cell.finalAnswer = cell.originalAnswer;
      cell.finalOptionTruth = null;
      cell.finalRaw = null;
    }
    cell.bothPassesCorrect = cell.originalVerdict === "correct" && cell.retestVerdict === "correct";
    cell.bothPassesWrong = cell.originalVerdict === "wrong" && cell.retestVerdict === "wrong";
    cell.retestFlip = cell.originalVerdict !== cell.retestVerdict;
    cell.overturned = cell.originalVerdict === "wrong" && cell.finalVerdict === "correct";
    cell.newlyWrong = cell.originalVerdict === "correct" && cell.finalVerdict === "wrong";
    cell.finalCorrect = cell.finalVerdict === "correct";
    cell.finalWrong = cell.finalVerdict === "wrong";
    cell.finalError = cell.finalVerdict === "error";
  }

  // ---- Question aggregation ----
  const qGroups = new Map();
  for (const c of cells) { if (!qGroups.has(c.questionId)) qGroups.set(c.questionId, []); qGroups.get(c.questionId).push(c); }
  const questions = [];
  for (const [qid, cs] of qGroups) {
    const byKey = Object.fromEntries(cs.map((c) => [c.modelKey, c]));
    const cls = classifyQuestion(modelKeys, byKey);
    const first = cs[0];
    questions.push({
      questionId: qid, sectionKey: first.sectionKey, kind: first.kind, short: qid.split("::").slice(-4).join("::"),
      originalVerdicts: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].originalVerdict])),
      retestVerdicts: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].retestVerdict])),
      thirdVerdicts: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].thirdVerdict])),
      finalVerdicts: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].finalVerdict])),
      originalAnswers: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].originalAnswer])),
      retestAnswers: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].retestAnswer])),
      thirdAnswers: Object.fromEntries(modelKeys.map((k) => [k, byKey[k].thirdAnswer])),
      ...cls,
    });
  }

  // ---- Summaries ----
  const byModel = {};
  for (const k of modelKeys) {
    const cs = cells.filter((c) => c.modelKey === k);
    const count = (p) => cs.filter(p).length;
    const origCorrect = count((c) => c.originalVerdict === "correct");
    const origWrong = count((c) => c.originalVerdict === "wrong");
    const origError = count((c) => c.originalVerdict === "error");
    const finalCorrect = count((c) => c.finalVerdict === "correct");
    const finalWrong = count((c) => c.finalVerdict === "wrong");
    const finalError = count((c) => c.finalVerdict === "error");
    const scoredFinal = finalCorrect + finalWrong;
    byModel[k] = {
      total: cs.length,
      originalCorrect: origCorrect, originalWrong: origWrong, originalError: origError,
      originalAccuracy: cs.length ? Math.round((origCorrect / cs.length) * 1000) / 10 : null,
      retestCorrect: count((c) => c.retestVerdict === "correct"), retestWrong: count((c) => c.retestVerdict === "wrong"), retestError: count((c) => c.retestVerdict === "error"),
      thirdRoundCells: count((c) => c.thirdRoundUsed), thirdCorrect: count((c) => c.thirdRoundUsed && c.thirdVerdict === "correct"), thirdWrong: count((c) => c.thirdRoundUsed && c.thirdVerdict === "wrong"), thirdError: count((c) => c.thirdRoundUsed && c.thirdVerdict === "error"),
      finalCorrect, finalWrong, finalError,
      finalAccuracy: scoredFinal ? Math.round((finalCorrect / scoredFinal) * 1000) / 10 : null,
      bothPassesCorrect: count((c) => c.bothPassesCorrect),
      bothPassesWrong: count((c) => c.bothPassesWrong),
      originalCorrectRetestWrong: count((c) => c.originalVerdict === "correct" && c.retestVerdict === "wrong"),
      originalWrongRetestCorrect: count((c) => c.originalVerdict === "wrong" && c.retestVerdict === "correct"),
      originalCorrectRetestError: count((c) => c.originalVerdict === "correct" && c.retestVerdict === "error"),
      originalWrongRetestError: count((c) => c.originalVerdict === "wrong" && c.retestVerdict === "error"),
      retestFlipCells: count((c) => c.retestFlip),
      overturnedCells: count((c) => c.overturned),
      newlyWrongCells: count((c) => c.newlyWrong),
      finalCorrectAgreementCells: count((c) => c.finalVerdict === "correct" && c.finalSource === "original+retest-agree"),
      finalWrongAgreementCells: count((c) => c.finalVerdict === "wrong" && c.finalSource === "original+retest-agree"),
      finalCorrectThirdCells: count((c) => c.finalVerdict === "correct" && c.finalSource === "third-round"),
      finalWrongThirdCells: count((c) => c.finalVerdict === "wrong" && c.finalSource === "third-round"),
      thirdDecidedFinalCorrect: count((c) => c.thirdRoundUsed && c.finalVerdict === "correct"),
      thirdDecidedFinalWrong: count((c) => c.thirdRoundUsed && c.finalVerdict === "wrong"),
    };
  }
  const cellAgg = {
    total: cells.length,
    originalCorrect: cells.filter((c) => c.originalVerdict === "correct").length,
    originalWrong: cells.filter((c) => c.originalVerdict === "wrong").length,
    originalError: cells.filter((c) => c.originalVerdict === "error").length,
    retestCorrect: cells.filter((c) => c.retestVerdict === "correct").length,
    retestWrong: cells.filter((c) => c.retestVerdict === "wrong").length,
    retestError: cells.filter((c) => c.retestVerdict === "error").length,
    thirdRoundCells: cells.filter((c) => c.thirdRoundUsed).length,
    thirdCorrect: cells.filter((c) => c.thirdRoundUsed && c.thirdVerdict === "correct").length,
    thirdWrong: cells.filter((c) => c.thirdRoundUsed && c.thirdVerdict === "wrong").length,
    thirdError: cells.filter((c) => c.thirdRoundUsed && c.thirdVerdict === "error").length,
    finalCorrect: cells.filter((c) => c.finalVerdict === "correct").length,
    finalWrong: cells.filter((c) => c.finalVerdict === "wrong").length,
    finalError: cells.filter((c) => c.finalVerdict === "error").length,
    bothPassesCorrect: cells.filter((c) => c.bothPassesCorrect).length,
    bothPassesWrong: cells.filter((c) => c.bothPassesWrong).length,
    retestFlipCells: cells.filter((c) => c.retestFlip).length,
    originalCorrectRetestWrong: cells.filter((c) => c.originalVerdict === "correct" && c.retestVerdict === "wrong").length,
    originalWrongRetestCorrect: cells.filter((c) => c.originalVerdict === "wrong" && c.retestVerdict === "correct").length,
    overturnedCells: cells.filter((c) => c.overturned).length,
    newlyWrongCells: cells.filter((c) => c.newlyWrong).length,
    retestReusedCells: cells.filter((c) => c.retestSource === "reused-wrong-answer-double-check").length,
    retestNewCells: cells.filter((c) => c.retestSource === "new").length,
  };
  const qClass = {};
  for (const q of questions) qClass[q.classification] = (qClass[q.classification] || 0) + 1;
  const summary = {
    schemaVersion: "all-cell-model-check-v1",
    evalId, tag, generatedAt: now(), temperature, modelKeys,
    rule: "pass1=original verdict; pass2=independent rerun at temperature 0 for every cell; if pass1==pass2 final=pass1; else pass3 runs and its verdict is final. Both rounds correct -> correct; both wrong -> wrong; one correct/one wrong -> pass3.",
    totalQuestions: qids.length, totalCells: cells.length,
    priorWrongCheckReuse: {
      enabled: reuseWrongCheck, invalidatedQuestionIds: [...invalidate],
      reusedRetestCells: cellAgg.retestReusedCells, newRetestCells: cellAgg.retestNewCells,
      note: "Cells covered by the earlier wrong-answer double-check (questions wrong for at least one model, both models retested) are reused when the question snapshot is unchanged; cells of questions correct for both models and invalidated questions get a fresh pass 2.",
    },
    byModel, cells: cellAgg, questions: { total: questions.length, byClassification: qClass },
    bothModelsBothRoundsCorrectQuestions: questions.filter((q) => q.bothModelsBothRoundsCorrect).length,
    bothModelsFinalCorrectQuestions: questions.filter((q) => q.bothModelsFinalCorrect).length,
    bothModelsFinalWrongQuestions: questions.filter((q) => q.classification === "both_models_final_wrong_confirmed").length,
    singleModelFinalWrongQuestions: questions.filter((q) => q.classification === "single_model_final_wrong_cross_model_mixed").length,
    allModelsFinalCorrectQuestions: questions.filter((q) => q.finalWrongModels.length === 0 && q.finalErrorModels.length === 0).length,
    allModelsFinalCorrectStableQuestions: questions.filter((q) => q.classification === "all_models_final_correct").length,
    allModelsFinalCorrectAfterRetestCheckQuestions: questions.filter((q) => q.classification === "all_models_final_correct_after_retest_check").length,
    allModelsFinalCorrectAfterProcessReviewQuestions: questions.filter((q) => q.classification === "all_models_final_correct_after_process_review").length,
    processReviewQuestionIds: questions.filter((q) => q.classification === "all_models_final_correct_after_process_review" || q.overturnedModels.length || q.newlyWrongModels.length).map((q) => q.questionId),
    bothModelsFinalWrongQuestionIds: questions.filter((q) => q.classification === "both_models_final_wrong_confirmed").map((q) => q.questionId),
    singleModelFinalWrongQuestionIds: questions.filter((q) => q.classification === "single_model_final_wrong_cross_model_mixed").map((q) => q.questionId),
    bothModelsBothRoundsCorrectQuestionIds: questions.filter((q) => q.bothModelsBothRoundsCorrect).map((q) => q.questionId),
    thirdRoundQuestionIds: questions.filter((q) => q.thirdRoundModels.length).map((q) => q.questionId),
    retestFlipQuestionIds: questions.filter((q) => q.flippedModels.length).map((q) => q.questionId),
    errorQuestionIds: questions.filter((q) => q.classification === "error_unresolved").map((q) => q.questionId),
    thirdRoundTransitionCounts: (() => { const m = new Map(); for (const c of cells.filter((x) => x.thirdRoundUsed)) { const k = `${c.originalVerdict} → ${c.retestVerdict} → ${c.thirdVerdict == null ? "missing" : c.thirdVerdict}`; m.set(k, (m.get(k) || 0) + 1); } return Object.fromEntries(m); })(),
  };

  writeJsonlAtomic(path.join(evalDir, `${tag}-cells.jsonl`), cells);
  writeJsonlAtomic(path.join(evalDir, `${tag}-questions.jsonl`), questions);
  writeJson(path.join(evalDir, `${tag}-summary.json`), summary);

  // Markdown report
  const L = [];
  L.push(`# All-cell model evaluation check — ${evalId}`, "");
  L.push(`Generated ${summary.generatedAt} · temperature ${temperature} · models ${modelKeys.join(", ")} · ${summary.totalQuestions} questions × ${modelKeys.length} = ${summary.totalCells} cells`, "");
  L.push("## Rule", "");
  L.push("- **Pass 1 (original)**: verdict frozen in `results.jsonl`.");
  L.push("- **Pass 2 (retest)**: every cell, including originally-correct questions, gets an independent temperature-0 run (existing wrong-answer double-check retests reused; cells of questions originally correct for both models and invalidated questions run fresh).");
  L.push("- **Pass 3 (tie-break)**: every cell where pass 1 and pass 2 disagree (correct↔wrong or error) gets a third run; the **third-round verdict is final**.");
  L.push("- **Verdict rule**: both rounds correct → correct; both rounds wrong → wrong; one correct / one wrong → pass 3 final.", "");
  L.push("## Overall", "", "| metric | cells |", "|---|---:|");
  for (const k of ["originalCorrect", "originalWrong", "originalError", "retestCorrect", "retestWrong", "retestError", "thirdRoundCells", "thirdCorrect", "thirdWrong", "thirdError", "finalCorrect", "finalWrong", "finalError", "bothPassesCorrect", "bothPassesWrong", "originalCorrectRetestWrong", "originalWrongRetestCorrect", "overturnedCells", "newlyWrongCells", "retestReusedCells", "retestNewCells"]) L.push(`| ${k} | ${cellAgg[k]} |`);
  L.push("", "## By model", "", "| model | original correct | original wrong | original err | original acc | final correct | final wrong | final err | final acc | both correct | both wrong | orig correct→retest wrong | orig wrong→retest correct | third cells | overturned | newly wrong |", "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
  for (const k of modelKeys) { const b = byModel[k]; L.push(`| ${k} | ${b.originalCorrect} | ${b.originalWrong} | ${b.originalError} | ${b.originalAccuracy}% | ${b.finalCorrect} | ${b.finalWrong} | ${b.finalError} | ${b.finalAccuracy}% | ${b.bothPassesCorrect} | ${b.bothPassesWrong} | ${b.originalCorrectRetestWrong} | ${b.originalWrongRetestCorrect} | ${b.thirdRoundCells} | ${b.overturnedCells} | ${b.newlyWrongCells} |`); }
  L.push("", "## Question classes", "");
  for (const [k, v] of Object.entries(qClass)) L.push(`- \`${k}\`: ${v}`);
  L.push("", `- both models both rounds correct: ${summary.bothModelsBothRoundsCorrectQuestions}`);
  L.push(`- both models final correct: ${summary.bothModelsFinalCorrectQuestions}`);
  L.push(`- all models final correct: ${summary.allModelsFinalCorrectQuestions}`);
  L.push(`- both models final wrong: ${summary.bothModelsFinalWrongQuestions}`);
  L.push(`- single model final wrong (cross-model mixed): ${summary.singleModelFinalWrongQuestions}`);
  L.push(`- third-round questions: ${summary.thirdRoundQuestionIds.length}`, "");
  L.push("## Third-round transitions", "", "| original → retest → third | cells |", "|---|---:|");
  for (const [k, v] of Object.entries(summary.thirdRoundTransitionCounts)) L.push(`| ${k} | ${v} |`);
  L.push("");
  fs.writeFileSync(path.join(evalDir, `${tag}.md`), L.join("\n"), "utf8");
  log(`all-cell check done: ${evalId} cells=${cells.length} finalCorrect=${cellAgg.finalCorrect} finalWrong=${cellAgg.finalWrong} finalError=${cellAgg.finalError} third=${cellAgg.thirdRoundCells}`);
  console.log(JSON.stringify({ ok: true, evalId, tag, totalQuestions: qids.length, totalCells: cells.length, byModel, cells: cellAgg, questionClasses: qClass }, null, 2));
}

if (require.main === module) main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

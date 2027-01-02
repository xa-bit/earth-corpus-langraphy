const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  snapshotQuestionFromRow, answerPrompt, scoreAnswer, expectedKey,
  evalSingle, classifyLlmError, withTransientRetries,
  resolveCellDecision, classifyDoubleCheckQuestion, buildDoubleCheckSummary,
  buildDoubleCheckManifestRecord, runWrongAnswerDoubleCheck,
} = require("../../scripts/evaluate-block-round");

test("double-check snapshot rebuilds TF prompt/key from the frozen result row, not current source", () => {
  const row = {
    questionId: "book::c1::q1::tf", kind: "trueFalse",
    question: "Determine whether the following statement is true or false: The frozen notation says $U$ is the absolute velocity.",
    options: [], assumptions: ["Frozen assumption."], notation: "**Notation**\n- $U$ — absolute velocity\n\n**Assumptions**\n- Frozen assumption.", referenceAnswer: "True.",
    expectedKey: true,
  };
  const q = snapshotQuestionFromRow(row);
  assert.equal(q.statement, "The frozen notation says $U$ is the absolute velocity.");
  assert.equal(q.expectedAnswer, true);
  const prompt = answerPrompt(q);
  assert.match(prompt, /The frozen notation says \$U\$ is the absolute velocity\./);
  assert.match(prompt, /\$U\$ — absolute velocity/);
  assert.match(prompt, /Frozen assumption\./);
  assert.equal(scoreAnswer(q, true).verdict, "correct");
  assert.equal(scoreAnswer(q, false).verdict, "wrong");
});

test("double-check snapshot keeps the original key and notation for choice items", () => {
  const row = {
    questionId: "book::c1::q2::mc", kind: "multiChoice", question: "Choose correct statements.",
    options: [{ label: "A", text: "a" }, { label: "B", text: "b" }, { label: "C", text: "c" }, { label: "D", text: "d" }],
    assumptions: [], notation: "old notation snapshot", referenceAnswer: "Answer: A, C. because...", expectedKey: ["A", "C"],
  };
  const q = snapshotQuestionFromRow(row);
  assert.deepEqual(expectedKey(q), ["A", "C"]);
  assert.equal(q.notation, "old notation snapshot");
  assert.match(answerPrompt(q), /old notation snapshot/);
  assert.equal(scoreAnswer(q, ["A", "C"]).verdict, "correct");
  assert.equal(scoreAnswer(q, ["C"]).verdict, "wrong");
});

// ---------------------------------------------------------------------------
// Transient LLM error handling
// ---------------------------------------------------------------------------
test("classifyLlmError separates transient connection failures from permanent errors", () => {
  const cases = [
    [new Error("LLM 调用失败 (deepseek-v4.1-flash): HTTP 429: GoUsageLimitError"), true, "http_429"],
    [new Error("HTTP 503: service unavailable"), true, "http_5xx"],
    [new Error("LLM 调用失败 (qwen4): fetch failed"), true, "network"],
    [new Error("LLM 调用失败 (qwen4): ECONNRESET"), true, "network"],
    [new Error("LLM 调用失败 (deepseek): This operation was aborted"), true, "timeout"],
    [new Error("LLM 调用失败 (qwen4): 空响应: "), true, "empty_response"],
    [new Error("HTTP 400: invalid request"), false, "http_4xx"],
    [new Error("HTTP 401: Invalid credential"), false, "http_4xx"],
    [new Error("model config missing: foo"), false, "unknown"],
  ];
  for (const [err, transient, kind] of cases) {
    const info = classifyLlmError(err);
    assert.equal(info.transient, transient, err.message);
    assert.equal(info.kind, kind, err.message);
  }
  assert.equal(classifyLlmError(Object.assign(new Error("request failed"), { status: 502 })).kind, "http_5xx");
  assert.equal(classifyLlmError(Object.assign(new Error("socket reset"), { code: "ECONNRESET" })).kind, "network");
});

test("withTransientRetries uses exponential backoff, stops on non-transient errors, and is bounded", async () => {
  const delays = [];
  let calls = 0;
  const recovered = await withTransientRetries(async () => {
    calls++;
    if (calls < 4) throw new Error("HTTP 429: rate limited");
    return "ok";
  }, { transientRetries: 3, retryBaseDelayMs: 100, maxRetryDelayMs: 500, sleepFn: async (ms) => delays.push(ms) });
  assert.equal(recovered.ok, true);
  assert.equal(recovered.value, "ok");
  assert.equal(recovered.attempts, 4);
  assert.deepEqual(delays, [100, 200, 400], "exponential backoff 1x, 2x, 4x");

  const delays2 = [];
  let calls2 = 0;
  const exhausted = await withTransientRetries(async () => {
    calls2++;
    throw new Error("HTTP 503: service unavailable");
  }, { transientRetries: 2, retryBaseDelayMs: 10, maxRetryDelayMs: 15, sleepFn: async (ms) => delays2.push(ms) });
  assert.equal(exhausted.ok, false);
  assert.equal(exhausted.attempts, 3);
  assert.equal(exhausted.errorInfo.kind, "http_5xx");
  assert.deepEqual(delays2, [10, 15], "backoff is capped at maxRetryDelayMs");

  let calls3 = 0;
  const permanent = await withTransientRetries(async () => {
    calls3++;
    throw new Error("HTTP 401: Invalid credential");
  }, { transientRetries: 2, retryBaseDelayMs: 10, sleepFn: async () => { throw new Error("must not sleep for a non-transient error"); } });
  assert.equal(permanent.ok, false);
  assert.equal(calls3, 1);
  assert.equal(permanent.errorInfo.kind, "http_4xx");
});

test("evalSingle retries transient/empty failures with backoff and returns error (never wrong) when bounded retries fail", async () => {
  const q = snapshotQuestionFromRow({
    questionId: "book::c1::q9::tf", kind: "trueFalse",
    question: "Determine whether the following statement is true or false: Retry handling works.",
    options: [], assumptions: [], notation: "", expectedKey: true,
  });
  const model = { key: "fake", provider: "fake", transport: "http", endpoint: "http://127.0.0.1:9", modelId: "fake", modelName: "fake" };
  const okJson = JSON.stringify({ reasoning: "test", conclusion: true, answer: true });

  // transient 429 + network failure, then success
  let calls = 0;
  const delays = [];
  const recovered = await evalSingle(model, q, {
    temperature: 0, transientRetries: 2, retryBaseDelayMs: 25,
    sleepFn: async (ms) => delays.push(ms),
    chatFn: async () => {
      calls++;
      if (calls === 1) throw new Error("LLM 调用失败 (fake): HTTP 429: rate limited");
      if (calls === 2) throw new Error("LLM 调用失败 (fake): fetch failed");
      return okJson;
    },
  });
  assert.equal(recovered.verdict, "correct");
  assert.equal(calls, 3);
  assert.equal(recovered.attempts, 3);
  assert.equal(recovered.transientRetriesUsed, 2);
  assert.deepEqual(delays, [25, 50]);

  // empty response is transient too
  let emptyCalls = 0;
  const emptyRecovered = await evalSingle(model, q, {
    transientRetries: 1, retryBaseDelayMs: 0,
    chatFn: async () => { emptyCalls++; return emptyCalls === 1 ? "   " : okJson; },
  });
  assert.equal(emptyRecovered.verdict, "correct");
  assert.equal(emptyCalls, 2);

  // persistent transient failure -> error bucket, never wrong
  let failCalls = 0;
  const persistent = await evalSingle(model, q, {
    transientRetries: 2, retryBaseDelayMs: 0,
    chatFn: async () => { failCalls++; throw new Error("LLM 调用失败 (fake): HTTP 503: service unavailable"); },
  });
  assert.equal(failCalls, 3, "bounded: 1 initial + 2 extra retries");
  assert.equal(persistent.verdict, "error");
  assert.notEqual(persistent.verdict, "wrong");
  assert.equal(persistent.answerParsed, null);
  assert.equal(persistent.errorKind, "http_5xx");
  assert.equal(persistent.attempts, 3);

  // non-transient failure is not retried
  let authCalls = 0;
  const permanent = await evalSingle(model, q, {
    transientRetries: 2, retryBaseDelayMs: 0,
    chatFn: async () => { authCalls++; throw new Error("LLM 调用失败 (fake): HTTP 401: Invalid credential"); },
  });
  assert.equal(authCalls, 1);
  assert.equal(permanent.verdict, "error");
  assert.equal(permanent.errorKind, "http_4xx");
});

// ---------------------------------------------------------------------------
// Third-round decision / final classification
// ---------------------------------------------------------------------------
test("third-round decision makes the third verdict final only when original and retest disagree", () => {
  const agreed = resolveCellDecision("wrong", "wrong", null);
  assert.equal(agreed.thirdRoundUsed, false);
  assert.equal(agreed.finalVerdict, "wrong");
  assert.equal(agreed.finalSource, "original+retest-agree");
  assert.equal(agreed.sameModelDoubleWrong, true);
  assert.equal(agreed.sameModelFinalWrong, true);
  assert.equal(agreed.outcome, "same_model_double_wrong");

  const thirdWins = resolveCellDecision("wrong", "correct", "wrong");
  assert.equal(thirdWins.thirdRoundUsed, true);
  assert.equal(thirdWins.finalVerdict, "wrong");
  assert.equal(thirdWins.finalSource, "third-round");
  assert.equal(thirdWins.sameModelFinalWrong, true);
  assert.equal(thirdWins.thirdRoundValidFlip, true);
  assert.equal(thirdWins.thirdRoundRestoredOriginal, true);
  assert.equal(thirdWins.outcome, "same_model_final_wrong_third_round");

  const overturned = resolveCellDecision("wrong", "correct", "correct");
  assert.equal(overturned.finalVerdict, "correct");
  assert.equal(overturned.finalSource, "third-round");
  assert.equal(overturned.overturned, true);
  assert.equal(overturned.sameModelFinalWrong, false);
  assert.equal(overturned.outcome, "overturned");

  const retestErrorResolved = resolveCellDecision("wrong", "error", "correct");
  assert.equal(retestErrorResolved.thirdRoundUsed, true);
  assert.equal(retestErrorResolved.finalVerdict, "correct");
  assert.equal(retestErrorResolved.overturned, true);

  const retestErrorUnresolved = resolveCellDecision("wrong", "error", "error");
  assert.equal(retestErrorUnresolved.thirdRoundUsed, true);
  assert.equal(retestErrorUnresolved.finalVerdict, "error");
  assert.equal(retestErrorUnresolved.finalError, true);
  assert.equal(retestErrorUnresolved.sameModelFinalWrong, false);
  assert.equal(retestErrorUnresolved.outcome, "error_unresolved");

  const newlyWrong = resolveCellDecision("correct", "wrong", "wrong");
  assert.equal(newlyWrong.finalVerdict, "wrong");
  assert.equal(newlyWrong.newlyWrong, true);
  assert.equal(newlyWrong.outcome, "newly_wrong_third_round");

  const restored = resolveCellDecision("correct", "wrong", "correct");
  assert.equal(restored.finalVerdict, "correct");
  assert.equal(restored.outcome, "restored_correct_third_round");

  const agreedCorrect = resolveCellDecision("correct", "correct", null);
  assert.equal(agreedCorrect.thirdRoundUsed, false);
  assert.equal(agreedCorrect.finalVerdict, "correct");
  assert.equal(agreedCorrect.finalSource, "original+retest-agree");
  assert.equal(agreedCorrect.outcome, "final_correct_agreement");
});

test("question classification is computed from final verdicts, not from the two-pass flip", () => {
  const both = classifyDoubleCheckQuestion(
    ["a", "b"],
    { a: "wrong", b: "wrong" }, { a: "wrong", b: "correct" }, { b: "wrong" }
  );
  assert.equal(both.classification, "both_models_final_wrong_confirmed");
  assert.equal(both.bothFinalWrong, true);
  assert.deepEqual(both.finalWrongModels, ["a", "b"]);
  assert.deepEqual(both.thirdRoundDecidedFinalWrongModels, ["b"]);

  const mixed = classifyDoubleCheckQuestion(
    ["a", "b"],
    { a: "wrong", b: "wrong" }, { a: "correct", b: "correct" }, { a: "wrong", b: "correct" }
  );
  assert.equal(mixed.classification, "single_model_final_wrong_cross_model_mixed");
  assert.deepEqual(mixed.finalWrongModels, ["a"]);
  assert.deepEqual(mixed.overturnedModels, ["b"]);
  assert.deepEqual(mixed.thirdRoundDecidedFinalWrongModels, ["a"]);

  const overturned = classifyDoubleCheckQuestion(
    ["a", "b"],
    { a: "wrong", b: "correct" }, { a: "correct", b: "correct" }, { a: "correct" }
  );
  assert.equal(overturned.classification, "process_review_overturned");
  assert.deepEqual(overturned.overturnedModels, ["a"]);
  assert.equal(overturned.thirdRoundUsed, true);

  const errored = classifyDoubleCheckQuestion(
    ["a", "b"],
    { a: "wrong", b: "correct" }, { a: "error", b: "correct" }, { a: "error" }
  );
  assert.equal(errored.classification, "error_unresolved");
  assert.deepEqual(errored.finalErrorModels, ["a"]);
  assert.equal(errored.finalWrongModels.length, 0);
});

// Synthetic aggregate fixture: 5 questions exercising every final outcome.
function syntheticDoubleCheck() {
  const keys = ["a", "b"];
  const spec = [
    ["q1", { a: "wrong", b: "wrong" }, { a: "wrong", b: "wrong" }, {}],
    ["q2", { a: "wrong", b: "wrong" }, { a: "correct", b: "correct" }, { a: "wrong", b: "correct" }],
    ["q3", { a: "wrong", b: "correct" }, { a: "error", b: "correct" }, { a: "error" }],
    ["q4", { a: "wrong", b: "wrong" }, { a: "correct", b: "correct" }, { a: "correct", b: "correct" }],
    ["q5", { a: "correct", b: "wrong" }, { a: "wrong", b: "wrong" }, { a: "wrong" }],
  ];
  const cells = [];
  const questions = [];
  for (const [qid, orig, retest, third] of spec) {
    const qc = classifyDoubleCheckQuestion(keys, orig, retest, third);
    const origWrong = keys.filter((k) => orig[k] === "wrong");
    const retestWrong = keys.filter((k) => retest[k] === "wrong");
    const bothOriginalWrong = origWrong.length === keys.length;
    const bothRetestWrong = retestWrong.length === keys.length;
    questions.push({
      questionId: qid, classification: qc.classification,
      thirdRoundUsed: qc.thirdRoundUsed, thirdRoundModels: qc.thirdRoundModels,
      finalWrongModels: qc.finalWrongModels, finalErrorModels: qc.finalErrorModels,
      overturnedModels: qc.overturnedModels, newlyWrongModels: qc.newlyWrongModels,
      sameModelFinalWrongModels: qc.sameModelFinalWrongModels,
      sameModelDoubleWrongModels: qc.sameModelDoubleWrongModels,
      thirdRoundDecidedFinalWrongModels: qc.thirdRoundDecidedFinalWrongModels,
      bothOriginalWrong, bothRetestWrong, bothFinalWrong: qc.bothFinalWrong,
    });
    for (const key of keys) {
      const d = qc.decisions[key];
      cells.push({
        questionId: qid, modelKey: key,
        originalVerdict: orig[key], retestVerdict: retest[key], thirdVerdict: d.thirdVerdict,
        ...d,
        bothModelsFinalWrong: qc.bothFinalWrong,
        bothModelsDoubleWrongCell: bothOriginalWrong && bothRetestWrong && d.sameModelDoubleWrong,
      });
    }
  }
  return { cells, questions };
}

test("buildDoubleCheckSummary reports final, overturned, third-round and error counts consistently", () => {
  const { cells, questions } = syntheticDoubleCheck();
  const summary = buildDoubleCheckSummary({
    evalId: "synthetic", generatedAt: "2027-01-02T00:00:00.000Z", temperature: 0,
    modelKeys: ["a", "b"], cells, questions,
    retryPolicy: { retries: 1, transientRetries: 2, retryBaseDelayMs: 1000, maxRetryDelayMs: 8000, timeoutMs: 240000 },
    retryStats: { secondPass: { calls: 10, totalAttempts: 10, callsWithExtraAttempts: 0, transientRetryEvents: 0 }, thirdPass: { calls: 6, totalAttempts: 6, callsWithExtraAttempts: 0, transientRetryEvents: 0 }, retryEvents: [] },
  });
  assert.equal(summary.totalWrongQuestions, 5);
  assert.equal(summary.totalWrongCells, 8);
  assert.equal(summary.retestedCells, 10);
  assert.equal(summary.thirdRoundCells, 6);
  assert.equal(summary.thirdRoundQuestions, 4);
  assert.deepEqual(summary.questions, {
    total: 5,
    both_models_final_wrong_confirmed: 2,
    single_model_final_wrong_cross_model_mixed: 1,
    process_review_overturned: 1,
    error_unresolved: 1,
    process_review_other: 0,
  });
  assert.equal(summary.sameModelDoubleWrongCells, 3);
  assert.equal(summary.sameModelFinalWrongCells, 4);
  assert.equal(summary.sameModelFinalWrongAgreementCells, 3);
  assert.equal(summary.sameModelFinalWrongThirdRoundCells, 1);
  assert.equal(summary.overturnedCells, 3);
  assert.equal(summary.overturnedQuestions, 2);
  assert.equal(summary.newlyWrongCells, 1);
  assert.equal(summary.newlyWrongQuestions, 1);
  assert.equal(summary.bothModelsFinalWrongQuestions, 2);
  assert.equal(summary.bothModelsFinalWrongCells, 4);
  assert.equal(summary.bothModelsFinalWrongThirdRoundDecidedQuestions, 1);
  assert.equal(summary.bothModelsDoubleWrongQuestions, 1);
  assert.equal(summary.bothModelsDoubleWrongCells, 2);
  assert.equal(summary.crossModelMixedQuestions, 1);
  assert.equal(summary.errorCells, 1);
  assert.equal(summary.errorQuestions, 1);
  assert.equal(summary.retestErrorCells, 1);
  assert.equal(summary.thirdErrorCells, 1);
  assert.deepEqual(summary.errorQuestionIds, ["q3"]);
  assert.deepEqual(summary.processReviewQuestionIds, ["q2", "q4", "q5"]);
  assert.deepEqual(summary.processReviewCounts, { overturnedQuestions: 2, newlyWrongQuestions: 1, totalQuestions: 3 });
  assert.deepEqual(summary.thirdRoundVerdictCounts, { total: 6, correct: 3, wrong: 2, error: 1 });
  assert.equal(summary.thirdRoundAlteredVerdictCells, 1);
  assert.equal(summary.thirdRoundValidFlipCells, 1);
  assert.equal(summary.thirdRoundRestoredOriginalCells, 1);
  // per-model invariants
  for (const key of ["a", "b"]) {
    const b = summary.byModel[key];
    assert.equal(b.wrongCells, b.sameModelFinalWrongCells + b.overturnedCells + b.originalWrongFinalErrorCells, `wrong-cell partition for ${key}`);
    assert.equal(b.retestWrongCells + b.retestCorrectCells + b.retestErrorCells, 5, `retest partition for ${key}`);
  }
  assert.equal(summary.byModel.a.thirdRoundCells, 4);
  assert.equal(summary.byModel.b.thirdRoundCells, 2);
  // manifest record keeps the new fields
  const rec = buildDoubleCheckManifestRecord(summary);
  assert.equal(rec.schemaVersion, "wrong-answer-double-check-v2");
  assert.equal(rec.thirdRoundCells, 6);
  assert.equal(rec.sameModelFinalWrongCells, 4);
  assert.equal(rec.overturnedCells, 3);
  assert.equal(rec.bothModelsFinalWrongQuestions, 2);
  assert.equal(rec.errorCells, 1);
  assert.deepEqual(rec.questions, summary.questions);
  assert.equal(rec.retryPolicy.transientRetries, 2);
});

// ---------------------------------------------------------------------------
// End-to-end stage with a deterministic fake LLM (no network)
// ---------------------------------------------------------------------------
test("runWrongAnswerDoubleCheck: 334-style second pass + third only on disagreement, error bucket, manifest record", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dc-three-round-"));
  const bookId = "Test Book";
  const evalId = "test-three-round";
  const evalDir = path.join(tmp, bookId, "earth corpus graphy", "evaluations", evalId);
  fs.mkdirSync(evalDir, { recursive: true });
  const modelKeys = ["fake-a", "fake-b"];
  fs.writeFileSync(path.join(evalDir, "config.json"), JSON.stringify({ evalId, runId: "test-run", models: modelKeys.map((key) => ({ key })) }));

  const row = (qid, marker, modelKey, verdict) => ({
    questionId: qid, modelKey, kind: "trueFalse", sectionKey: "1.1",
    question: `Determine whether the following statement is true or false: [[${marker}]] The statement is true.`,
    options: [], assumptions: [], notation: "", expectedKey: true,
    referenceAnswer: "True. Because.", answerParsed: verdict === "correct", verdict,
  });
  const originals = [
    ["q1", "Q1", "wrong", "wrong"],
    ["q2", "Q2", "wrong", "wrong"],
    ["q3", "Q3", "wrong", "correct"],
    ["q4", "Q4", "correct", "wrong"],
    ["q5", "Q5", "wrong", "correct"],
    ["q6", "Q6", "wrong", "correct"],
  ];
  const rows = [];
  for (const [qid, marker, va, vb] of originals) {
    const q = `book::c1::${qid}::tf`;
    rows.push(row(q, marker, "fake-a", va));
    rows.push(row(q, marker, "fake-b", vb));
  }
  const originalResults = rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
  fs.writeFileSync(path.join(evalDir, "results.jsonl"), originalResults);

  // Scripted answers per (marker, model): pass 2 call(s), then pass 3 call when needed.
  // "429"/"503" throw a transient HTTP error; true=correct, false=wrong.
  const scripts = {
    "Q1|fake-a": ["wrong"], "Q1|fake-b": ["wrong"],
    "Q2|fake-a": ["correct", "wrong"], "Q2|fake-b": ["correct", "correct"],
    "Q3|fake-a": ["correct", "correct"], "Q3|fake-b": ["correct"],
    "Q4|fake-a": ["429", "wrong", "wrong"], "Q4|fake-b": ["wrong"],
    "Q5|fake-a": ["503", "503", "503", "503"], "Q5|fake-b": ["correct"],
    "Q6|fake-a": ["503", "503", "wrong"], "Q6|fake-b": ["correct"],
  };
  const callCounts = new Map();
  const chatFn = async (cfg, prompt) => {
    const marker = (prompt.match(/\[\[(Q\d+)\]\]/) || [])[1];
    assert.ok(marker, "prompt keeps the frozen question marker");
    const key = `${marker}|${cfg.modelId}`;
    const idx = callCounts.get(key) || 0;
    const script = scripts[key];
    assert.ok(script, `unexpected call for ${key}`);
    callCounts.set(key, idx + 1);
    const step = script[Math.min(idx, script.length - 1)];
    if (step === "429") throw new Error("LLM 调用失败 (fake): HTTP 429: rate limited");
    if (step === "503") throw new Error("LLM 调用失败 (fake): HTTP 503: service unavailable");
    const answer = step === "correct";
    return JSON.stringify({ reasoning: "scripted", conclusion: answer, answer });
  };
  const fakeModels = {
    "fake-a": { key: "fake-a", name: "Fake A", provider: "fake", transport: "http", endpoint: "http://127.0.0.1:9", modelId: "fake-a" },
    "fake-b": { key: "fake-b", name: "Fake B", provider: "fake", transport: "http", endpoint: "http://127.0.0.1:9", modelId: "fake-b" },
  };

  const summary = await runWrongAnswerDoubleCheck({
    outputRoot: tmp, bookId, evalId, temperature: 0, concurrency: 2,
    models: modelKeys, rawModels: fakeModels, chatFn,
    retries: 0, transientRetries: 1, retryBaseDelayMs: 0, maxRetryDelayMs: 0,
    docsDir: path.join(tmp, "docs"), docName: "test-report.md",
  });

  // results.jsonl is never modified
  assert.equal(fs.readFileSync(path.join(evalDir, "results.jsonl"), "utf8"), originalResults);
  assert.equal(summary.totalWrongQuestions, 6);
  assert.equal(summary.totalWrongCells, 8);
  assert.equal(summary.retestedCells, 12);
  assert.equal(summary.thirdRoundCells, 6);
  assert.equal(summary.thirdRoundQuestions, 5);
  assert.equal(summary.sameModelDoubleWrongCells, 3);
  assert.equal(summary.sameModelFinalWrongCells, 5);
  assert.equal(summary.sameModelFinalWrongAgreementCells, 3);
  assert.equal(summary.sameModelFinalWrongThirdRoundCells, 2);
  assert.equal(summary.overturnedCells, 2);
  assert.equal(summary.overturnedQuestions, 2);
  assert.equal(summary.newlyWrongCells, 1);
  assert.equal(summary.bothModelsFinalWrongQuestions, 2);
  assert.equal(summary.bothModelsFinalWrongCells, 4);
  assert.equal(summary.bothModelsFinalWrongThirdRoundDecidedQuestions, 1);
  assert.equal(summary.bothModelsDoubleWrongQuestions, 1);
  assert.equal(summary.crossModelMixedQuestions, 2);
  assert.equal(summary.errorCells, 1);
  assert.equal(summary.errorQuestions, 1);
  assert.equal(summary.retestErrorCells, 2);
  assert.equal(summary.thirdErrorCells, 1);
  assert.deepEqual(summary.thirdRoundVerdictCounts, { total: 6, correct: 2, wrong: 3, error: 1 });
  assert.equal(summary.thirdRoundAlteredVerdictCells, 2);
  assert.equal(summary.thirdRoundValidFlipCells, 1);
  assert.equal(summary.thirdRoundResolvedRetestErrorCells, 1);
  assert.deepEqual(summary.errorQuestionIds, ["book::c1::q5::tf"]);
  assert.deepEqual(summary.processReviewQuestionIds.sort(), ["book::c1::q2::tf", "book::c1::q3::tf", "book::c1::q4::tf"]);
  assert.equal(summary.retryStats.secondPass.calls, 12);
  assert.equal(summary.retryStats.secondPass.callsWithExtraAttempts, 3);
  assert.equal(summary.retryStats.thirdPass.calls, 6);
  assert.equal(summary.retryStats.thirdPass.callsWithExtraAttempts, 1);
  assert.equal(summary.retryStats.retryEvents.length, 4);

  const cells = fs.readFileSync(path.join(evalDir, "double-check-wrong-answers.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const cell = (qid, modelKey) => cells.find((c) => c.questionId === `book::c1::${qid}::tf` && c.modelKey === modelKey);
  assert.equal(cells.length, 12);
  // q4 a: transient 429 in retest, then third wrong -> both models final wrong, third decided
  const q4a = cell("q4", "fake-a");
  assert.equal(q4a.originalVerdict, "correct");
  assert.equal(q4a.retestVerdict, "wrong");
  assert.equal(q4a.thirdVerdict, "wrong");
  assert.equal(q4a.thirdRoundUsed, true);
  assert.equal(q4a.finalVerdict, "wrong");
  assert.equal(q4a.finalSource, "third-round");
  assert.equal(q4a.newlyWrong, true);
  assert.equal(q4a.retestAttempts, 2);
  assert.equal(q4a.thirdAttempts, 1);
  // q2 b: third confirms retest -> overturned
  const q2b = cell("q2", "fake-b");
  assert.equal(q2b.finalVerdict, "correct");
  assert.equal(q2b.overturned, true);
  assert.equal(q2b.finalSource, "third-round");
  // q5 a: persistent transient error in retest and third -> final error, not wrong
  const q5a = cell("q5", "fake-a");
  assert.equal(q5a.retestVerdict, "error");
  assert.equal(q5a.retestErrorKind, "http_5xx");
  assert.equal(q5a.retestAttempts, 2);
  assert.equal(q5a.thirdVerdict, "error");
  assert.equal(q5a.thirdAttempts, 2);
  assert.equal(q5a.finalVerdict, "error");
  assert.equal(q5a.finalSource, "third-round");
  assert.equal(q5a.sameModelFinalWrong, false);
  assert.equal(q5a.outcome, "error_unresolved");
  // q6 a: retest error resolved by third -> final wrong (third decided)
  const q6a = cell("q6", "fake-a");
  assert.equal(q6a.retestVerdict, "error");
  assert.equal(q6a.thirdVerdict, "wrong");
  assert.equal(q6a.finalVerdict, "wrong");
  assert.equal(q6a.finalSource, "third-round");
  // q1 a: agreement, no third call
  const q1a = cell("q1", "fake-a");
  assert.equal(q1a.thirdRoundUsed, false);
  assert.equal(q1a.thirdVerdict, null);
  assert.equal(q1a.finalSource, "original+retest-agree");

  const questions = fs.readFileSync(path.join(evalDir, "double-check-wrong-questions.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const q4q = questions.find((q) => q.questionId === "book::c1::q4::tf");
  assert.equal(q4q.classification, "both_models_final_wrong_confirmed");
  assert.deepEqual(q4q.thirdVerdicts, { "fake-a": "wrong", "fake-b": null });
  assert.deepEqual(q4q.finalVerdicts, { "fake-a": "wrong", "fake-b": "wrong" });

  assert.ok(fs.existsSync(path.join(evalDir, "double-check-wrong-answers-summary.json")));
  assert.ok(fs.existsSync(path.join(evalDir, "double-check-wrong-answers.md")));
  assert.ok(fs.existsSync(path.join(tmp, "docs", "test-report.md")));
  const md = fs.readFileSync(path.join(evalDir, "double-check-wrong-answers.md"), "utf8");
  for (const phrase of ["three-round verdict", "Pass 3 (tie-break)", "third-round result is final", "Overturned cells", "Errors — separate bucket", "Retry policy and attempts"]) {
    assert.ok(md.includes(phrase), `report missing: ${phrase}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});

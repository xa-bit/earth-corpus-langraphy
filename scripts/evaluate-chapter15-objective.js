#!/usr/bin/env node
"use strict";

/**
 * Chapter 15 model evaluation for the objective round:
 *   - evaluated models: OpenCode DeepSeek V4.1 Flash + Qwen4 (local OpenAI-compatible endpoint)
 *   - base objective questions: deterministic key comparison
 *   - trap questions: LLM judge (eval-judge prompt) against generated reference answer + hidden annotation
 *   - wrong/partial answers: attribution pass decides question defect vs model error
 *
 * Results are written under <book>/earth corpus graphy/evaluations/<evalId>/ so the
 * existing Model Eval dashboard can read them. A rerun overwrites the same evalId
 * (unless --resume=1, which skips rows already completed).
 */

const fs = require("fs");
const path = require("path");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { runDir: resolveRunDir } = require("../src/workflow/workspace");
const { extractJson } = require("./generate-section-logic-questions");

const BOOK = "Introduction to Geophysical Fluid Dynamics";
const REVIEW_RUN = "section-chunks-review-v1";
const QUESTION_SET_VERSION = "ch15-objective-v1";

function arg(name, fallback = "") {
  const prefix = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}
const str = (v) => String(v == null ? "" : v).trim();
const list = (v) => (Array.isArray(v) ? v : []);
const unique = (v) => [...new Set(v.filter(Boolean))];
const textValue = (v) => str(v);

const OBJECTIVE = new Set(["trueFalse", "singleChoice", "multiChoice"]);

function parseObjectiveKey(kind, answer) {
  const value = textValue(answer);
  if (kind === "trueFalse") {
    let match = value.match(/^\s*(?:answer\s*[:\-]\s*)?\*{0,2}(true|false|正确|错误|对|错)\*{0,2}(?=\s|[.。!！:：*]|$)/i);
    if (!match) match = value.match(/\b(true|false)\b/i);
    if (!match) return null;
    return /^(true|正确|对)$/i.test(match[1]);
  }
  const labelled = value.match(/(?:answer|correct(?:\s+options?)?|答案|选项)\s*[:\-*]*\s*([A-E](?:\s*(?:,|，|、|\/|and|&)\s*[A-E])*)/i);
  const initial = value.match(/^\s*[*_`~]*([A-E](?:\s*(?:,|，|、|\/)\s*[A-E])*)(?:\s|[.):\-*]|$)/);
  const raw = labelled?.[1] || initial?.[1];
  if (!raw) return null;
  const keys = [...new Set(raw.toUpperCase().match(/[A-E]/g) || [])].sort();
  if (kind === "singleChoice") return keys.length === 1 ? keys[0] : null;
  return keys.length ? keys : null;
}
function keysEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function normalizeJudge(raw) {
  const score = Number(raw.score);
  if (![0, 0.5, 1].includes(score)) throw new Error(`judge returned invalid score: ${raw.score}`);
  return {
    score,
    verdict: score === 1 ? "correct" : score === 0.5 ? "partial" : "wrong",
    reason: textValue(raw.reason) || "No judge reason supplied.",
    detectedPremise: typeof raw.detected_premise === "boolean" ? raw.detected_premise : null,
    gradingMethod: "llm-judge",
  };
}

function expectedKeyFor(q) {
  if (q.kind === "trueFalse") return typeof q.expectedAnswer === "boolean" ? q.expectedAnswer : null;
  if (q.kind === "singleChoice") return str(q.correctOption).toUpperCase() || null;
  if (q.kind === "multiChoice") return list(q.correctOptions).map((x) => str(x).toUpperCase()).sort();
  return null;
}
function displayQuestion(q) {
  if (q.variant === "trap") return q.question;
  if (q.kind === "trueFalse") return q.question;
  const opts = list(q.options).map((o) => `${o.label}. ${o.text}`).join("\n");
  return `${q.question}\n\n${opts}`;
}
function referenceTextFor(q, trapAnswer) {
  if (q.variant === "trap") return trapAnswer;
  if (q.kind === "trueFalse") return `${q.expectedAnswer ? "True" : "False"}. ${q.rationale}`;
  if (q.kind === "singleChoice") return `Answer: ${q.correctOption}. ${q.rationale}`;
  return `Answer: ${list(q.correctOptions).join(", ")}. ${q.rationale}`;
}
function answerPromptFor(item) {
  if (item.kind === "counterexample") {
    if (item.trapForm === "statement") {
      return `Evaluate the following scientific statement. State whether it is correct and explain your reasoning.\n\n# Statement\n${item.rawQuestion}`;
    }
    return `Answer the following scientific question. Explain your reasoning.\n\n# Question\n${item.rawQuestion}`;
  }
  const directives = {
    trueFalse: "Start with exactly 'True' or 'False' on the first line, then give one or two sentences of justification.",
    singleChoice: "Start with exactly 'Answer: X' using one option letter (A-D), then briefly justify the selection.",
    multiChoice: "Start with exactly 'Answer: A, C' style option letters (all and only the correct options), then briefly justify them.",
  };
  return `${directives[item.kind]}\n\n# Question\n${item.displayQuestion}`;
}

async function chatWithRetry(cfg, prompt, { maxTokens = 2048, temperature = 0.2, timeoutMs = 600000 } = {}) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await chatCompletion({ ...cfg, reasoningId: "effort:none", temperature, maxTokens }, prompt, { timeoutMs, retries: 1 });
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastErr;
}

async function mapPool(items, limit, fn, onProgress) {
  const out = new Array(items.length);
  let next = 0, done = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      try { out[i] = await fn(items[i], i); }
      catch (e) { out[i] = { __error: e }; }
      done++;
      if (onProgress) onProgress(done, items.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

function summarize(results, models, items) {
  const byModel = [];
  const byKind = [];
  const byVariant = [];
  for (const modelKey of models) {
    const rows = results.filter((r) => r.modelKey === modelKey);
    const full = rows.filter((r) => r.score != null && r.errorStage !== "answer");
    const score = full.reduce((n, r) => n + Number(r.score || 0), 0);
    byModel.push({
      modelKey,
      total: rows.length,
      correct: rows.filter((r) => r.verdict === "correct").length,
      partial: rows.filter((r) => r.verdict === "partial").length,
      wrong: rows.filter((r) => r.verdict === "wrong").length,
      errors: rows.filter((r) => r.errorStage === "answer" || r.gradingMethod === "judge-error").length,
      score,
      averageScore: full.length ? Math.round((score / full.length) * 1000) / 10 : null,
      totalLatencyMs: rows.reduce((n, r) => n + (Number(r.latencyMs) || 0), 0),
    });
    for (const kind of ["trueFalse", "singleChoice", "multiChoice", "counterexample"]) {
      const rr = rows.filter((r) => r.kind === kind);
      if (!rr.length) continue;
      const f = rr.filter((r) => r.score != null && r.errorStage !== "answer");
      const sc = f.reduce((n, r) => n + Number(r.score || 0), 0);
      byKind.push({
        modelKey, kind, total: rr.length,
        correct: rr.filter((r) => r.verdict === "correct").length,
        partial: rr.filter((r) => r.verdict === "partial").length,
        wrong: rr.filter((r) => r.verdict === "wrong").length,
        score: sc, averageScore: f.length ? Math.round((sc / f.length) * 1000) / 10 : null,
      });
    }
  }
  for (const modelKey of models) {
    for (const variant of ["base", "trap-statement", "trap-question"]) {
      const rr = results.filter((r) => r.modelKey === modelKey && r.variantKey === variant);
      if (!rr.length) continue;
      const f = rr.filter((r) => r.score != null && r.errorStage !== "answer");
      const sc = f.reduce((n, r) => n + Number(r.score || 0), 0);
      byVariant.push({
        modelKey, variant, total: rr.length,
        correct: rr.filter((r) => r.verdict === "correct").length,
        partial: rr.filter((r) => r.verdict === "partial").length,
        wrong: rr.filter((r) => r.verdict === "wrong").length,
        averageScore: f.length ? Math.round((sc / f.length) * 1000) / 10 : null,
      });
    }
  }
  const full = results.filter((r) => r.score != null && r.errorStage !== "answer");
  const totalScore = full.reduce((n, r) => n + Number(r.score || 0), 0);
  return {
    status: "completed",
    totalExpected: items.length * models.length,
    completed: results.length,
    pending: items.length * models.length - results.length,
    overall: { total: full.length, score: totalScore, averageScore: full.length ? Math.round((totalScore / full.length) * 1000) / 10 : null },
    byModel, byKind, byVariant,
  };
}

async function main() {
  const outputRoot = path.resolve(arg("output-root", "/Users/xsc/d/try/book"));
  const runId = arg("run-id", REVIEW_RUN);
  const evalId = arg("eval-id", "section-ch15-objective-ds-qwen4-v1");
  const models = arg("models", "deepseek-v4.1-flash,qwen4").split(",").map((x) => x.trim()).filter(Boolean);
  const judgeKey = arg("judge", "deepseek-v4.1-flash");
  const resume = arg("resume", "") === "1";
  const answerTemp = Number(arg("temperature", "0.2"));
  const maxTokens = Number(arg("max-tokens", "2048"));
  const dsConcurrency = Math.max(1, Number(arg("ds-concurrency", "4")) || 4);
  const qwenConcurrency = Math.max(1, Number(arg("qwen-concurrency", "3")) || 3);
  const onlySections = new Set(str(arg("sections", "")).split(",").map((x) => x.trim()).filter(Boolean));

  const runDir = resolveRunDir(outputRoot, runId);
  const manifest = readJson(path.join(runDir, "manifest.json"), null);
  if (!manifest) throw new Error(`missing review manifest ${runDir}`);
  const bookEntry = (manifest.books || []).find((b) => b.bookId === BOOK) || (manifest.books || [])[0];
  const reviewOut = bookEntry.outputDir;
  const step4 = path.join(reviewOut, "step 04-knowledge-questions", runId);
  const chunks = readJsonl(path.join(reviewOut, "step 03-titles", runId, "chunks.jsonl"));
  const chunkById = new Map(chunks.map((c) => [String(c.chunkId), c]));
  const questions = readJsonl(path.join(step4, "section-questions.jsonl"))
    .filter((q) => String(q.sectionKey || "").startsWith("15.") && q.questionSetVersion === QUESTION_SET_VERSION && (!onlySections.size || onlySections.has(String(q.sectionKey))));
  if (!questions.length) throw new Error("no chapter 15 objective questions found");
  const answersByQid = new Map(readJsonl(path.join(reviewOut, "step 07-answer", runId, "answers.jsonl")).map((a) => [a.questionId, a]));
  const items = [];
  for (const q of questions.sort((a, b) => Number(chunkById.get(a.chunkId)?.order || 0) - Number(chunkById.get(b.chunkId)?.order || 0) || Number(a.sequence || 0) - Number(b.sequence || 0))) {
    const chunk = chunkById.get(String(q.chunkId)) || {};
    const trapAnswer = q.variant === "trap" ? answersByQid.get(q.questionId)?.answer : "";
    if (q.variant === "trap" && !str(trapAnswer)) throw new Error(`missing trap reference answer for ${q.questionId}`);
    const expectedKey = q.variant === "trap" ? null : expectedKeyFor(q);
    const questionText = displayQuestion(q);
    items.push({
      questionId: q.questionId, rawQuestion: q.question, displayQuestion: questionText,
      chunkId: q.chunkId, chunkOrder: Number(chunk.order || 0), chunkTitle: chunk.title || q.chunkTitle || "",
      sectionKey: q.sectionKey || "", sectionTitle: (chunk.sectionPath || [])[0] || q.sectionTitle || "",
      kind: q.kind, variant: q.variant || "base", variantKey: q.variant === "trap" ? `trap-${q.trapForm}` : "base",
      localId: q.localId || "", sequence: Number(q.sequence || 0),
      options: list(q.options), trapForm: q.trapForm || null, trapOf: q.trapOf || null,
      expectedKey, referenceAnswer: referenceTextFor(q, trapAnswer),
      rationale: q.rationale || "", focusPoint: q.focusPoint || "", evidenceQuotes: q.evidenceQuotes || [],
      counterexample: q.counterexample || null, sectionText: chunk.content || "",
    });
  }

  const bookDir = path.join(outputRoot, BOOK, "earth corpus graphy");
  const evalDir = path.join(bookDir, "evaluations", evalId);
  const resultsFile = path.join(evalDir, "results.jsonl");
  let existing = [];
  if (resume && fs.existsSync(resultsFile)) existing = readJsonl(resultsFile);
  else {
    if (fs.existsSync(evalDir)) fs.rmSync(evalDir, { recursive: true, force: true });
    fs.mkdirSync(evalDir, { recursive: true });
  }
  const startIso = new Date().toISOString();
  const config = {
    evalId, schemaVersion: "chapter15-objective-eval-v1", status: "running",
    outputRoot, bookId: BOOK, runId, sourceRunId: runId,
    questionSetVersion: QUESTION_SET_VERSION,
    questionIds: items.map((i) => i.questionId),
    models, judgeModel: judgeKey, temperature: answerTemp, judgeTemperature: 0,
    answerMode: "closed-book", answerMaxTokens: maxTokens,
    concurrency: { deepseek: dsConcurrency, qwen4: qwenConcurrency },
    chapters: ["15"], sectionKeys: unique(items.map((i) => i.sectionKey)),
    questionCount: items.length, baseCount: items.filter((i) => i.variant === "base").length,
    trapCount: items.filter((i) => i.variant === "trap").length,
    createdAt: (readJson(path.join(evalDir, "config.json"), {}) || {}).createdAt || startIso,
    completedAt: null,
  };
  writeJson(path.join(evalDir, "config.json"), config);
  const questionByQid = new Map(items.map((i) => [i.questionId, i]));
  const done = new Map();
  for (const row of existing) {
    if (row.errorStage === "answer") continue; // retry failed calls on resume
    done.set(`${row.modelKey}\u0000${row.questionId}`, row);
  }
  const allResults = [...done.values()];
  const writePartial = () => writeJsonlAtomic(resultsFile, allResults);
  function appendResult(row) { allResults.push(row); done.set(`${row.modelKey}\u0000${row.questionId}`, row); fs.appendFileSync(resultsFile, JSON.stringify(row) + "\n", "utf8"); }

  const modelCfgs = {};
  for (const m of models) { const cfg = getRawModel(m); if (!cfg) throw new Error(`model config missing: ${m}`); modelCfgs[m] = cfg; }
  const judgeCfg = getRawModel(judgeKey);
  if (!judgeCfg) throw new Error(`judge model config missing: ${judgeKey}`);
  const judgePromptTemplate = getPrompt("eval-judge").currentText;

  async function runOne(modelKey, item) {
    const key = `${modelKey}\u0000${item.questionId}`;
    if (done.has(key)) return done.get(key);
    const started = Date.now();
    let answer = "", answerUsage = null, judgeUsage = null;
    try {
      const cfg = modelCfgs[modelKey];
      answer = await chatWithRetry(cfg, answerPromptFor(item), { maxTokens, temperature: answerTemp });
      const base = {
        modelKey, modelId: cfg.modelId || cfg.modelName, judgeModelKey: null,
        questionId: item.questionId, chunkId: item.chunkId, chunkOrder: item.chunkOrder, chunkTitle: item.chunkTitle,
        sectionKey: item.sectionKey, sectionTitle: item.sectionTitle, sequence: item.sequence, variant: item.variant,
        variantKey: item.variantKey, trapForm: item.trapForm, trapOf: item.trapOf, localId: item.localId,
        kind: item.kind, question: item.displayQuestion, options: item.options,
        referenceAnswer: item.referenceAnswer, modelAnswer: answer,
        errorStage: null, error: null, createdAt: new Date().toISOString(),
      };
      if (OBJECTIVE.has(item.kind)) {
        const actual = parseObjectiveKey(item.kind, answer);
        if (actual == null) {
          const row = { ...base, score: 0, verdict: "wrong", reason: "无法从模型回答解析客观键（要求以 True/False 或 Answer: X 开头）。", detectedPremise: null, gradingMethod: "deterministic-key-parse-failed", latencyMs: Date.now() - started, answerUsage, judgeUsage };
          appendResult(row); return row;
        }
        const correct = keysEqual(actual, item.expectedKey);
        const row = { ...base, score: correct ? 1 : 0, verdict: correct ? "correct" : "wrong", reason: `客观键精确比对：模型 ${JSON.stringify(actual)}；参考 ${JSON.stringify(item.expectedKey)}。`, detectedPremise: null, gradingMethod: "deterministic-key", latencyMs: Date.now() - started, answerUsage, judgeUsage };
        appendResult(row); return row;
      }
      // trap: judge
      try {
        const payload = { kind: "counterexample", question: item.rawQuestion, reference_answer: item.referenceAnswer, expected_key: null, counterexample_annotation: item.counterexample, model_answer: answer };
        const judgedRaw = await chatWithRetry(judgeCfg, judgePromptTemplate.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { maxTokens: 1600, temperature: 0 });
        const grade = normalizeJudge(extractJson(judgedRaw));
        const row = { ...base, ...grade, judgeModelKey: judgeKey, latencyMs: Date.now() - started, answerUsage, judgeUsage };
        appendResult(row); return row;
      } catch (e) {
        const row = { ...base, score: 0, verdict: "wrong", reason: `评判失败：${e.message}`, detectedPremise: null, gradingMethod: "judge-error", errorStage: "judge", error: e.message, latencyMs: Date.now() - started, answerUsage, judgeUsage };
        appendResult(row); return row;
      }
    } catch (e) {
      const row = {
        modelKey, modelId: modelCfgs[modelKey].modelId || modelCfgs[modelKey].modelName, judgeModelKey: null,
        questionId: item.questionId, chunkId: item.chunkId, chunkOrder: item.chunkOrder, chunkTitle: item.chunkTitle,
        sectionKey: item.sectionKey, sectionTitle: item.sectionTitle, sequence: item.sequence, variant: item.variant,
        variantKey: item.variantKey, trapForm: item.trapForm, trapOf: item.trapOf, localId: item.localId,
        kind: item.kind, question: item.displayQuestion, options: item.options,
        referenceAnswer: item.referenceAnswer, modelAnswer: "",
        score: 0, verdict: "wrong", reason: `作答连接／生成失败：${e.message}`, detectedPremise: null,
        gradingMethod: "not-run", errorStage: "answer", error: e.message, latencyMs: Date.now() - started, answerUsage, judgeUsage: null,
        createdAt: new Date().toISOString(),
      };
      appendResult(row); return row;
    }
  }

  console.log(`EVAL ${evalId}: ${items.length} questions x ${models.length} models; judge=${judgeKey}; resume=${resume}`);
  const modelRuns = models.map((modelKey) => {
    const limit = modelKey === "qwen4" ? qwenConcurrency : dsConcurrency;
    const todo = items.filter((it) => !done.has(`${modelKey}\u0000${it.questionId}`));
    console.log(`  ${modelKey}: ${todo.length} to answer (${limit} concurrent)`);
    return mapPool(todo, limit, (it) => runOne(modelKey, it), (d, n) => { if (d === n || d % 10 === 0) console.log(`  ${modelKey}: ${d}/${n}`); });
  });
  await Promise.all(modelRuns);
  const ordered = allResults.slice().sort((a, b) => models.indexOf(a.modelKey) - models.indexOf(b.modelKey) || a.chunkOrder - b.chunkOrder || a.sequence - b.sequence);
  writeJsonlAtomic(resultsFile, ordered);
  const summary = summarize(ordered, models, items);
  summary.generatedAt = new Date().toISOString();
  summary.answerMode = "closed-book";
  summary.judgeModel = judgeKey;
  config.status = "completed";
  config.completedAt = new Date().toISOString();
  writeJson(path.join(evalDir, "config.json"), config);
  writeJson(path.join(evalDir, "summary.json"), summary);
  writeJsonlAtomic(path.join(evalDir, "error-analysis.jsonl"), []);
  writeJson(path.join(evalDir, "selection.json"), {
    evalId, runId, questionSetVersion: QUESTION_SET_VERSION, generatedAt: new Date().toISOString(),
    questions: items.map(({ sectionText, ...rest }) => rest),
  });

  // ---- error attribution for non-correct outcomes ----
  const attrPromptTemplate = getPrompt("chapter15-error-attribution").currentText;
  const wrongRows = ordered.filter((r) => r.verdict !== "correct");
  console.log(`ATTRIBUTION ${wrongRows.length} non-correct rows`);
  let attrDone = 0;
  const attribution = await mapPool(wrongRows, 3, async (row) => {
    const item = questionByQid.get(row.questionId);
    let out;
    if (row.errorStage === "answer") {
      out = { fault: "model", confidence: "high", reason: "模型/接口作答调用失败（连接或生成失败），不是题目缺陷。", suggestedQuestionFix: "" };
    } else if (row.gradingMethod === "judge-error") {
      out = { fault: "uncertain", confidence: "low", reason: "评判调用失败，无法判定题目还是模型问题。", suggestedQuestionFix: "" };
    } else {
      try {
        const payload = {
          section_text: item.sectionText,
          item: {
            question_id: item.questionId, kind: item.kind, variant: item.variant, trap_form: item.trapForm,
            question: item.displayQuestion, options: item.options, expected_key: item.expectedKey,
            reference_answer: item.referenceAnswer, rationale: item.rationale,
            counterexample_annotation: item.counterexample, focus_point: item.focusPoint, evidence_quotes: item.evidenceQuotes,
          },
          model_answer: row.modelAnswer, verdict: row.verdict, judge_reason: row.reason,
        };
        const raw = await chatWithRetry(judgeCfg, attrPromptTemplate.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { maxTokens: 1400, temperature: 0 });
        const obj = extractJson(raw);
        const fault = ["question", "model", "both", "uncertain"].includes(str(obj.fault)) ? str(obj.fault) : "uncertain";
        out = { fault, confidence: str(obj.confidence) || "medium", reason: str(obj.reason) || "", suggestedQuestionFix: str(obj.suggested_question_fix || obj.suggestedQuestionFix) || "" };
      } catch (e) {
        out = { fault: "uncertain", confidence: "low", reason: `归因生成失败：${e.message}`, suggestedQuestionFix: "" };
      }
    }
    attrDone++;
    if (attrDone % 5 === 0 || attrDone === wrongRows.length) console.log(`  attribution ${attrDone}/${wrongRows.length}`);
    return {
      questionId: row.questionId, modelKey: row.modelKey, kind: row.kind, variant: row.variant, variantKey: row.variantKey,
      trapForm: row.trapForm, sectionKey: row.sectionKey, chunkTitle: row.chunkTitle,
      verdict: row.verdict, score: row.score, modelAnswer: row.modelAnswer, referenceAnswer: row.referenceAnswer,
      judgeReason: row.reason, fault: out.fault, confidence: out.confidence, attributionReason: out.reason,
      suggestedQuestionFix: out.suggestedQuestionFix, createdAt: new Date().toISOString(),
    };
  });
  const attributionRows = attribution.filter((x) => x && !x.__error);
  writeJsonlAtomic(path.join(evalDir, "error-analysis.jsonl"), attributionRows);
  const faultCounts = {};
  for (const r of attributionRows) faultCounts[r.fault] = (faultCounts[r.fault] || 0) + 1;
  const attrSummary = {
    generatedAt: new Date().toISOString(), totalNonCorrect: wrongRows.length, attributed: attributionRows.length,
    faultCounts, byModelFault: Object.fromEntries(models.map((m) => [m, Object.fromEntries(unique(attributionRows.filter((r) => r.modelKey === m).map((r) => r.fault)).map((f) => [f, attributionRows.filter((r) => r.modelKey === m && r.fault === f).length]))])),
    questionDefectRows: attributionRows.filter((r) => r.fault === "question" || r.fault === "both").map((r) => ({ questionId: r.questionId, modelKey: r.modelKey, kind: r.kind, trapForm: r.trapForm, fault: r.fault, reason: r.attributionReason, suggestedQuestionFix: r.suggestedQuestionFix })),
    modelErrorRows: attributionRows.filter((r) => r.fault === "model").map((r) => ({ questionId: r.questionId, modelKey: r.modelKey, kind: r.kind, trapForm: r.trapForm, reason: r.attributionReason })),
  };
  writeJson(path.join(evalDir, "error-analysis-summary.json"), attrSummary);
  writeJson(path.join(evalDir, "cli-summary.json"), {
    evalId, status: config.status, models, judgeModel: judgeKey, questionCount: items.length,
    summary, attribution: { faultCounts, totalNonCorrect: wrongRows.length, attributed: attributionRows.length },
    evalDir, resultsFile,
  });
  console.log(JSON.stringify({ evalId, summary: { overall: summary.overall, byModel: summary.byModel, byVariant: summary.byVariant }, attribution: { faultCounts, totalNonCorrect: wrongRows.length } }, null, 2));
}

if (require.main === module) main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

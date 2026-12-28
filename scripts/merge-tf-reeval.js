#!/usr/bin/env node
"use strict";
// Merge the T/F-only re-evaluation (answer-only format) into the current block-round eval,
// rescore all multi-choice rows with exact-set-only grading, and regenerate the DeepSeek
// wrong-answer analysis / report / manifest for the merged results.
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic } = require("../src/workflow/services/store");
const { getRawModel } = require("../src/workflow/services/config-store");
const { getPrompt } = require("../src/workflow/services/prompt-registry");
const { chatCompletion } = require("../src/core/answers/server/llm");
const { extractJson } = require("./generate-section-logic-questions");

const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const MAIN_ID = "section-ch14-15-block-qa-eval-v1";
const SUPP_ID = "section-ch14-15-block-qa-tf-reeval-v1";
const OBJECTIVE_KINDS = ["trueFalse", "singleChoice", "multiChoice"];
const reviewRoot = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(reviewRoot, "step 04-knowledge-questions", RUN);
const evalRoot = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations");
const mainDir = path.join(evalRoot, MAIN_ID);
const suppDir = path.join(evalRoot, SUPP_ID);
const runDir = path.join(ROOT, "earth corpus graphy", "runs", RUN);
const now = () => new Date().toISOString();
const str = (v) => String(v == null ? "" : v).trim();
const uniq = (a) => [...new Set(a)];

function rescoreMultiChoice(r) {
  if (r.verdict === "error") { r.score = 0; return r; }
  let parsed = r.answerParsed;
  if (typeof parsed === "string") parsed = parsed.match(/[A-D]/g) || [];
  if (!Array.isArray(parsed)) parsed = [];
  parsed = uniq(parsed.map((x) => str(x).toUpperCase().match(/[A-D]/)?.[0]).filter(Boolean)).sort();
  const exp = (Array.isArray(r.expectedKey) ? r.expectedKey : []).map((x) => str(x).toUpperCase()).sort();
  const correct = parsed.length > 0 && JSON.stringify(parsed) === JSON.stringify(exp);
  const missing = exp.filter((x) => !parsed.includes(x));
  const extra = parsed.filter((x) => !exp.includes(x));
  const bits = [];
  if (missing.length) bits.push(`missing ${missing.join(", ")}`);
  if (extra.length) bits.push(`extra ${extra.join(", ")}`);
  const base = correct
    ? `Objective key comparison: exact key match ${exp.join(", ")}.`
    : `Objective key comparison: model ${parsed.length ? parsed.join(", ") : "unparseable"} vs key ${exp.join(", ")}${bits.length ? ` (${bits.join("; ")})` : ""}.`;
  return { ...r, answerParsed: parsed.length ? parsed : null, verdict: correct ? "correct" : "wrong", score: correct ? 1 : 0, reason: base + (r.modelReason && correct ? ` Model reasoning: ${r.modelReason}` : "") };
}

async function main() {
  const mainCfg = readJson(path.join(mainDir, "config.json"));
  const oldSummary = readJson(path.join(mainDir, "summary.json"));
  const oldRows = readJsonl(path.join(mainDir, "results.jsonl"));
  const suppRows = readJsonl(path.join(suppDir, "results.jsonl"));
  const allQuestions = readJsonl(path.join(step4, "section-questions.jsonl"));
  const questions = allQuestions.filter((q) => q.generationType === "chapter14-15-block-qa-round" && OBJECTIVE_KINDS.includes(q.kind));
  const qMap = new Map(questions.map((q) => [String(q.questionId), q]));
  const modelOrder = mainCfg.models.map((m) => m.key);
  const expectedTf = modelOrder.length * 75;
  const suppTf = suppRows.filter((r) => r.kind === "trueFalse" && modelOrder.includes(r.modelKey));
  if (suppTf.length !== expectedTf) throw new Error(`supplement T/F rows ${suppTf.length} != ${expectedTf}`);

  const oldBy = new Map(oldRows.map((r) => [`${r.modelKey}|${r.questionId}`, r]));
  const suppBy = new Map(suppTf.map((r) => [`${r.modelKey}|${r.questionId}`, r]));
  const merged = [];
  for (const modelKey of modelOrder) {
    for (const q of questions) {
      const qid = String(q.questionId);
      let r = q.kind === "trueFalse" ? suppBy.get(`${modelKey}|${qid}`) : oldBy.get(`${modelKey}|${qid}`);
      if (!r) throw new Error(`missing row ${modelKey} ${qid}`);
      r = { ...r };
      if (q.kind === "multiChoice") r = rescoreMultiChoice(r);
      if (q.kind === "trueFalse") { r.modelReason = ""; }
      merged.push(r);
    }
  }
  if (merged.length !== modelOrder.length * questions.length) throw new Error("merged row count mismatch");

  const count = (rows, v) => rows.filter((r) => r.verdict === v).length;
  const byModel = modelOrder.map((key) => {
    const rs = merged.filter((r) => r.modelKey === key);
    const scored = rs.filter((r) => r.verdict !== "error");
    const old = (oldSummary.models || []).find((m) => m.key === key) || {};
    return {
      key, name: old.name || key, modelId: old.modelId || key, transport: old.transport || "http",
      scope: "full", total: rs.length, correct: count(rs, "correct"), partial: count(rs, "partial"), wrong: count(rs, "wrong"), errors: count(rs, "error"),
      accuracy: scored.length ? Math.round((rs.reduce((s, r) => s + (Number(r.score) || 0), 0) / scored.length) * 1000) / 10 : null,
      strictAccuracy: scored.length ? Math.round((count(rs, "correct") / scored.length) * 1000) / 10 : null,
    };
  });
  const byKind = OBJECTIVE_KINDS.map((kind) => ({
    kind, count: questions.filter((q) => q.kind === kind).length,
    byModel: Object.fromEntries(modelOrder.map((key) => [key, {
      correct: merged.filter((r) => r.kind === kind && r.modelKey === key && r.verdict === "correct").length,
      partial: merged.filter((r) => r.kind === kind && r.modelKey === key && r.verdict === "partial").length,
      wrong: merged.filter((r) => r.kind === kind && r.modelKey === key && r.verdict === "wrong").length,
      error: merged.filter((r) => r.kind === kind && r.modelKey === key && r.verdict === "error").length,
    }])),
  }));
  const failures = merged.filter((r) => r.verdict === "error").map((r) => ({ modelKey: r.modelKey, questionId: r.questionId, error: r.error || r.reason || "error" }));
  const completedAt = now();
  const summary = {
    ...oldSummary, status: failures.length ? "completed-with-errors" : "completed", questionCount: questions.length,
    kinds: OBJECTIVE_KINDS, modelCount: modelOrder.length, models: byModel, byKind,
    deepseek: byModel.find((m) => m.key === "deepseek-v4.1-flash") || null,
    failures: failures.slice(0, 100), failureCount: failures.length, completedAt,
    note: "T/F re-evaluated answer-only (no explanation) via section-ch14-15-block-qa-tf-reeval-v1; all multi-choice rescored exact-set only (missing or extra selections = wrong, no partial credit); older T/F rows replaced.",
  };
  mainCfg.kinds = OBJECTIVE_KINDS; mainCfg.status = summary.status; mainCfg.completedAt = completedAt; mainCfg.tfReevalEvalId = SUPP_ID;
  mainCfg.tfAnswerFormat = "trueFalse: answer true/false only, no explanation"; mainCfg.multiChoiceScoring = "exact set only; missing or extra = wrong; no partial";
  writeJson(path.join(mainDir, "config.json"), mainCfg);
  writeJsonlAtomic(path.join(mainDir, "results.jsonl"), merged);
  writeJson(path.join(mainDir, "summary.json"), summary);
  if (failures.length) writeJsonlAtomic(path.join(mainDir, "failures.jsonl"), failures); else { try { fs.unlinkSync(path.join(mainDir, "failures.jsonl")); } catch {} }
  console.log("merged", merged.length, "rows; models", byModel.map((m) => `${m.key} ${m.correct}/${m.total} partial=${m.partial} err=${m.errors}`).join(" | "));

  // ---- DS attribution on the merged results ----
  const dsWrong = merged.filter((r) => r.modelKey === "deepseek-v4.1-flash" && r.verdict !== "correct");
  const blockLogic = new Map(readJsonl(path.join(step4, "block-logic.jsonl")).map((b) => [`${b.chunkId}#${b.blockIndex}`, b]));
  const innerDir = path.join(reviewRoot, "previews", "inner-segments", RUN);
  const blockText = new Map();
  for (const f of fs.readdirSync(innerDir).filter((x) => x.endsWith(".json"))) {
    const inner = readJson(path.join(innerDir, f), null);
    for (const seg of inner?.segments || []) blockText.set(`${inner.chunkId}#${seg.index}`, seg.text || "");
  }
  const dsCfg = getRawModel("deepseek-v4.1-flash");
  const attrPrompt = getPrompt("block-ds-error-attribution");
  const publicOptions = (q) => (q.assessmentMeta?.options || q.options || []).map((o) => ({ label: str(o.label), text: str(o.text) }));
  const referenceAnswerText = (q) => str(q.referenceAnswer || q.answer || q.assessmentMeta?.rationale || "");
  const analysis = [];
  for (const r of dsWrong) {
    const q = qMap.get(String(r.questionId)); const bl = blockLogic.get(`${r.chunkId}#${r.blockIndex}`) || {};
    const payload = {
      section_key: r.sectionKey, section_title: r.sectionTitle, block_heading: r.blockHeading,
      block_text: (blockText.get(`${r.chunkId}#${r.blockIndex}`) || "").slice(0, 14000),
      small_chain: bl.smallChain || null,
      item: { questionId: r.questionId, kind: q.kind, variant: q.variant, question: q.question, statement: q.statement || undefined, options: publicOptions(q), expectedAnswer: q.expectedAnswer, correctOption: q.correctOption, correctOptions: q.correctOptions, rationale: q.rationale || "", referenceAnswer: referenceAnswerText(q), assumptions: q.assumptions || [], focusPoint: q.focusPoint || "", chainStepIds: q.chainStepIds || [] },
      assumption_contract: q.assumptions || [],
      model_answer: r.modelAnswer, model_reason: r.modelReason || "", verdict: r.verdict, score: r.score, grading_reason: r.reason,
    };
    let parsed = null, raw = "", err = null;
    for (let a = 1; a <= 3 && !parsed; a++) {
      try {
        raw = await chatCompletion({ ...dsCfg, temperature: 0, maxTokens: 1400, reasoningId: "effort:none" }, attrPrompt.currentText.replace(/\{\{payload\}\}/g, () => JSON.stringify(payload, null, 1)), { timeoutMs: 300000, retries: 1 });
        parsed = extractJson(raw);
        if (parsed && !parsed.fault) parsed = null;
      } catch (e) { err = String(e.message || e); }
    }
    const fault = parsed && ["model", "question", "both"].includes(str(parsed.fault).toLowerCase()) ? str(parsed.fault).toLowerCase() : "unclassified";
    analysis.push({
      questionId: r.questionId, chunkId: r.chunkId, sectionKey: r.sectionKey, blockIndex: r.blockIndex, blockHeading: r.blockHeading,
      kind: r.kind, question: r.question, options: r.options, referenceAnswer: r.referenceAnswer, expectedKey: r.expectedKey,
      modelAnswer: r.modelAnswer, modelReason: r.modelReason || "", verdict: r.verdict, score: r.score,
      fault, confidence: parsed?.confidence || null, reason: parsed?.reason || "",
      missingAssumptions: (parsed?.missing_assumptions || []).map(str).filter(Boolean),
      modelError: str(parsed?.model_error || parsed?.modelError), questionDefect: str(parsed?.question_defect || parsed?.questionDefect),
      suggestedQuestionFix: str(parsed?.suggested_question_fix || parsed?.suggestedQuestionFix),
      attributionRaw: raw || null, attributionError: err, analyzedAt: now(), tfReevalEvalId: SUPP_ID,
    });
    console.log("attribution", r.questionId, "->", fault);
  }
  const attrSummary = {
    evalId: MAIN_ID, model: "DeepSeek V4.1 Flash", analyzedAt: now(), totalNonCorrect: dsWrong.length, analyzed: analysis.length,
    byFault: Object.fromEntries(["model", "question", "both", "unclassified"].map((f) => [f, analysis.filter((x) => x.fault === f).length])),
    byKind: Object.fromEntries(OBJECTIVE_KINDS.map((k) => [k, analysis.filter((x) => x.kind === k).length])),
    bySection: Object.fromEntries(uniq(analysis.map((x) => x.sectionKey)).map((s) => [s, analysis.filter((x) => x.sectionKey === s).length])),
    questionIds: analysis.filter((x) => x.fault === "question" || x.fault === "both").map((x) => x.questionId),
    items: analysis, tfReevalEvalId: SUPP_ID, answerFormatNote: "T/F answer-only re-eval; multi-choice exact-set only (no partial)",
  };
  writeJsonlAtomic(path.join(mainDir, "ds-error-analysis.jsonl"), analysis);
  writeJson(path.join(mainDir, "ds-error-analysis-summary.json"), attrSummary);

  const reportLines = [
    `# Chapter 14–15 Block QA Round — DeepSeek Wrong-Answer Analysis`, ``,
    `Generated: ${now()} · eval \`${MAIN_ID}\` · model: DeepSeek V4.1 Flash`, ``,
    `## Scope and grading`, ``,
    `- Questions: ${questions.length} generated judgement/choice items (true/false, single choice, multiple choice) from the Chapter 14–15 block-based QA round; QA and trap-QA are excluded from this default objective evaluation.`,
    `- Grading: deterministic objective-key comparison (true/false exact boolean; single choice exact letter; **multiple choice exact set — any missing or extra selection is wrong, no partial credit**).`,
    `- Answer format: **true/false items are answer-only** (choose True or False; no explanation); T/F answers were re-collected by \`${SUPP_ID}\` after the T/F stem/answer-format change.`,
    `- Models: ${byModel.map((m) => m.key).join(", ")}; all four evaluated all 225 objective items.`,
    `- DeepSeek non-correct answers: ${dsWrong.length}; attributed: ${analysis.length}.`,
    `- Attribution: model \`deepseek-v4.1-flash\` re-reads the exact block text and the public question, checks all assumptions/formulas, then classifies each error as \`model\`, \`question\`, or \`both\`.`,
    ``, `## Verdict summary`, ``,
    `| attribution | count |`, `|---|---:|`,
    ...["model", "question", "both", "unclassified"].map((f) => `| ${f} | ${attrSummary.byFault[f]} |`), ``,
    `| model | scope | correct | partial | wrong | error | accuracy |`, `|---|---|---:|---:|---:|---:|---:|`,
    ...byModel.map((m) => `| ${m.name} (\`${m.key}\`) | ${m.scope} | ${m.correct} | ${m.partial} | ${m.wrong} | ${m.errors} | ${m.accuracy == null ? "–" : m.accuracy + "%"} |`), ``,
    `## DS wrong / partial answers`, ``,
  ];
  if (!analysis.length) reportLines.push(`No DeepSeek non-correct answers in this round.`);
  for (const x of analysis) {
    reportLines.push(`### ${x.questionId} — ${x.sectionKey} / block ${x.blockIndex} — ${x.kind}`, ``);
    reportLines.push(`**Fault:** \`${x.fault}\`${x.confidence ? ` (confidence: ${x.confidence})` : ""}`, ``);
    reportLines.push(`**Question:** ${x.question}`);
    if (x.options?.length) reportLines.push(``, x.options.map((o) => `- ${o.label}. ${o.text}`).join("\n"));
    reportLines.push(``, `**Reference:** ${x.referenceAnswer}`, ``, `**DeepSeek answer (raw):**`, ``, "```", x.modelAnswer.slice(0, 3500), "```");
    reportLines.push(``, `**Analysis:** ${x.reason}`);
    if (x.missingAssumptions.length) reportLines.push(``, `**Missing assumptions:** ${x.missingAssumptions.join("; ")}`);
    if (x.modelError) reportLines.push(``, `**Model error:** ${x.modelError}`);
    if (x.questionDefect) reportLines.push(``, `**Question defect:** ${x.questionDefect}`);
    if (x.suggestedQuestionFix) reportLines.push(``, `**Suggested fix:** ${x.suggestedQuestionFix}`);
    reportLines.push(``, `---`, ``);
  }
  const md = reportLines.join("\n").trimEnd() + "\n";
  fs.writeFileSync(path.join(mainDir, "ds-error-analysis.md"), md, "utf8");
  fs.mkdirSync(path.join(process.cwd(), "docs"), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), "docs", "chapter14-15-ds-error-analysis.md"), md, "utf8");

  const manifestPath = path.join(runDir, "manifest.json");
  const manifest = readJson(manifestPath, {}) || {};
  manifest.chapter1415BlockEval = {
    ...(manifest.chapter1415BlockEval || {}), evalId: MAIN_ID, questionCount: questions.length,
    models: byModel.map((m) => ({ key: m.key, accuracy: m.accuracy, errors: m.errors })),
    dsWrongCount: dsWrong.length, dsAttribution: attrSummary.byFault, completedAt, report: "docs/chapter14-15-ds-error-analysis.md",
    tfReevalEvalId: SUPP_ID, tfAnswerFormat: "answer-only true/false; no explanation", multiChoiceScoring: "exact set only; missing/extra wrong; no partial",
  };
  manifest.reviewStatus = "chapter14-15-block-qa-evaluated";
  writeJson(manifestPath, manifest);
  const stPath = path.join(runDir, "run-state.json"); const st = readJson(stPath, {}) || {};
  st.chapter1415BlockEval = manifest.chapter1415BlockEval; st.updatedAt = now(); writeJson(stPath, st);
  console.log(JSON.stringify({ models: byModel, dsWrong: dsWrong.length, attribution: attrSummary.byFault }, null, 2));
}
main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

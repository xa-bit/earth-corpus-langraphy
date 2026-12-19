"use strict";

/**
 * 三阶段科学推理流水线（独立于自检/简单测试）：
 * 1) 源关系提取 → 2) 推理生成 + Thinking 关系提取（A/B 双候选）→ 3) 关系诊断（逐候选）。
 * 产物：<outDir>/<stem>-three-stage.jsonl + <stem>-three-stage/<qa>/... 逐阶段 JSON。
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { chatCompletion } = require("./llm");
const { readJsonl, findQFile, toWorkRow } = require("./scanner");
const { processInParallel, sleep, nowIso, clip } = require("./util");
const { extractJsonFromLLMOutput } = require("./llm-util");
const { loadStagePrompt, md5 } = require("./stage-prompts");

const REL_LIMIT = 6000;
const RELATION_STATUS = new Set(["explicit", "necessary"]);
const THINKING_TYPES = new Set(["explicit", "implicit"]);
const VERDICTS = new Set(["usable", "usable_with_minor_issues", "not_usable"]);
const CATEGORIES = new Set(["unsupported_causal_link", "unsupported_material_provenance", "unsupported_functional_relationship", "transport_as_utilization", "general_mechanism_as_case_specific", "scientific_inaccuracy", "conceptual_scope_expansion", "conceptual_scope_narrowing", "unsupported_mechanistic_detail", "unnecessary_assumption", "under_explanation", "answer_paraphrase", "other"]);

function emptyUsage() { return { calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 }; }
function addUsage(a, b) { a.calls += b.calls; a.promptTokens += b.promptTokens; a.completionTokens += b.completionTokens; a.totalTokens += b.totalTokens; }
function parseJson(text) { try { return extractJsonFromLLMOutput(String(text || "")); } catch { return null; } }
function safeId(s) { return String(s || "qa").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120); }
function readJson(file) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } }
function writeJson(file, obj) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(obj, null, 2), "utf8"); }

function validateStage1(d, row) {
  const errors = [];
  if (!d || typeof d !== "object") return ["输出不是 JSON 对象"];
  if (String(d.qa_id || "") !== String(row.id)) errors.push("qa_id 不匹配");
  if (String(d.chunk_id || "") !== String(row.id)) errors.push("chunk_id 不匹配");
  if (!Array.isArray(d.source_relations)) errors.push("source_relations 不是数组");
  if (!Array.isArray(d.unestablished_relations)) errors.push("unestablished_relations 不是数组");
  if (errors.length) return errors;
  const ids = new Set();
  for (const [i, r] of d.source_relations.entries()) {
    if (!r || typeof r !== "object") { errors.push(`source_relations[${i}] 不是对象`); continue; }
    for (const k of ["id", "subject", "relation", "object", "direction", "evidence"]) if (!r[k]) errors.push(`source_relations[${i}] 缺少 ${k}`);
    if (r.id && ids.has(r.id)) errors.push(`source_relations id 重复: ${r.id}`);
    if (r.id) ids.add(r.id);
    if (!RELATION_STATUS.has(r.status)) errors.push(`source_relations[${i}] status 非法: ${r.status}`);
  }
  if (JSON.stringify({ source_relations: d.source_relations, unestablished_relations: d.unestablished_relations }).length > REL_LIMIT) errors.push("关系输出超过 6000 字符");
  return errors;
}

function validateStage2(d, row) {
  const errors = [];
  if (!d || typeof d !== "object") return ["输出不是 JSON 对象"];
  if (String(d.qa_id || "") !== String(row.id)) errors.push("qa_id 不匹配");
  if (!d.thinking || typeof d.thinking !== "string") errors.push("thinking 为空或不是字符串");
  if (!Array.isArray(d.thinking_relations)) errors.push("thinking_relations 不是数组");
  if (errors.length) return errors;
  const thinking = String(d.thinking || "");
  if (/\b(the passage|the text|the source|the reference answer|the generation task)\b/i.test(thinking)) {
    errors.push("thinking 提及 the passage / the text / the source / reference answer / generation task");
  }
  const normalize = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const nt = normalize(thinking);
  const ns = normalize(row._chunk);
  if (ns) {
    for (let i = 0; i + 60 <= nt.length; i++) {
      if (ns.includes(nt.slice(i, i + 60))) { errors.push("thinking 含原文连续片段（≥60 字符）"); break; }
    }
  }
  const ids = new Set();
  for (const [i, r] of d.thinking_relations.entries()) {
    if (!r || typeof r !== "object") { errors.push(`thinking_relations[${i}] 不是对象`); continue; }
    for (const k of ["id", "subject", "relation", "object", "direction", "expression"]) if (!r[k]) errors.push(`thinking_relations[${i}] 缺少 ${k}`);
    if (r.id && ids.has(r.id)) errors.push(`thinking_relations id 重复: ${r.id}`);
    if (r.id) ids.add(r.id);
    if (!THINKING_TYPES.has(r.type)) errors.push(`thinking_relations[${i}] type 非法: ${r.type}`);
  }
  if (JSON.stringify(d.thinking_relations).length > REL_LIMIT) errors.push("thinking_relations 超过 6000 字符");
  return errors;
}

function validateStage3(d, row, source, thinking) {
  const errors = [];
  if (!d || typeof d !== "object") return ["输出不是 JSON 对象"];
  if (String(d.qa_id || "") !== String(row.id)) errors.push("qa_id 不匹配");
  if (String(d.chunk_id || "") !== String(row.id)) errors.push("chunk_id 不匹配");
  for (const k of ["relation_comparisons", "missing_source_relations", "unsupported_connections", "issues"]) {
    if (!Array.isArray(d[k])) errors.push(`${k} 不是数组`);
  }
  if (!VERDICTS.has(d.overall_verdict)) errors.push(`overall_verdict 非法: ${d.overall_verdict}`);
  if (errors.length) return errors;
  const sourceIds = new Set((source.source_relations || []).map((r) => String(r.id)));
  const thinkingIds = new Set((thinking.thinking_relations || []).map((r) => String(r.id)));
  for (const [i, c] of d.relation_comparisons.entries()) {
    if (!thinkingIds.has(String(c.thinking_relation_id))) errors.push(`relation_comparisons[${i}] thinking_relation_id 未找到`);
    for (const id of (c.matched_source_relation_ids || [])) if (!sourceIds.has(String(id))) errors.push(`relation_comparisons[${i}] source id 未找到: ${id}`);
    if (!["valid", "uncertain", "invalid"].includes(c.scientific_validity)) errors.push(`relation_comparisons[${i}] validity 非法`);
    if (!["supported", "general_background", "unsupported", "contradicted"].includes(c.evidence_fidelity)) errors.push(`relation_comparisons[${i}] evidence_fidelity 非法`);
    if (!["necessary", "helpful", "merely_related", "unnecessary"].includes(c.explanatory_necessity)) errors.push(`relation_comparisons[${i}] necessity 非法`);
  }
  for (const [i, m] of d.missing_source_relations.entries()) if (!sourceIds.has(String(m.source_relation_id))) errors.push(`missing_source_relations[${i}] id 未找到`);
  for (const [i, iss] of d.issues.entries()) {
    if (!CATEGORIES.has(iss.category)) errors.push(`issues[${i}] category 非法: ${iss.category}`);
    if (!["major", "minor", "informational"].includes(iss.severity)) errors.push(`issues[${i}] severity 非法`);
  }
  if (d.issues.some((i) => i.severity === "major") && d.overall_verdict === "usable") errors.push("存在 major issue 但 verdict=usable");
  if (JSON.stringify({ relation_comparisons: d.relation_comparisons, missing_source_relations: d.missing_source_relations, unsupported_connections: d.unsupported_connections, issues: d.issues, overall_verdict: d.overall_verdict, verdict_reason: d.verdict_reason }).length > REL_LIMIT) errors.push("诊断关系输出超过 6000 字符");
  return errors;
}

async function callJsonStage({ prompt, model, temperature, validator, rawFile, artifactFile, cacheKey, promptMd5, usage, stage, log, acceptInvalid = false }) {
  const cached = readJson(artifactFile);
  if (cached && cached.cache_key === cacheKey && cached.data) return { data: cached.data, usage: emptyUsage(), cached: true };
  const u = emptyUsage();
  const started = Date.now();
  const attempt = 1;
  let parsed = null;
  let errors = [];
  try {
    const out = await chatCompletion({ ...model, temperature }, prompt, { timeoutMs: 600000, onUsage: (x) => { if (x) { u.calls += 1; u.promptTokens += x.promptTokens || 0; u.completionTokens += x.completionTokens || 0; u.totalTokens += x.totalTokens || 0; } } });
    addUsage(usage, u);
    parsed = parseJson(out);
    errors = parsed ? validator(parsed) : ["JSON 解析失败"];
    fs.mkdirSync(path.dirname(rawFile), { recursive: true });
    fs.appendFileSync(rawFile, JSON.stringify({ stage, attempt, at: nowIso(), errors, raw: String(out || "").slice(0, 200000) }) + "\n", "utf8");
  } catch (e) {
    fs.mkdirSync(path.dirname(rawFile), { recursive: true });
    fs.appendFileSync(rawFile, JSON.stringify({ stage, attempt, at: nowIso(), errors: [e.message], raw: "" }) + "\n", "utf8");
    throw new Error(`${stage} 调用失败: ${e.message}`);
  }
  if (errors.length && !acceptInvalid) throw new Error(`${stage} 失败: ${errors.join("; ")}`);
  writeJson(artifactFile, { cache_key: cacheKey, prompt_md5: promptMd5, model: model.modelName || model.modelId || "", temperature, created_at: nowIso(), duration_ms: Date.now() - started, usage: u, validation_ok: errors.length === 0, validation_errors: errors, data: parsed });
  if (log) log(`    ${stage} 完成${errors.length ? "（校验未通过，已记录供人工分析）" : ""}`);
  return { data: parsed, usage: u, cached: false, invalid: errors.length > 0, errors };
}

function loadRows(entry, settings, log) {
  const qaRows = readJsonl(entry.qaPath).filter((r) => r && r.question && r.answer);
  if (entry.questionLimit > 0) qaRows.length = Math.min(qaRows.length, entry.questionLimit);
  if (!qaRows.length) throw new Error("答案文件为空或缺 question/answer: " + entry.qaPath);
  const { path: qPath, rows: qRows } = findQFile(entry.qaPath, entry.qFile);
  const chunkMap = new Map(qRows.map((r) => [r.id, String(r.chunkContent || "").trim()]));
  const rows = qaRows.map((r) => toWorkRow(r, chunkMap.get(r.id) || ""));
  log(`三阶段：${rows.length} 行；chunk 来源 ${qPath ? path.basename(qPath) : "无"}`);
  return { rows, qPath };
}

async function processThreeStage({ entry, settings, log = () => {}, stop = { stopped: false } }) {
  const started = Date.now();
  const outDir = entry.outDir || path.dirname(entry.qaPath);
  const stem = entry.stem;
  fs.mkdirSync(outDir, { recursive: true });
  const models = settings.models || {};
  const genModel = models[(settings.pipeline && settings.pipeline.reasoningGen && settings.pipeline.reasoningGen.modelKey) || "primary"] || models.primary;
  const judgeModel = models.judge || genModel;
  if (!genModel || !genModel.endpoint) throw new Error("生成模型未配置 endpoint");
  const p1 = loadStagePrompt("source_relation_extraction");
  const p2 = loadStagePrompt("reasoning_generation");
  const p3 = loadStagePrompt("reasoning_relation_diagnosis");
  const { rows, qPath } = loadRows(entry, settings, log);
  const root = path.join(outDir, `${stem}-three-stage`);
  const tokens = { source: emptyUsage(), generationA: emptyUsage(), generationB: emptyUsage(), diagnosisA: emptyUsage(), diagnosisB: emptyUsage() };
  const stats = { rows: rows.length, stage1Failed: 0, stage2Failed: 0, stage3Failed: 0, validationIssues: 0, cached: 0 };
  const outputs = new Array(rows.length);
  const rowConcurrency = Math.max(1, (settings.pipeline && settings.pipeline.reasoningGen && settings.pipeline.reasoningGen.concurrency) | 0 || 1);
  let done = 0;

  await processInParallel(rows, async (row) => {
    const index = rows.indexOf(row);
    if (stop.stopped) return;
    const qaDir = path.join(root, safeId(row.id));
    const sourceFile = path.join(qaDir, "source_relations.json");
    const rawFile = path.join(qaDir, "raw_attempts.jsonl");
    const sourceKey = md5([p1.md5, genModel.modelName || genModel.modelId, settings.temperatureA, row.id, row.question, row.answer, row._chunk].join("\n"));
    const base = { qa_id: row.id, chunk_id: row.id, question: row.question, answer: row.answer };
    const rec = { ...base, id: row.id, source: null, candidates: {}, errors: [] };
    try {
      const sourceRes = await callJsonStage({
        prompt: p1.text.split("{{qa_id}}").join(row.id).split("{{chunk_id}}").join(row.id).split("{{text}}").join(clip(row._chunk, 12000)).split("{{question}}").join(row.question).split("{{answer}}").join(row.answer),
        model: genModel, temperature: Number(settings.temperatureA), validator: (d) => validateStage1(d, row),
        rawFile, artifactFile: sourceFile, cacheKey: sourceKey, promptMd5: p1.md5, usage: tokens.source, stage: "stage1", log, acceptInvalid: true,
      });
      rec.source = sourceRes.data;
      if (sourceRes.invalid) { stats.validationIssues = (stats.validationIssues || 0) + 1; rec.errors.push({ stage: 1, error: "校验未通过（已保留供人工分析）: " + sourceRes.errors.join("; ") }); }
      if (sourceRes.cached) stats.cached++;
    } catch (e) {
      stats.stage1Failed++;
      rec.errors.push({ stage: 1, error: e.message });
      log(`  ✗ 阶段1失败 ${row.id}: ${e.message}`);
    }

    for (const slot of ["A", "B"]) {
      if (!rec.source) break;
      const temp = slot === "A" ? Number(settings.temperatureA) : Number(settings.temperatureB);
      const candDir = path.join(qaDir, `candidate_${slot}`);
      const thinkFile = path.join(candDir, "thinking.json");
      const diagFile = path.join(candDir, "diagnosis.json");
      const sourceRel = JSON.stringify(rec.source.source_relations || []);
      const unest = JSON.stringify(rec.source.unestablished_relations || []);
      const genKey = md5([p2.md5, genModel.modelName || genModel.modelId, temp, row.id, row.question, row.answer, row._chunk, sourceRel, unest].join("\n"));
      const cand = { status: "pending", thinking: null, thinking_relations: null, diagnosis: null };
      try {
        const genRes = await callJsonStage({
          prompt: p2.text.split("{{qa_id}}").join(row.id).split("{{chunk_id}}").join(row.id).split("{{text}}").join(clip(row._chunk, 12000)).split("{{question}}").join(row.question).split("{{answer}}").join(row.answer).split("{{source_relations}}").join(sourceRel).split("{{unestablished_relations}}").join(unest),
          model: genModel, temperature: temp, validator: (d) => validateStage2(d, row),
          rawFile, artifactFile: thinkFile, cacheKey: genKey, promptMd5: p2.md5, usage: tokens["generation" + slot], stage: `stage2${slot}`, log, acceptInvalid: true,
        });
        cand.thinking = genRes.data.thinking;
        cand.thinking_relations = genRes.data.thinking_relations;
        cand.status = "generated";
        if (genRes.cached) stats.cached++;
      } catch (e) {
        stats.stage2Failed++;
        cand.status = "generation_failed";
        cand.error = e.message;
        rec.errors.push({ stage: 2, candidate: slot, error: e.message });
        log(`  ✗ 阶段2${slot}失败 ${row.id}: ${e.message}`);
      }
      if (cand.status === "generated") {
        const diagKey = md5([p3.md5, judgeModel.modelName || judgeModel.modelId, row.id, row.question, row.answer, row._chunk, sourceRel, unest, cand.thinking, JSON.stringify(cand.thinking_relations)].join("\n"));
        try {
          const diagRes = await callJsonStage({
            prompt: p3.text.split("{{qa_id}}").join(row.id).split("{{chunk_id}}").join(row.id).split("{{text}}").join(clip(row._chunk, 12000)).split("{{question}}").join(row.question).split("{{answer}}").join(row.answer).split("{{source_relations}}").join(sourceRel).split("{{unestablished_relations}}").join(unest).split("{{thinking}}").join(cand.thinking).split("{{thinking_relations}}").join(JSON.stringify(cand.thinking_relations)),
            model: judgeModel, temperature: Number(judgeModel.temperature ?? 0.2), validator: (d) => validateStage3(d, row, rec.source, cand),
            rawFile, artifactFile: diagFile, cacheKey: diagKey, promptMd5: p3.md5, usage: tokens["diagnosis" + slot], stage: `stage3${slot}`, log, acceptInvalid: true,
          });
          cand.diagnosis = diagRes.data;
          cand.status = "diagnosed";
          if (diagRes.cached) stats.cached++;
        } catch (e) {
          stats.stage3Failed++;
          cand.status = "diagnosis_failed";
          cand.error = e.message;
          rec.errors.push({ stage: 3, candidate: slot, error: e.message });
          log(`  ✗ 阶段3${slot}失败 ${row.id}: ${e.message}`);
        }
      }
      rec.candidates[slot] = cand;
    }
    rec.reasoningA = (rec.candidates.A && rec.candidates.A.thinking) || "";
    rec.reasoningB = (rec.candidates.B && rec.candidates.B.thinking) || "";
    rec.threeStage = true;
    outputs[index] = rec;
    done++;
    if (done % 2 === 0 || done === rows.length) log(`  三阶段进度 ${done}/${rows.length}`);
  }, Math.max(1, (settings.concurrency | 0) || 1, rowConcurrency));

  // 落盘：保留失败阶段与上游成功产物
  const outFile = path.join(outDir, `${stem}-three-stage.jsonl`);
  const publicRows = outputs.filter(Boolean).map((r) => ({ ...r }));
  fs.writeFileSync(outFile, publicRows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
  const usageTotal = Object.fromEntries(Object.entries(tokens).map(([k, v]) => [k, v]));
  const meta = {
    tool: "qa-r-three-stage", version: 1, stem, qaPath: entry.qaPath, qPath: qPath || null, outDir, outFile,
    createdAt: nowIso(), durationSec: Math.round((Date.now() - started) / 1000), partial: !!stop.stopped,
    models: {
      generation: { id: genModel.modelId || null, name: genModel.modelName || null, reasoningId: genModel.reasoningId || null },
      diagnosis: { id: judgeModel.modelId || null, name: judgeModel.modelName || null, reasoningId: judgeModel.reasoningId || null },
    },
    prompts: { stage1: { md5: p1.md5, chars: p1.chars }, stage2: { md5: p2.md5, chars: p2.chars }, stage3: { md5: p3.md5, chars: p3.chars } },
    counts: stats, tokenUsage: { stages: usageTotal },
    limits: { relation_artifact_chars: REL_LIMIT },
    note: "三阶段独立：源关系 → 推理+关系 → 逐候选诊断；候选全保留，不自动选择/改写。",
  };
  fs.writeFileSync(path.join(outDir, `${stem}-three-stage-meta.json`), JSON.stringify(meta, null, 2), "utf8");
  const reportFile = writeThreeStageReport(outDir, stem, publicRows, meta);
  meta.reportFile = reportFile;
  fs.writeFileSync(path.join(outDir, `${stem}-three-stage-meta.json`), JSON.stringify(meta, null, 2), "utf8");
  log(`三阶段完成：${outFile}；汇总 ${reportFile}（${publicRows.length} 行；stage1 失败 ${stats.stage1Failed}，stage2 失败 ${stats.stage2Failed}，stage3 失败 ${stats.stage3Failed}）`);
  return { ok: true, outFile, reportFile, meta, rows: publicRows };
}

function mdCell(s) {
  return String(s ?? "").replace(/\|/g, "\\|").replace(/\n+/g, " ").slice(0, 500);
}

function modelLabel(v) {
  if (!v) return "—";
  if (typeof v === "string") return v;
  return `${v.id || v.name || "—"}${v.reasoningId ? " · " + v.reasoningId : ""}${v.name && v.id && v.name !== v.id ? `（显示名 ${v.name}）` : ""}`;
}

function renderThreeStageReport(rows, meta) {
  const lines = [];
  const c = meta.counts || {};
  lines.push(`# 三阶段推理汇总 / Three-stage Scientific Reasoning Report — ${meta.stem}`, "");
  const local = meta.createdAt ? new Date(meta.createdAt).toLocaleString("zh-CN", { hour12: false, timeZoneName: "short" }) : "—";
  lines.push(`- 生成时间 / created: ${meta.createdAt || "—"}（UTC）· 本地 / local: ${local}`);
  lines.push(`- 输入 / input: ${meta.qaPath || "—"}`);
  lines.push(`- 输出 / output: ${meta.outFile || "—"}`);
  lines.push(`- 行数 / rows: ${c.rows || rows.length} · stage1 失败 ${c.stage1Failed || 0} · stage2 失败 ${c.stage2Failed || 0} · stage3 失败 ${c.stage3Failed || 0} · cache 命中 ${c.cached || 0}`);
  lines.push(`- 模型 / models: generation=${modelLabel(meta.models && meta.models.generation)} · diagnosis=${modelLabel(meta.models && meta.models.diagnosis)}`);
  lines.push(`- 提示词 / prompts: stage1 ${(meta.prompts && meta.prompts.stage1 && meta.prompts.stage1.md5) || "—"}（${(meta.prompts && meta.prompts.stage1 && meta.prompts.stage1.chars) || "—"}）· stage2 ${(meta.prompts && meta.prompts.stage2 && meta.prompts.stage2.md5) || "—"}（${(meta.prompts && meta.prompts.stage2 && meta.prompts.stage2.chars) || "—"}）· stage3 ${(meta.prompts && meta.prompts.stage3 && meta.prompts.stage3.md5) || "—"}（${(meta.prompts && meta.prompts.stage3 && meta.prompts.stage3.chars) || "—"}）`);
  lines.push(`- 关系输出上限 / relation limit: ${(meta.limits && meta.limits.relation_artifact_chars) || 6000} 字符 / chars`, "");
  lines.push("> 三阶段独立：源关系 → 推理 + Thinking 关系（A/B）→ 逐候选诊断；候选全保留，不自动选择、不改写 Thinking。", "");

  lines.push("## 总览 / Overview", "");
  lines.push("| QA | Source relations | A verdict | B verdict | 错误 / errors |");
  lines.push("|---|---:|---|---|---|");
  for (const r of rows) {
    const a = (r.candidates && r.candidates.A && r.candidates.A.diagnosis && r.candidates.A.diagnosis.overall_verdict) || (r.candidates && r.candidates.A && r.candidates.A.status) || "—";
    const b = (r.candidates && r.candidates.B && r.candidates.B.diagnosis && r.candidates.B.diagnosis.overall_verdict) || (r.candidates && r.candidates.B && r.candidates.B.status) || "—";
    lines.push(`| ${mdCell(r.qa_id)} | ${((r.source && r.source.source_relations) || []).length} | ${a} | ${b} | ${(r.errors || []).length ? (r.errors || []).map((e) => mdCell(e.stage + ": " + e.error)).join("; ") : "—"} |`);
  }
  lines.push("");

  lines.push("## Stage 1 — 源关系 / Source relations", "");
  for (const r of rows) {
    lines.push(`### ${r.qa_id}`, "");
    lines.push(`- 问题 / question: ${mdCell(r.question)}`);
    lines.push(`- 参考答案 / answer: ${mdCell(r.answer)}`);
    const src = (r.source && r.source.source_relations) || [];
    const un = (r.source && r.source.unestablished_relations) || [];
    lines.push(`- 关系数 / relations: ${src.length} · 未确立 / unestablished: ${un.length}`, "");
    for (const s of src) {
      lines.push(`- **${s.id}** ${mdCell(s.subject)} — ${mdCell(s.relation)} → **${mdCell(s.object)}**（${mdCell(s.direction)}；${s.status}）`);
      if (s.evidence) lines.push(`  - evidence: ${mdCell(s.evidence)}`);
    }
    if (un.length) {
      lines.push("", "**未确立关系 / unestablished**", "");
      for (const u of un) lines.push(`- ${mdCell(u.subject)} — ${mdCell(u.relation)} → ${mdCell(u.object)}：${mdCell(u.reason)}`);
    }
    lines.push("");
  }

  lines.push("## Stage 2/3 — 推理与诊断 / Reasoning and diagnosis", "");
  for (const r of rows) {
    lines.push(`### ${r.qa_id}`, "");
    for (const slot of ["A", "B"]) {
      const cand = (r.candidates && r.candidates[slot]) || null;
      lines.push(`#### Candidate ${slot}`, "");
      if (!cand) { lines.push("- 无候选记录 / no candidate record", ""); continue; }
      lines.push(`- 状态 / status: ${cand.status || "—"}`);
      if (cand.thinking) {
        lines.push(`- Thinking: ${cand.thinking.length} 字符 / chars`);
        lines.push("", "```text", cand.thinking, "```", "");
      }
      if (cand.thinking_relations) {
        lines.push(`- Thinking relations: ${cand.thinking_relations.length}`, "");
        for (const t of cand.thinking_relations) lines.push(`- **${t.id}** ${mdCell(t.subject)} — ${mdCell(t.relation)} → ${mdCell(t.object)}（${mdCell(t.direction)}；${t.type}）`);
        lines.push("");
      }
      const d = cand.diagnosis || null;
      if (d) {
        lines.push(`- 可用性 / verdict: **${d.overall_verdict || "—"}**`);
        if (d.verdict_reason) lines.push(`- 理由 / reason: ${mdCell(d.verdict_reason)}`);
        const comps = d.relation_comparisons || [];
        lines.push(`- 关系比较 / comparisons: ${comps.length} · 缺失源关系 / missing: ${(d.missing_source_relations || []).length} · 无依据连接 / unsupported: ${(d.unsupported_connections || []).length} · issues: ${(d.issues || []).length}`);
        if (comps.length) {
          lines.push("", "**关系比较 / relation comparisons**", "");
          for (const c of comps) lines.push(`- ${c.thinking_relation_id} → ${(c.matched_source_relation_ids || []).join(", ") || "—"} · ${c.scientific_validity}/${c.evidence_fidelity}/${c.explanatory_necessity} · ${mdCell(c.diagnosis)}`);
        }
        if ((d.missing_source_relations || []).length) {
          lines.push("", "**缺失源关系 / missing source relations**", "");
          for (const m of d.missing_source_relations) lines.push(`- ${m.source_relation_id}（${m.importance}）：${mdCell(m.description)}`);
        }
        if ((d.unsupported_connections || []).length) {
          lines.push("", "**无依据连接 / unsupported connections**", "");
          for (const u of d.unsupported_connections) lines.push(`- ${mdCell(u.upstream_process)} → ${mdCell(u.material_or_entity)} → ${mdCell(u.downstream_process)}：${mdCell(u.reason)}`);
        }
        if ((d.issues || []).length) {
          lines.push("", "**问题 / issues**", "");
          for (const i of d.issues) lines.push(`- [${i.severity}][${i.category}] ${mdCell(i.description)}`);
        }
        if (d.self_check) lines.push("", `- self_check: ${d.self_check.ok ? "ok" : "failed"}${(d.self_check.findings || []).length ? " — " + mdCell((d.self_check.findings || []).join("; ")) : ""}`);
      } else if (cand.error) {
        lines.push(`- 错误 / error: ${mdCell(cand.error)}`);
      }
      lines.push("");
    }
  }

  lines.push("## Token 用量 / Token usage", "");
  const stages = (meta.tokenUsage && meta.tokenUsage.stages) || {};
  lines.push("| Stage | Calls | Prompt | Completion | Total |");
  lines.push("|---|---:|---:|---:|---:|");
  for (const [k, v] of Object.entries(stages)) lines.push(`| ${k} | ${v.calls || 0} | ${v.promptTokens || 0} | ${v.completionTokens || 0} | ${v.totalTokens || 0} |`);
  lines.push("");
  if ((c.stage1Failed || 0) + (c.stage2Failed || 0) + (c.stage3Failed || 0) > 0) {
    lines.push("## 失败 / Failures", "");
    for (const r of rows) for (const e of (r.errors || [])) lines.push(`- ${r.qa_id} · stage ${e.stage}${e.candidate ? " / " + e.candidate : ""}: ${mdCell(e.error)}`);
    lines.push("");
  }
  lines.push("> 说明：完整逐阶段 JSON 见同名目录；Thinking 未按 6,000 字符截断，只有关系/诊断结构受上限约束。", "");
  return lines.join("\n") + "\n";
}

function writeThreeStageReport(outDir, stem, rows, meta) {
  const md = renderThreeStageReport(rows, meta);
  const reportFile = path.join(outDir, `${stem}-three-stage-report.md`);
  fs.writeFileSync(reportFile, md, "utf8");
  // 固定入口，便于 UI/人工直接打开最近一次三阶段运行
  fs.writeFileSync(path.join(outDir, "three_stage_report.md"), md, "utf8");
  return reportFile;
}


module.exports = { processThreeStage, REL_LIMIT, validateStage1, validateStage2, validateStage3, renderThreeStageReport, writeThreeStageReport };

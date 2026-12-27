"use strict";

/**
 * QA-R 流水线（三阶段 thinking 生成）：Q-A-Factual 产物（-qa.jsonl：question/answer/自查结果）
 * + 家族布局回推的 -q.jsonl（chunkContent）作为事实边界。
 *   Stage 1 thinking_prepare  整理上游已有的科学分析 → 结构化推理计划（JSON）
 *   Stage 2 thinking_generate 计划 → <think> 思考文本（不传 chunk 与上游输出）
 *   Stage 3 thinking_validate 仅格式/结构校验与最小修正（不碰科学内容）
 *   → 推理计划、草稿、校验结果、最终 thinking 全量落盘；每阶段可独立重跑。
 *
 * Q-A-Factual 负责科学分析（提取、纠错、回答）；QA-R 负责把它组织成简洁的思考段。
 * 历史兼容：既有 -qa-r.jsonl 中的旧字段（reasoningA/B、订正版、review、chosen/notes）在续跑
 * 合并时原样保留，不重新生成、不删除。
 *
 * 产物：<outDir>/<stem>-qa-r.jsonl（question/answer/thinkingPlan/thinkingDraft/
 *       thinkingValidation/thinking + 历史字段透传）
 *       + <outDir>/<stem>-qa-r-meta.json（运行元数据与 token 用量）
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const { chatCompletion } = require("./llm");
const {
  getThinkingPrepareTemplate,
  getThinkingGenerateTemplate,
  getThinkingValidateTemplate,
  extractJson,
  fillTemplate,
} = require("./prompts");
const { readJsonl, findQFile, toWorkRow } = require("./scanner");
const { processInParallel, sleep, nowIso, clip } = require("./util");
const { writeThinkingReport, writeEnglishQAReport } = require("./thinking-report");
const { thinkingTypeDirective } = require("../../common/question-budget");

function md5(s) {
  return crypto.createHash("md5").update(String(s)).digest("hex");
}

function hasText(s) {
  return typeof s === "string" && s.trim().length > 0;
}

/** 纯代码复核 <think> 结构：恰好一个开/闭标签、内容在内部、标签外无正文。 */
function validateThinkFormat(text) {
  const raw = String(text || "");
  const opens = (raw.match(/<think>/g) || []).length;
  const closes = (raw.match(/<\/think>/g) || []).length;
  const start = raw.indexOf("<think>");
  const end = raw.lastIndexOf("</think>");
  const issues = [];
  if (opens !== 1) issues.push(`<think> 出现 ${opens} 次（应恰好 1 次）`);
  if (closes !== 1) issues.push(`</think> 出现 ${closes} 次（应恰好 1 次）`);
  if (start < 0 || end < 0 || end <= start) issues.push("标签顺序/配对错误");
  if (start >= 0 && end > start) {
    const outside = (raw.slice(0, start) + raw.slice(end + "</think>".length)).trim();
    if (outside) issues.push("标签外存在无关正文");
    if (!raw.slice(start + "<think>".length, end).trim()) issues.push("标签内 thinking 为空");
  }
  return { valid: issues.length === 0, issues };
}

/**
 * Deterministic envelope-only repair for the common model slip: a complete
 * thinking draft arrives without its outer  thinking wrapper (possibly wrapped
 * in a stray pair of JSON-object braces), or with only one side of the tag.
 * Only outer whitespace/tags/braces are touched; scientific content is kept
 * byte-for-byte. Ambiguous or structurally complex cases return null and fall
 * back to the LLM format validator.
 */
function repairThinkEnvelope(text) {
  const OPEN = "<" + "think>";
  const CLOSE = "</" + "think>";
  const raw = String(text || "").trim();
  if (!raw) return null;
  const opens = raw.split(OPEN).length - 1;
  const closes = raw.split(CLOSE).length - 1;
  if (opens === 1 && closes === 1) return null; // already has both; let validator decide
  if (opens > 1 || closes > 1) return null;
  if (opens === 1 || closes === 1) {
    if (opens === 1 && closes === 0) {
      const start = raw.indexOf(OPEN);
      const outsideBefore = raw.slice(0, start).trim();
      const inner = raw.slice(start + OPEN.length).trim();
      if (outsideBefore || !inner || inner.includes(CLOSE)) return null;
      const fixed = OPEN + "\n" + inner + "\n" + CLOSE;
      return validateThinkFormat(fixed).valid ? fixed : null;
    }
    if (opens === 0 && closes === 1) {
      const end = raw.lastIndexOf(CLOSE);
      const inner = raw.slice(0, end).trim();
      const outsideAfter = raw.slice(end + CLOSE.length).trim();
      if (outsideAfter || !inner || inner.includes(OPEN)) return null;
      const fixed = OPEN + "\n" + inner + "\n" + CLOSE;
      return validateThinkFormat(fixed).valid ? fixed : null;
    }
    return null;
  }
  // No tags at all: wrap a non-empty draft, first stripping a stray outer JSON
  // object wrapper written on their own first/last lines by the generator.
  let inner = raw;
  if (/^\{\s*\n/.test(inner) && /\n\s*\}$/.test(inner)) {
    inner = inner.replace(/^\{\s*\n/, "").replace(/\n\s*\}$/, "").trim();
  }
  if (!inner || inner.includes(OPEN) || inner.includes(CLOSE)) return null;
  const fixed = OPEN + "\n" + inner + "\n" + CLOSE;
  return validateThinkFormat(fixed).valid ? fixed : null;
}

function createTokenTracker() {
  const empty = () => ({ calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 });
  const stages = {
    thinkingPrepare: empty(), // Stage 1 推理计划（A+B 合计）
    thinkingGenerate: empty(), // Stage 2 thinking 文本（A+B 合计）
    thinkingValidate: empty(), // Stage 3 格式校验（A+B 合计）
  };
  return {
    stages,
    sink(stage) {
      const s = stages[stage];
      return (u) => {
        if (!u) return;
        s.calls += 1;
        s.promptTokens += u.promptTokens;
        s.completionTokens += u.completionTokens;
        s.totalTokens += u.totalTokens;
      };
    },
    total() {
      const t = empty();
      for (const s of Object.values(stages)) {
        t.calls += s.calls;
        t.promptTokens += s.promptTokens;
        t.completionTokens += s.completionTokens;
        t.totalTokens += s.totalTokens;
      }
      return t;
    },
  };
}

function fmtTokens(s) {
  return `${s.totalTokens} tok（入 ${s.promptTokens} / 出 ${s.completionTokens}，${s.calls} 次）`;
}

/** 载入工作行：读 -qa.jsonl + 回推 -q.jsonl 的 chunkContent */
function loadWorkRows(entry, log) {
  const qaRows = readJsonl(entry.qaPath).filter((r) => r && r.question && r.answer);
  if (entry.questionLimit > 0) qaRows.length = Math.min(qaRows.length, entry.questionLimit);
  if (!qaRows.length) throw new Error("答案文件为空或缺 question/answer 字段: " + entry.qaPath);
  const { path: qPath, rows: qRows } = findQFile(entry.qaPath, entry.qFile);
  const chunkMap = new Map(qRows.map((r) => [r.id, String(r.chunkContent || "").trim()]));
  if (qPath) {
    const joined = qaRows.filter((r) => chunkMap.has(r.id)).length;
    log(`参考材料来源 / chunk source: ${path.basename(qPath)}（${qRows.length} 行；题-块关联 ${joined}/${qaRows.length}）`);
  } else {
    log(`⚠ 未找到配套 -q.jsonl（可用 --q-file 或设置指定）：按无参考材料生成（事实边界仅剩 answer）`);
  }
  const rows = qaRows.map((r) => toWorkRow(r, chunkMap.get(r.id) || ""));
  return { rows, qPath, total: qaRows.length };
}

/** 上游阶段输出文本：优先读取 -qa.jsonl 的 answer_pipeline（stage_1..4 全部输出），并附 selfCheck。 */
function stageOutputsOf(row) {
  const bits = [];
  const ap = row._answerPipeline;
  if (ap && typeof ap === "object") {
    bits.push("Upstream Q-A-Factual answer_pipeline:");
    for (const [stage, data] of Object.entries(ap)) {
      if (!data || typeof data !== "object") continue;
      bits.push(`\n## ${stage} (status=${data.status || "unknown"})`);
      if (data.prompt_id) bits.push(`prompt_id: ${data.prompt_id}`);
      if (data.prompt_version) bits.push(`prompt_version: ${data.prompt_version}`);
      if (data.model) bits.push(`model: ${data.model}`);
      if (data.output !== undefined && data.output !== null) {
        bits.push(typeof data.output === "string" ? data.output : JSON.stringify(data.output, null, 2));
      }
      if (Array.isArray(data.warnings) && data.warnings.length) bits.push("warnings: " + JSON.stringify(data.warnings));
      if (data.error) bits.push("error: " + String(data.error));
      if ((data.output === undefined || data.output === null) && data.raw) bits.push("raw: " + String(data.raw).slice(0, 8000));
    }
  }
  const sc = row._selfCheck;
  if (sc && typeof sc === "object") {
    bits.push(`\n## upstream self-check\nformat self-check: ${JSON.stringify(sc)}`);
  }
  return bits.length ? bits.join("\n") : "";
}

/** Stage 1 新五字段 schema 校验（严格：不允许旧字段/额外顶层字段）。 */
function validateThinkingPlan(plan) {
  const errors = [];
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) return ["计划不是 JSON 对象"];
  const keys = ["question_target", "key_facts", "reasoning_steps", "must_preserve", "unresolved_or_excluded"];
  const extra = Object.keys(plan).filter((k) => !keys.includes(k));
  if (extra.length) errors.push("存在额外顶层字段: " + extra.join(", "));
  for (const k of keys) if (!(k in plan)) errors.push("缺少字段: " + k);
  if (!String(plan.question_target || "").trim()) errors.push("question_target 为空");
  if (!Array.isArray(plan.key_facts)) errors.push("key_facts 不是数组");
  else plan.key_facts.forEach((f, i) => {
    if (!f || typeof f !== "object") { errors.push(`key_facts[${i}] 不是对象`); return; }
    if (!f.content || !f.role) errors.push(`key_facts[${i}] 缺少 content/role`);
    if (!["source_explicit", "necessary_inference", "general_background", "conditional", "unresolved"].includes(f.status)) errors.push(`key_facts[${i}] status 非法: ${f.status}`);
  });
  if (!Array.isArray(plan.reasoning_steps)) errors.push("reasoning_steps 不是数组");
  else plan.reasoning_steps.forEach((s, i) => {
    if (!s || typeof s !== "object") { errors.push(`reasoning_steps[${i}] 不是对象`); return; }
    if (s.step == null || !s.purpose || !s.basis || !s.connection) errors.push(`reasoning_steps[${i}] 缺少 step/purpose/basis/connection`);
  });
  for (const k of ["must_preserve", "unresolved_or_excluded"]) {
    if (!Array.isArray(plan[k])) errors.push(`${k} 不是数组`);
    else if (plan[k].some((x) => typeof x !== "string")) errors.push(`${k} 含非字符串项`);
  }
  return errors;
}

/**
 * 处理单个 -qa.jsonl：三阶段 thinking 生成 + 落盘（阶段产物全保留，历史字段透传）。
 * @param {Object} p
 * @param {Object} p.entry  {stem, qaPath, qFile?, outDir, questionLimit}
 * @param {Object} p.settings
 * @param {Function} p.log
 * @param {Object} [p.stop]
 */
async function processFile({ entry, settings, log = () => {}, stop = { stopped: false } }) {
  const started = Date.now();
  const stem = entry.stem;
  const outDir = entry.outDir || path.dirname(entry.qaPath);
  const outFile = path.join(outDir, stem + "-qa-r.jsonl");
  fs.mkdirSync(outDir, { recursive: true });

  const stats = {
    stem,
    rows: 0,
    prepared: 0,
    generated: 0,
    validated: 0,
    formatFixed: 0,
    skipped: 0,
    prepareFailed: 0,
    generateFailed: 0,
    validateFailed: 0,
    partial: false,
  };
  const tokens = createTokenTracker();

  const models = settings.models;
  const pipelineCfg = settings.pipeline || {};
  const prepareModel = models[pipelineCfg.thinkingPrepare?.modelKey || "primary"];
  const generateModel = models[pipelineCfg.thinkingGenerate?.modelKey || "primary"];
  const validateModel = models[pipelineCfg.thinkingValidate?.modelKey || "judge"];
  if (!prepareModel || !prepareModel.endpoint) throw new Error("Stage 1 模型缺失或未配置 endpoint：pipeline.thinkingPrepare.modelKey");
  if (!generateModel || !generateModel.endpoint) throw new Error("Stage 2 模型缺失或未配置 endpoint：pipeline.thinkingGenerate.modelKey");
  if (!validateModel || !validateModel.endpoint) throw new Error("Stage 3 模型缺失或未配置 endpoint：pipeline.thinkingValidate.modelKey");

  const prepareTpl = getThinkingPrepareTemplate();
  const generateTpl = getThinkingGenerateTemplate();
  const validateTpl = getThinkingValidateTemplate();
  const questionTypeDirective = thinkingTypeDirective(settings.questionType || "");

  const { rows, qPath, total } = loadWorkRows({ ...entry, questionLimit: settings.questionLimit > 0 ? settings.questionLimit : entry.questionLimit }, log);

  // 幂等续跑：合并既有 -qa-r.jsonl（三阶段产物与历史字段按 id 回填，人工数据永不丢失）
  const prevMap = new Map();
  if (fs.existsSync(outFile)) {
    for (const prev of readJsonl(outFile)) {
      if (prev && prev.id) prevMap.set(prev.id, prev);
    }
  }
  const MERGE_KEYS = [
    "thinkingPlan",
    "thinkingDraft",
    "thinkingValidation",
    "thinking",
    // 历史字段透传（旧流水线产物；保留但不参与三阶段逻辑）
    "reasoningA",
    "reasoningACorrected",
    "reasoningB",
    "reasoningBCorrected",
    "reviewA",
    "reviewB",
    "chosen",
    "notes",
  ];
  if (prevMap.size) {
    let merged = 0;
    for (const row of rows) {
      const prev = prevMap.get(row.id);
      if (!prev) continue;
      for (const k of MERGE_KEYS) {
        if (prev[k] !== undefined && prev[k] !== null && prev[k] !== "") row[k] = prev[k];
      }
      merged++;
    }
    if (merged) log(`已合并既有产物 ${merged} 行（三阶段产物/历史字段/人工数据保留）`);
  }
  stats.rows = rows.length;
  log(`文献 ${clip(stem, 60)}：${rows.length}/${total} 行待处理（三阶段：prepare → generate → validate）`);

  const force = settings.force === true;
  const concurrency = Math.max(1, settings.concurrency | 0 || 1);
  const rowConcurrency = Math.max(1, (pipelineCfg.thinkingGenerate && pipelineCfg.thinkingGenerate.concurrency) | 0 || 1);
  let done = 0;

  await processInParallel(rows, async (row) => {
    if (stop.stopped) return;
    // 幂等续跑：最终 thinking 已存在且未强制 → 跳过（三阶段产物与人工数据不覆盖）
    if (!force && hasText(row.thinking)) {
      stats.skipped++;
      done++;
      if (done % 5 === 0 || done === rows.length) log(`  进度 ${done}/${rows.length}（已完成跳过 ${stats.skipped}）`);
      return;
    }
    const stageOutputs = stageOutputsOf(row);

    // Stage 1 · Thinking Preparation：整理推理计划（JSON）。失败 → Stage 2 不运行。
    if (force || !row.thinkingPlan) {
      if (row.thinkingPlan && !force) {
        // 已有计划（合并自历史）且未强制 → 复用
      } else {
        try {
          const out = await chatCompletion(prepareModel, fillTemplate(prepareTpl, {
            question: row.question,
            reference_answer: row.answer,
            source_chunk: clip(row._chunk, 6000),
            stage_outputs: stageOutputs,
            question_type_directive: questionTypeDirective,
          }), {
            timeoutMs: 600000,
            onUsage: tokens.sink("thinkingPrepare"),
          });
          const plan = extractJson(out);
          row.thinkingPlanRaw = String(out || "");
          const planErrors = plan ? validateThinkingPlan(plan) : ["JSON 解析失败"];
          if (planErrors.length) {
            stats.prepareFailed++;
            row.thinkingPlanError = planErrors.join("; ");
            row.thinkingPlan = null;
            log(`  ✗ Stage 1 五字段计划校验失败（未生成 thinking）：${clip(row.question, 50)} — ${planErrors.join("; ")}`);
            done++;
            return;
          }
          row.thinkingPlan = plan;
          row.thinkingPlanError = "";
          stats.prepared++;
        } catch (e) {
          stats.prepareFailed++;
          log(`  ✗ Stage 1 推理计划失败（未生成 thinking，重跑可补）：${clip(row.question, 50)} — ${e.message}`);
          done++;
          return;
        }
      }
    }

    // Stage 2 · Thinking Generation：计划 → <think> 文本（不传 chunk 与上游输出）。失败 → 保留计划。
    if (force || !hasText(row.thinkingDraft)) {
      try {
        const out = await chatCompletion(generateModel, fillTemplate(generateTpl, {
          question: row.question,
          reference_answer: row.answer,
          reasoning_plan: JSON.stringify(row.thinkingPlan, null, 2),
          question_type_directive: questionTypeDirective,
        }), {
          timeoutMs: 600000,
          onUsage: tokens.sink("thinkingGenerate"),
        });
        const text = String(out || "").trim();
        if (!hasText(text)) {
          stats.generateFailed++;
          log(`  ✗ Stage 2 thinking 生成为空（计划保留，重跑可补）：${clip(row.question, 50)}`);
          done++;
          return;
        }
        row.thinkingDraft = text;
        stats.generated++;
      } catch (e) {
        stats.generateFailed++;
        log(`  ✗ Stage 2 thinking 生成失败（计划保留，重跑可补）：${clip(row.question, 50)} — ${e.message}`);
        done++;
        return;
      }
    }

    // Stage 3 · Format validation：valid → byte-for-byte pass-through (no LLM); invalid → minimal repair.
    if (force || !row.thinkingValidation) {
      const original = String(row.thinkingDraft || "");
      const fmt = validateThinkFormat(original);
      if (fmt.valid) {
        row.thinking = original;
        row.thinkingValidation = { valid: true, issues: [], modified: false, mode: "code_pass_through" };
        stats.validated++;
      } else if (repairThinkEnvelope(original)) {
        // Deterministic outer-envelope wrap is safer and cheaper than asking
        // an LLM to "repair" an otherwise complete reasoning draft.
        row.thinking = repairThinkEnvelope(original);
        row.thinkingValidation = { valid: true, issues: fmt.issues, modified: true, mode: "code_minimal_repair" };
        stats.formatFixed++;
        stats.validated++;
      } else {
        try {
          const out = await chatCompletion(validateModel, fillTemplate(validateTpl, { thinking: original }), {
            timeoutMs: 300000,
            onUsage: tokens.sink("thinkingValidate"),
          });
          const parsed = extractJson(out);
          if (!parsed || typeof parsed !== "object") {
            stats.validateFailed++;
            row.thinkingValidation = { valid: false, issues: [...fmt.issues, "validation output unparseable"], modified: false, mode: "code_fallback" };
            row.thinking = original;
            log(`  ⚠ Stage 3 校验输出无法解析（保留原草稿，不重跑）：${clip(row.question, 40)}`);
          } else {
            const corrected = String(parsed.corrected_thinking ?? "");
            const cFmt = validateThinkFormat(corrected);
            const issues = [...fmt.issues, ...(Array.isArray(parsed.issues) ? parsed.issues.map(String) : [])];
            if (cFmt.valid) {
              row.thinking = corrected;
              row.thinkingValidation = { valid: true, issues, modified: corrected !== original, mode: "llm_minimal_repair", originalIssues: fmt.issues };
              if (corrected !== original) stats.formatFixed++;
              stats.validated++;
            } else {
              stats.validateFailed++;
              row.thinking = original;
              row.thinkingValidation = { valid: false, issues: [...issues, ...cFmt.issues], modified: false, mode: "repair_failed_preserved" };
            }
          }
        } catch (e) {
          stats.validateFailed++;
          row.thinkingValidation = { valid: false, issues: [...fmt.issues, "validation call failed: " + e.message], modified: false, mode: "validation_failed_preserved" };
          row.thinking = original;
          log(`  ⚠ Stage 3 校验调用失败（保留原草稿，不重跑）：${clip(row.question, 40)} — ${e.message}`);
        }
      }
    } else if (!hasText(row.thinking)) {
      row.thinking = String(row.thinkingDraft || "");
      row.thinkingValidation = { valid: validateThinkFormat(row.thinking).valid, issues: [], modified: false, mode: "reused" };
    }

    done++;
    if (done % 5 === 0 || done === rows.length) log(`  进度 ${done}/${rows.length}`);
  }, Math.max(concurrency, rowConcurrency));

  if (stop.stopped) stats.partial = true;

  // 落盘：三阶段产物与历史字段全量保留（系统不自动丢弃）
  const publicRows = rows.map(({ _chunk, _selfCheck, _answerPipeline, ...rest }) => rest);
  if (fs.existsSync(outFile) && !fs.existsSync(outFile + ".bak")) fs.copyFileSync(outFile, outFile + ".bak");
  fs.writeFileSync(outFile, publicRows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

  const tokTotal = tokens.total();
  log(
    `Token 消耗（${stem}）：Stage1 计划 ${fmtTokens(tokens.stages.thinkingPrepare)}；Stage2 thinking ${fmtTokens(tokens.stages.thinkingGenerate)}；Stage3 校验 ${fmtTokens(tokens.stages.thinkingValidate)}；合计 ${tokTotal.totalTokens} tok`
  );
  log(
    `已写出：${path.basename(outFile)}（${publicRows.length} 行，thinking 完成 ${publicRows.filter((r) => hasText(r.thinking)).length}，计划 ${stats.prepared}，生成 ${stats.generated}，校验 ${stats.validated}，格式修正 ${stats.formatFixed}）→ ${outDir}` +
      (qPath ? "" : "；⚠ 无 -q.jsonl 关联")
  );

  const meta = {
    tool: "qa-r",
    version: 3,
    stem,
    qaPath: entry.qaPath,
    qPath: qPath || null,
    outDir,
    outFile,
    createdAt: nowIso(),
    durationSec: Math.round((Date.now() - started) / 1000),
    partial: stats.partial,
    promptMd5: {
      thinkingPrepare: md5(prepareTpl),
      thinkingGenerate: md5(generateTpl),
      thinkingValidate: md5(validateTpl),
    },
    models: {
      prepare: { id: prepareModel.modelId || null, name: prepareModel.modelName || null, reasoningId: prepareModel.reasoningId || null },
      generate: { id: generateModel.modelId || null, name: generateModel.modelName || null, reasoningId: generateModel.reasoningId || null },
      validate: { id: validateModel.modelId || null, name: validateModel.modelName || null, reasoningId: validateModel.reasoningId || null },
    },
    counts: stats,
    tokenUsage: { stages: tokens.stages, total: tokTotal },
    note: "三阶段 thinking 流水线（prepare/generate/validate）；计划、草稿、校验结果与最终 thinking 全量保留。历史字段（旧候选/评审/chosen）透传保留，系统不自动丢弃。",
  };
  const reportFile = writeThinkingReport(outDir, stem, publicRows, meta);
  const englishReportFile = writeEnglishQAReport(outDir, stem, publicRows);
  meta.reportFile = reportFile;
  meta.englishReportFile = englishReportFile;
  fs.writeFileSync(path.join(outDir, stem + "-qa-r-meta.json"), JSON.stringify(meta, null, 2), "utf8");
  return { ok: true, stem, outFile, reportFile, englishReportFile, stats };
}

/**
 * 人工标注：写入 chosen（"A" | "B" | ""）与 notes，其他行不动（历史兼容端点）。
 * @returns {{ok, chosen, notes}} 更新后的值
 */
function persistChoice(file, id, chosen, notes) {
  if (!["A", "B", ""].includes(chosen)) throw new Error(`非法选留值: ${chosen}（仅允许 A / B / 空）`);
  const rows = readJsonl(file);
  const row = rows.find((r) => r && r.id === id);
  if (!row) throw new Error(`未找到行: ${id}`);
  row.chosen = chosen;
  if (notes !== undefined) row.notes = String(notes || "");
  if (!fs.existsSync(file + ".bak")) fs.copyFileSync(file, file + ".bak");
  fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
  return { ok: true, chosen: row.chosen, notes: row.notes };
}

module.exports = { processFile, loadWorkRows, persistChoice, createTokenTracker, fmtTokens, md5, hasText, validateThinkFormat, repairThinkEnvelope, validateThinkingPlan, stageOutputsOf };

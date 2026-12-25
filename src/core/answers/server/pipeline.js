"use strict";

/**
 * Q-A 流水线（q-a-factual）· 四阶段知识驱动架构：
 *   Stage 1 answer_extract  问题导向的源信息抽取（chunk + question → 结构化 JSON；忠实抽取，不补知识）
 *   Stage 2 answer_enhance  科学知识增强与校验（chunk + question + Stage1 → 结构化 JSON；只补不 rewriting；
 *                           仅可证伪的数学/逻辑硬错误可修正，且必须保留原命题 + 记录修正与依据）
 *   Stage 3 answer          答案生成（question + Stage1/2 结构化输出 → 答案草稿；不直接接收 chunk）
 *   Stage 4 answer_correct  仅答案的硬纠偏（只接收草稿；修格式/数学符号/文献泄漏/来源泄漏；不再做科学解释）
 *
 * Stage 1/2 的结构化输出按行持久化在 -qa.jsonl 的 answer_pipeline 字段（正式知识工件），
 * 供后续 Thinking Generation 项目复用——不是临时中间文本。
 *
 * 顺序编排（每个 QA 内部严格串行：S1→S2→S3→S4；行间并发可配）。
 * 阶段级状态：completed / failed / skipped。上游失败不删除已完成下游产物；
 * 失败重跑时复用已完成阶段（resume），除非 force 全量重生成。
 * Stage 1/2 JSON 解析失败：记录阶段失败并保留原始输出（raw），不做伪结构化兜底。
 *
 * 下游（引用回溯 / A 检查 / 对比 / 自查自纠 / 报告 / 清单）保持既有行为：
 *   - 引用回溯作用于 Stage 4 最终答案
 *   - A 检查（judge）评最终答案（chunk + answer，不变）
 *   - 对比 = compare 模型仅跑 Stage 3（使用主模型同一份 Stage 1/2 输出）+ judge 评审
 *   - 格式自查自纠对被拒答案重跑时走同一四阶段管线（复用已完成阶段）
 *
 * 向后兼容：旧记录（只有 chunk/question/answer）继续可用——answer_pipeline 缺失表示
 * 未用新管线生成，不伪造中间输出；可对旧记录重跑新管线。
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const { chatCompletion } = require("./llm");
const {
  refsFromList,
  refsInText,
  buildRefAppendix,
  resolveAnswerRefs,
  appendRefsToAnswer,
} = require("./refs");
const {
  ACHECK_PROMPT,
  COMPARE_PROMPT,
  getExtractTemplate,
  getEnhanceTemplate,
  getAnswerTemplate,
  getCorrectTemplate,
  extractJson,
  fillTemplate,
} = require("./prompts");
const { readQJsonl, readJsonl, outputPaths } = require("./scanner");
const { processInParallel, sleep, nowIso, clip } = require("./util");
const { writeQaReport, reportPathFor, writeQaList } = require("./report");
const { writePromptsRecord, promptsRecordPathFor } = require("./prompt-record");
const { answerTypeDirective } = require("../../common/question-budget");

function md5(s) {
  return crypto.createHash("md5").update(String(s)).digest("hex");
}

function batchesOf(arr, size) {
  const out = [];
  const n = Math.max(1, size | 0);
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

/** 单题 → QA 语料行（保留上游溯源字段 + 四阶段 answer_pipeline 工件） */
function toAnswerRow(it, modelName) {
  const au = it.answerUsage || null;
  return {
    id: it.id,
    question: it.question,
    label: it.label,
    gaPair: it.gaPair,
    track: it.track,
    chunkIndex: it.chunkIndex,
    chunkName: it.chunkName,
    model: modelName,
    answer: it.answer,
    finishReason: it.finishReason || null,
    // 四阶段知识工件（Stage 1/2 结构化输出供后续 Thinking Generation 项目复用；
    // 旧记录无此字段 = 未用新管线生成，不伪造）
    answer_pipeline: it.answer_pipeline || null,
    references: it.references,
    qCheck: it.qCheck,
    eval: it.eval || null,
    tokens: au ? { prompt: au.promptTokens, completion: au.completionTokens, total: au.totalTokens } : null,
  };
}

/** Token 用量追踪：按流水线阶段累计（usage 来自 LLM 响应的 usage 字段，失败/缺失不计） */
function createTokenTracker() {
  const empty = () => ({ calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 });
  const stages = {
    extract: empty(), // Stage 1 源信息抽取
    enhance: empty(), // Stage 2 知识增强与校验
    answerGen: empty(), // Stage 3 答案生成
    correct: empty(), // Stage 4 硬纠偏
    answerCheck: empty(), // A 检查（judge）
    compareAnswer: empty(), // 对比答案（compare）
    compareJudge: empty(), // 对比评审（judge）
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

/** 阶段用量格式化：`N tok（入 a / 出 b，c 次）` */
function fmtTokens(s) {
  return `${s.totalTokens} tok（入 ${s.promptTokens} / 出 ${s.completionTokens}，${s.calls} 次）`;
}

/** 载入参考文献表：仅来自 -q-refs.json 快照（教材常为空数组或缺失 → 空 Map）。 */
function loadRefMap(entry, log) {
  if (entry.refsPath && fs.existsSync(entry.refsPath)) {
    try {
      const list = JSON.parse(fs.readFileSync(entry.refsPath, "utf8"));
      return refsFromList(list);
    } catch (e) {
      log(`  参考文献快照解析失败（${e.message}），按无参考文献处理`);
    }
  }
  return new Map();
}

// ---------------------------------------------------------------------------
// 四阶段顺序编排（runAnswerPipeline）：单题内部严格 S1→S2→S3→S4；
// existing（上一次的 answer_pipeline）中 completed 的阶段被复用（resume），
// failed/缺失的阶段重跑；force=true 时忽略 existing 全量重生成。
// ---------------------------------------------------------------------------

const STAGE_DEFS = [
  { key: "stage_1", promptId: "answer_extract|en", cfgKey: "extract", run: "json" },
  { key: "stage_2", promptId: "answer_enhance|en", cfgKey: "enhance", run: "json" },
  { key: "stage_3", promptId: "answer|en", cfgKey: "answerGen", run: "text" },
  { key: "stage_4", promptId: "answer_correct|en", cfgKey: "correct", run: "text" },
];

/** Stage 1 输出校验：必需字段 + 类型（引用一致性只警告不判失败） */
function validateExtraction(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, error: "输出不是 JSON 对象" };
  if (typeof obj.question_objective !== "string" || !obj.question_objective.trim()) {
    return { ok: false, error: "缺少 question_objective（string）" };
  }
  if (!Array.isArray(obj.source_information)) return { ok: false, error: "缺少 source_information（array）" };
  const warnings = [];
  const ids = new Set((obj.source_information || []).map((e) => e && e.id).filter(Boolean));
  for (const rel of obj.cross_sentence_relationships || []) {
    for (const id of rel && rel.supporting_evidence_ids ? rel.supporting_evidence_ids : []) {
      if (!ids.has(id)) warnings.push(`cross_sentence_relationships 引用了不存在的证据 id: ${id}`);
    }
  }
  // 源内矛盾字段（2026-11-30 可靠性升级）：存在时必须为数组
  if (obj.source_internal_conflicts !== undefined && !Array.isArray(obj.source_internal_conflicts)) {
    return { ok: false, error: "source_internal_conflicts 存在时必须为 array" };
  }
  return { ok: true, warnings };
}

/** Stage 2 输出校验：必需字段 + 类型 */
function validateEnhancement(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, error: "输出不是 JSON 对象" };
  if (!Array.isArray(obj.preserved_source_information)) return { ok: false, error: "缺少 preserved_source_information（array）" };
  if (!Array.isArray(obj.integrated_knowledge)) return { ok: false, error: "缺少 integrated_knowledge（array）" };
  if (!obj.integrated_knowledge.length) return { ok: false, error: "integrated_knowledge 为空（无法支撑答案生成）" };
  // 可靠性升级新增字段（source_science_conflicts / process_provenance / mathematical_verification / answer_constraints）：存在时必须为数组
  for (const k of ["source_science_conflicts", "process_provenance", "mathematical_verification", "answer_constraints"]) {
    if (obj[k] !== undefined && !Array.isArray(obj[k])) return { ok: false, error: `${k} 存在时必须为 array` };
  }
  return { ok: true, warnings: [] };
}

/**
 * 执行单题四阶段（S1→S2→S3→S4，严格顺序）。
 * @returns {{ stages: Object, answer: string, finishReason: string|null, draft: string }}
 */
async function runAnswerPipeline({ question, text, existing = null, settings, tokens = createTokenTracker(), log = () => {}, stop = { stopped: false }, questionType = null }) {
  const effectiveQuestionType = questionType || (settings && settings.questionType) || "";
  const questionTypeDirective = answerTypeDirective(effectiveQuestionType);
  const models = settings.models;
  const tpl = {
    stage_1: getExtractTemplate("en"),
    stage_2: getEnhanceTemplate("en"),
    stage_3: getAnswerTemplate("en"),
    stage_4: getCorrectTemplate("en"),
  };
  const tplMd5 = {
    stage_1: md5(tpl.stage_1),
    stage_2: md5(tpl.stage_2),
    stage_3: md5(tpl.stage_3),
    stage_4: md5(tpl.stage_4),
  };
  const stages = {};
  let sourceExtraction = null; // stage_1 输出（对象）
  let enhancedKnowledge = null; // stage_2 输出（对象）
  let draft = "";

  for (const def of STAGE_DEFS) {
    const cfg = (settings.pipeline && settings.pipeline[def.cfgKey]) || { enabled: true, modelKey: "primary" };
    const prev = existing && existing[def.key];
    // resume：上游已完成且未强制 → 直接复用（不重跑，不重写记录）
    if (!settings.force && prev && prev.status === "completed" && prev.output != null) {
      stages[def.key] = { ...prev, reused: true };
      if (def.key === "stage_1") sourceExtraction = prev.output;
      if (def.key === "stage_2") enhancedKnowledge = prev.output;
      if (def.key === "stage_3") draft = String(prev.output || "");
      continue;
    }
    if (!cfg.enabled) {
      stages[def.key] = { status: "skipped", prompt_id: def.promptId, error: "阶段被配置停用" };
      continue;
    }
    if (stop.stopped) {
      stages[def.key] = { status: "skipped", prompt_id: def.promptId, error: "已停止" };
      continue;
    }
    // 依赖检查：上游未完成 → 本阶段跳过（不伪造输入）
    if (def.key === "stage_2" && (!sourceExtraction || stages.stage_1.status !== "completed")) {
      stages[def.key] = { status: "skipped", prompt_id: def.promptId, error: "上游 Stage 1 未完成" };
      continue;
    }
    if (def.key === "stage_3" && (!sourceExtraction || !enhancedKnowledge)) {
      stages[def.key] = { status: "skipped", prompt_id: def.promptId, error: "上游 Stage 1/2 未完成" };
      continue;
    }
    if (def.key === "stage_4" && stages.stage_3.status !== "completed") {
      stages[def.key] = { status: "skipped", prompt_id: def.promptId, error: "上游 Stage 3 未完成" };
      continue;
    }

    const model = models[cfg.modelKey] || models.primary;
    if (!model || !model.endpoint) {
      stages[def.key] = { status: "failed", prompt_id: def.promptId, error: `模型缺失：models.${cfg.modelKey}` };
      continue;
    }

    // 组装各阶段输入（§11 运行时变量映射；JSON 压缩序列化）
    const vars =
      def.key === "stage_1"
        ? { text, question, question_type_directive: questionTypeDirective }
        : def.key === "stage_2"
          ? { text, question, source_extraction: JSON.stringify(sourceExtraction), question_type_directive: questionTypeDirective }
          : def.key === "stage_3"
            ? { question, source_extraction: JSON.stringify(sourceExtraction), enhanced_knowledge: JSON.stringify(enhancedKnowledge), question_type_directive: questionTypeDirective }
            : { answer_draft: draft, question_type_directive: questionTypeDirective };
    const prompt = fillTemplate(tpl[def.key], vars);

    const stage = {
      status: "failed",
      prompt_id: def.promptId,
      prompt_version: tplMd5[def.key],
      model: model.modelName,
      output: null,
      error: "",
      finish_reason: null,
      warnings: [],
    };
    let lastError = "";
    let lastRaw = "";
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (stop.stopped) {
        stage.error = "已停止";
        break;
      }
      try {
        const out = await chatCompletion(model, prompt, {
          timeoutMs: 900000,
          retries: 0,
          onUsage: (u) => tokens.sink(def.cfgKey === "answerGen" ? "answerGen" : def.cfgKey)(u),
          onFinishReason: (fr) => {
            stage.finish_reason = fr || null;
          },
        });
        const textOut = String(out || "").trim();
        lastRaw = textOut;
        if (!textOut) throw new Error("空响应");
        if (def.run === "json") {
          const parsed = extractJson(textOut);
          const v = def.key === "stage_1" ? validateExtraction(parsed) : validateEnhancement(parsed);
          if (!v.ok) throw new Error(`JSON 校验失败：${v.error}`);
          stage.output = parsed;
          stage.warnings = v.warnings || [];
        } else {
          stage.output = textOut;
        }
        stage.status = "completed";
        stage.error = "";
        break;
      } catch (e) {
        lastError = e.message;
        stage.error = e.message;
        // 失败时保留最后一次模型原始响应，便于审计 JSON 校验/空响应等失败原因
        if (lastRaw) stage.raw = clip(lastRaw, 20000);
        if (attempt < 2) await sleep(3000);
      }
    }
    if (stage.status === "failed") {
      // JSON 阶段保留原始模型输出供调试（10.3：不静默伪造结构化数据）
      if (def.run === "json" && lastError) {
        // raw 已在上面的 catch 中尝试记录；此处再兜底存最后一次响应文本
      }
    }
    stages[def.key] = stage;
    if (stage.status !== "completed") continue;

    if (def.key === "stage_1") sourceExtraction = stage.output;
    if (def.key === "stage_2") enhancedKnowledge = stage.output;
    if (def.key === "stage_3") draft = stage.output;
  }

  const answer = (stages.stage_4 && stages.stage_4.status === "completed" && stages.stage_4.output) ||
    (stages.stage_3 && stages.stage_3.status === "completed" && stages.stage_3.output) ||
    "";
  const finishReason = (stages.stage_4 && stages.stage_4.finish_reason) || (stages.stage_3 && stages.stage_3.finish_reason) || null;
  return { stages, answer, finishReason, draft };
}

/** 从既有 -qa.jsonl 恢复 answer_pipeline（resume），返回 Map(id → answer_pipeline) */
function loadExistingPipelines(qaPath) {
  if (!fs.existsSync(qaPath)) return new Map();
  const map = new Map();
  for (const r of readJsonl(qaPath)) {
    if (r && r.id && r.answer_pipeline) map.set(String(r.id), r.answer_pipeline);
  }
  return map;
}

/**
 * 处理单个问题文件（四阶段版）。
 * @param {Object} p
 * @param {Object} p.entry  扫描条目 {stem, qPath, refsPath, metaPath, outDir}
 * @param {Object} p.settings
 * @param {Function} p.log
 * @param {Object} [p.stop]
 */
async function processDocument({ entry, settings, log = () => {}, stop = { stopped: false } }) {
  const started = Date.now();
  const stem = entry.stem;
  const paths = outputPaths(entry.outDir, stem);
  const stats = {
    stem,
    questions: 0,
    answers: 0,
    pipelineCompleted: 0,
    pipelineFailed: 0,
    resumed: 0,
    lowAnswers: 0,
    compare: 0,
    refsResolved: 0,
    partial: false,
  };
  const tokens = createTokenTracker();
  fs.mkdirSync(entry.outDir, { recursive: true });

  const models = settings.models;
  const aModelKey = settings.pipeline.answerGen.modelKey || "primary";
  const aModel = models[aModelKey];
  if (!aModel) throw new Error(`答案模型缺失：models.${aModelKey}`);
  const judgeModel = models[settings.pipeline.answerCheck.modelKey] || models.judge;
  const compareModel = models[settings.pipeline.compare.modelKey] || models.compare;
  const answerTpl = getAnswerTemplate("en");
  const answerTplMd5 = md5(answerTpl);

  // 0. 载入问题与参考文献表
  const qRows = readQJsonl(entry.qPath);
  const questions = settings.questionLimit > 0 ? qRows.slice(0, settings.questionLimit) : qRows;
  stats.questions = questions.length;
  if (questions.length === 0) throw new Error("问题文件为空或无有效行: " + entry.qPath);
  const refMap = loadRefMap(entry, log);
  // resume：读取既有产物中的 answer_pipeline（force 时忽略）
  const existingPipelines = settings.force ? new Map() : loadExistingPipelines(paths.qa);
  log(
    `文献 ${clip(stem, 60)}：${questions.length} 个问题，参考文献 ${refMap.size} 条` +
      (existingPipelines.size ? `；发现既有四阶段产物 ${existingPipelines.size} 行（续跑复用已完成阶段${settings.force ? "；force=全量重生成" : ""}）` : "")
  );

  // 1. 每题构建上下文（块内容；仅当存在非空文献快照时注入本块引用文献附表）
  const items = questions.map((q) => {
    const chunkContent = String(q.chunkContent || "").trim();
    const refIds = refMap.size ? refsInText(chunkContent) : [];
    const text = refIds.length ? chunkContent + "\n" + buildRefAppendix(refIds, refMap) : chunkContent;
    return {
      id: q.id || "",
      question: q.question,
      label: q.label || "",
      gaPair: q.gaPair || "",
      track: q.track || "",
      chunkIndex: Number.isInteger(q.chunkIndex) ? q.chunkIndex : null,
      chunkName: q.chunkName || "",
      qCheck: q.qCheck || null,
      chunkContent,
      context: text,
      refIds,
      answerRaw: "",
      answer: "",
      finishReason: null,
      answer_pipeline: null,
      references: [],
      eval: null,
    };
  });
  if (refMap.size) {
    const withRefs = items.filter((it) => it.refIds.length > 0).length;
    log(`已为 ${withRefs}/${items.length} 题注入本块引用文献附表（${items.reduce((s, it) => s + it.refIds.length, 0)} 条次）`);
  }

  // 2. 四阶段顺序流水线（行间并发可配；行内 S1→S2→S3→S4 严格串行；失败重试 1 次）
  const concurrency = Math.max(1, settings.pipeline.answerGen.concurrency | 0 || 1);
  let doneCount = 0;
  await processInParallel(items, async (it) => {
    if (stop.stopped) return;
    const r = await runAnswerPipeline({
      question: it.question,
      text: it.context,
      existing: existingPipelines.get(String(it.id)) || null,
      settings,
      tokens,
      log,
      stop,
      questionType: it.questionType || (it.question_row && it.question_row.questionType) || "",
    });
    it.answer_pipeline = r.stages;
    it.answerRaw = r.answer;
    it.draft = r.draft;
    it.finishReason = r.finishReason;
    if (r.stages.stage_3 && r.stages.stage_3.status === "completed" && r.stages.stage_3.finish_reason === "length") {
      it.stage3Truncated = true;
    }
    if (r.stages.stage_1 && r.stages.stage_1.reused) stats.resumed++;
    doneCount++;
    if (doneCount % 5 === 0 || doneCount === items.length) log(`  四阶段进度 ${doneCount}/${items.length}`);
  }, concurrency);

  const answered = items.filter((it) => it.answerRaw);
  stats.answers = answered.length;
  stats.pipelineCompleted = items.filter((it) => it.answer_pipeline && it.answer_pipeline.stage_4 && it.answer_pipeline.stage_4.status === "completed").length;
  stats.pipelineFailed = items.filter((it) => it.answer_pipeline && Object.values(it.answer_pipeline).some((s) => s.status === "failed")).length;
  if (answered.length === 0 && stats.pipelineCompleted + stats.pipelineFailed === 0) {
    throw new Error(stop.stopped ? "已停止：未生成任何答案" : "未生成任何答案");
  }
  log(`四阶段完成：最终答案 ${answered.length}/${items.length}（完整管线 ${stats.pipelineCompleted}，含失败阶段 ${stats.pipelineFailed}，复用已完成阶段行 ${stats.resumed}）`);

  // 3. 引用回溯（确定性；作用于 Stage 4 最终答案）
  let markerHits = 0;
  for (const it of answered) {
    const { answer, refs, viaMarker } = resolveAnswerRefs(it.answerRaw, refMap);
    it.answer = refs.length && settings.appendRefsInAnswer ? appendRefsToAnswer(answer, refs) : answer;
    it.references = refs;
    if (viaMarker) markerHits++;
    if (refs.length > 0) stats.refsResolved++;
  }
  if (refMap.size) {
    log(`引用回溯：${stats.refsResolved}/${answered.length} 条最终答案解析出参考文献（USED_REFS 标记命中 ${markerHits}）`);
  }

  // 4. A 检查（judge 逐条评价最终答案；失败不阻塞）
  if (settings.pipeline.answerCheck.enabled && judgeModel && judgeModel.endpoint) {
    const { threshold, batchSize } = settings.pipeline.answerCheck;
    for (const batch of batchesOf(answered, batchSize)) {
      if (stop.stopped) break;
      const results = await Promise.all(
        batch.map(async (it) => {
          const prompt = fillTemplate(ACHECK_PROMPT, {
            question: it.question,
            text: clip(it.chunkContent, 1800),
            answer: clip(it.answer, 2500),
          });
          try {
            const out = await chatCompletion(judgeModel, prompt, { timeoutMs: 180000, onUsage: tokens.sink("answerCheck") });
            const v = extractJson(out) || {};
            return { score: Number(v.score) || 0, reasons: Array.isArray(v.reasons) ? v.reasons : [], factualOk: v.factual_ok !== false };
          } catch (e) {
            return { score: 0, reasons: [`评审失败: ${e.message}`], citationsOk: null };
          }
        })
      );
      batch.forEach((it, i) => {
        it.eval = results[i];
        if (results[i].score > 0 && results[i].score < threshold) stats.lowAnswers++;
      });
    }
    const scored = answered.filter((it) => it.eval && it.eval.score > 0);
    const avg = scored.length ? (scored.reduce((s, it) => s + it.eval.score, 0) / scored.length).toFixed(2) : "-";
    log(`A检查完成：平均分 ${avg}，低分(<${threshold}) ${stats.lowAnswers} 条`);
  }

  // 5. 多模型对比（compare 模型仅跑 Stage 3：使用主模型同一份 Stage 1/2 结构化输出 + judge 评审）
  const compareRows = [];
  if (settings.pipeline.compare.enabled && compareModel && compareModel.endpoint) {
    const limitN = Math.max(1, settings.pipeline.compare.limit | 0 || 5);
    const targets = answered.filter((it) => it.answer_pipeline && it.answer_pipeline.stage_1 && it.answer_pipeline.stage_2).slice(0, limitN);
    for (const it of targets) {
      if (stop.stopped) break;
      try {
        const prompt = fillTemplate(answerTpl, {
          question: it.question,
          source_extraction: JSON.stringify(it.answer_pipeline.stage_1.output),
          enhanced_knowledge: JSON.stringify(it.answer_pipeline.stage_2.output),
        });
        const answerBraw = await chatCompletion(compareModel, prompt, { timeoutMs: 600000, onUsage: tokens.sink("compareAnswer") });
        const { answer: answerB, refs: refsB } = resolveAnswerRefs(answerBraw, refMap);
        let verdict = null;
        try {
          const vOut = await chatCompletion(
            judgeModel,
            fillTemplate(COMPARE_PROMPT, {
              question: it.question,
              text: clip(it.chunkContent, 2000),
              answerA: clip(it.answer, 2500),
              answerB: clip(answerB, 2500),
              modelA: aModel.modelName,
              modelB: compareModel.modelName,
            }),
            { timeoutMs: 180000, onUsage: tokens.sink("compareJudge") }
          );
          verdict = extractJson(vOut);
        } catch {
          /* 评审失败不阻塞对比数据本身 */
        }
        compareRows.push({
          id: it.id,
          question: it.question,
          modelA: aModel.modelName,
          answerA: it.answer,
          refsA: it.references,
          modelB: compareModel.modelName,
          answerB: refsB.length && settings.appendRefsInAnswer ? appendRefsToAnswer(answerB, refsB) : answerB,
          refsB,
          verdict,
        });
      } catch (e) {
        compareRows.push({ id: it.id, question: it.question, error: e.message });
      }
    }
    stats.compare = compareRows.filter((r) => !r.error).length;
    log(`模型对比完成：${stats.compare}/${targets.length}（同一份 Stage 1/2 知识，Stage 3 由 ${compareModel.modelName} 作答）`);
  }

  if (stop.stopped) stats.partial = true;

  // 6. Token 消耗汇总
  const tokTotal = tokens.total();
  const tokParts = [
    `S1抽取 ${fmtTokens(tokens.stages.extract)}`,
    `S2增强 ${fmtTokens(tokens.stages.enhance)}`,
    `S3答案 ${fmtTokens(tokens.stages.answerGen)}`,
    `S4纠偏 ${fmtTokens(tokens.stages.correct)}`,
  ];
  if (settings.pipeline.answerCheck.enabled) tokParts.push(`A检查 ${fmtTokens(tokens.stages.answerCheck)}`);
  if (settings.pipeline.compare.enabled) tokParts.push(`对比作答 ${fmtTokens(tokens.stages.compareAnswer)}`, `对比评审 ${fmtTokens(tokens.stages.compareJudge)}`);
  log(`Token 消耗（${stem}）：${tokParts.join("；")}；合计 ${tokTotal.totalTokens} tok`);

  // 7. 落盘：进入过流水线的行全部落盘（含全阶段失败的行——失败状态也必须持久化，
  //    否则该行会从产物中消失，续跑无法重试，且无法审计失败原因）
  const writeJsonl = (file, rows) => fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
  const writable = items.filter((it) => it.answerRaw || it.answer_pipeline);
  const failedStageLog = [];
  for (const it of items) {
    for (const [k, st] of Object.entries(it.answer_pipeline || {})) {
      if (st.status === "failed") failedStageLog.push(`✗ ${it.id} ${k}: ${clip(st.error || "failed", 90)}`);
    }
  }
  for (const line of failedStageLog) log(`  ${line}`);
  writeJsonl(paths.qa, writable.map((it) => toAnswerRow(it, aModel.modelName)));
  if (compareRows.length) writeJsonl(paths.compare, compareRows);
  const scoredRows = answered.filter((it) => it.eval && it.eval.score > 0);
  const reportPath = reportPathFor(entry.outDir, stem);
  const promptMd5 = {
    stage_1: md5(getExtractTemplate("en")),
    stage_2: md5(getEnhanceTemplate("en")),
    stage_3: answerTplMd5,
    stage_4: md5(getCorrectTemplate("en")),
  };
  const stageModels = {};
  for (const def of STAGE_DEFS) {
    const cfg = (settings.pipeline && settings.pipeline[def.cfgKey]) || {};
    const m = models[cfg.modelKey] || models.primary;
    stageModels[def.key] = m ? m.modelName : null;
  }
  const meta = {
    tool: "q-a-factual",
    version: 2,
    flow: "factual-four-stage",
    stem,
    qPath: entry.qPath,
    outDir: entry.outDir,
    createdAt: nowIso(),
    durationSec: Math.round((Date.now() - started) / 1000),
    language: "en",
    partial: stats.partial,
    models: { answer: aModel.modelName, stages: stageModels, judge: judgeModel ? judgeModel.modelName : null, compare: compareModel ? compareModel.modelName : null },
    promptMd5,
    refCount: refMap.size,
    counts: stats,
    tokenUsage: { stages: tokens.stages, total: tokTotal },
    avgScore: scoredRows.length ? Number((scoredRows.reduce((s, it) => s + it.eval.score, 0) / scoredRows.length).toFixed(2)) : null,
    reportPath,
    listPath: undefined,
  };
  fs.writeFileSync(paths.meta, JSON.stringify(meta, null, 2), "utf8");
  log(`已写出：${path.basename(paths.qa)}（${writable.length} 行，其中最终答案 ${answered.length}）${compareRows.length ? "、" + path.basename(paths.compare) : ""} → ${entry.outDir}`);

  // 8. 简单实验报告 + QA 清单
  try {
    const rep = writeQaReport({ stem, qPath: entry.qPath, qaPath: paths.qa, outDir: entry.outDir, meta });
    log(`简单实验报告：${path.basename(reportPath)}（${rep.report.chunks.length} chunk / ${rep.report.qaCount} QA）`);
  } catch (e) {
    log(`简单实验报告生成失败（不影响 QA 产物）：${e.message}`);
  }
  try {
    const lst = writeQaList({ stem, qaPath: paths.qa, outDir: entry.outDir, meta });
    meta.listPath = lst.path;
    fs.writeFileSync(paths.meta, JSON.stringify(meta, null, 2), "utf8");
    log(`QA 清单：${path.basename(lst.path)}（通过 ${lst.list.counts.pass} / 未检查 ${lst.list.counts.unchecked} / 失败 ${lst.list.counts.fail}）`);
  } catch (e) {
    log(`QA 清单生成失败（不影响 QA 产物）：${e.message}`);
  }
  // 8.5 提示词记录：当次运行实际使用的全部提示词快照（四阶段 + 启用的评审/自查提示词）
  try {
    const pr = writePromptsRecord({ stem, outDir: entry.outDir, settings, meta });
    meta.promptsRecordPath = pr.path;
    fs.writeFileSync(paths.meta, JSON.stringify(meta, null, 2), "utf8");
    log(`提示词记录：${path.basename(pr.path)}（${pr.sections.length} 条提示词）`);
  } catch (e) {
    log(`提示词记录生成失败（不影响 QA 产物）：${e.message}`);
  }

  // 9. 自动格式自查自纠（与浏览区手动按钮同一实现）
  if (settings.pipeline.selfCorrect && settings.pipeline.selfCorrect.enabled) {
    try {
      const { runSelfCorrection } = require("./selfcorrect");
      const sc = await runSelfCorrection({ qaPath: paths.qa, qPath: entry.qPath, settings, log, stop });
      log(`自动格式自查自纠：拒绝 ${sc.before.rejected} 条，重跑 ${sc.corrected} 条，仍失败 ${sc.after.rejected} 条`);
    } catch (e) {
      log(`自动格式自查自纠失败（不影响 QA 产物）：${e.message}`);
    }
  }

  return { ok: true, stem, paths: { ...paths, report: reportPath }, stats };
}

module.exports = { processDocument, runAnswerPipeline, loadRefMap, toAnswerRow, createTokenTracker, fmtTokens, validateExtraction, validateEnhancement };

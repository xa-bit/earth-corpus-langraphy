"use strict";

/**
 * 格式自查自纠（q-a-factual）：
 *
 * 对已有 `-qa.jsonl` 逐条做格式自查（规则式 + LLM judge），把被拒绝的答案用当前
 * answer 提示词重新生成一次，重跑后再自查一次（只一次），然后原地更新：
 *   - `<stem>-qa.jsonl`（被修正的行替换答案；干净行保持原样）
 *   - `<stem>-qa-meta.json`（追加 selfCorrect 统计、correctedAt）
 *   - `<stem>-qa-report.md`（简单实验报告重建）
 *   - `<stem>-qa-self-check-correction.md`（本模块的自查修正报告）
 *
 * LLM 自查提示词为 QA Format Auditor（server/selfcheck-prompt.md），
 * 所有 QA 统一批量审计（默认每批 40 条，不再逐答案；不传来源块），输出 severity/pass/issues。
 * 规则式检查作为零 LLM 兜底：来源指向、元话术/思维链、对话式开场、非英文等。
 * 图表/公式/章节编号等需要语义判断的情况交由 LLM 审计。
 *
 * 与 chunks-q 的差异：q-a-factual 没有“剔除”语料概念，因此重跑后仍不通过的行
 * 保留新答案并在报告中标记 still_failed，不删行；生成失败则保留原答案。
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const { chatCompletion } = require("./llm");
const { getAnswerTemplate, extractJson, fillTemplate } = require("./prompts");
const { readQJsonl, readQaJsonl, findQPathForAnswers, outputPaths, QA_SUFFIX } = require("./scanner");
const { refsFromList, refsInText, buildRefAppendix, resolveAnswerRefs, appendRefsToAnswer } = require("./refs");
const { writeQaReport, reportPathFor, writeQaList, listPathFor } = require("./report");
const { sleep, nowIso, clip } = require("./util");

const md5 = (s) => crypto.createHash("md5").update(String(s || "")).digest("hex");

// 格式自查提示词：独立 md 文件，所有 QA 一次调用；每次运行重新读取（改完即生效，无需重启）
const SELF_CHECK_PROMPT_PATH = path.join(__dirname, "selfcheck-prompt.md");
const SELF_CHECK_PLACEHOLDERS = ["{{qas}}"];

function getSelfCheckPrompt() {
  let raw;
  try {
    raw = fs.readFileSync(SELF_CHECK_PROMPT_PATH, "utf8");
  } catch (e) {
    throw new Error(`格式自查提示词不可读: ${SELF_CHECK_PROMPT_PATH}（${e.message}）`);
  }
  const tpl = raw.trim();
  for (const ph of SELF_CHECK_PLACEHOLDERS) {
    if (!tpl.includes(ph)) throw new Error(`格式自查提示词缺少占位符 ${ph}: ${SELF_CHECK_PROMPT_PATH}`);
  }
  return tpl;
}

// ---------------------------------------------------------------------------
// 规则式答案格式自查（零 LLM）
// ---------------------------------------------------------------------------

/** 英文答案格式违规模式：命中即判为格式不合格（与 answer 提示词 Style 规则对应） */
const ANSWER_FORMAT_RULES = [
  { re: /\b(in|from|according to|based on)\s+the\s+(passage|text|textbook|book|chapter|section|paragraph|excerpt|fragment|article|paper|document|source|material)\b/i, label: "来源指向（in/from/according to the passage 等）" },
  { re: /\b(this|that|above|following)\s+(passage|text|textbook|book|chapter|section|paragraph|excerpt|fragment)\b/i, label: "来源指向（this/the passage 等）" },
  { re: /\bthe\s+(passage|text|fragment|excerpt|article)\s+(state|states|describe|describes|mention|mentions|define|defines|explain|explains|say|says|note|notes|claim|claims|argue|argues|discuss|discusses|provide|provides|give|gives|indicate|indicates)\b/i, label: "the passage states 类表述" },
  { re: /\bas\s+(mentioned|stated|noted|given|described|shown)\b/i, label: "as mentioned/stated/given 类来源表述" },
  { re: /\b(mentioned|described|stated|shown|discussed|defined)\s+(above|in the text|in the passage|earlier|previously)\b/i, label: "described above 类表述" },
  { re: /\b(according to|in)\s+(the\s+)?(author|authors|writer|paper|article|study|book|textbook)\b/i, label: "according to the paper/author 类表述" },
  // 图表/公式/章节编号引用交由 LLM 泄漏审计判断（规则式只保留明确来源指向，避免误杀 Eq. 5.21 这类科学公式编号）
  { re: /\bUSED_REFS\b/, label: "USED_REFS 标记" },
  { re: /^\s*(answer|response)\s*[::]/i, label: "答案前缀（Answer:/Response:）" },
  { re: /^\s*(sure|certainly|of course)\b[!,. ]/i, label: "对话式开场" },
  { re: /\b(as an AI|as a language model|I cannot|I'm sorry|I am sorry)\b/i, label: "AI 元话术" },
  { re: /\b(let me|I'll|I will|I need to|chain[- ]of[- ]thought|reasoning traces?)\b/i, label: "思维链/第一人称过程" },
  { re: /\b(as mentioned above|as described above|as stated above|as noted above)\b/i, label: "上文指代" },
];

/** 中文答案格式违规模式（language=zh-CN 时启用） */
const ZH_FORMAT_RULES = [
  { re: /(文中|原文|本段|该段|这段文字|这段文本|如上所述|上述内容|上述文本|如前所述|下述|本书|本教材|教材中|本章|本节|该节|该章|章节中|图\s*\d|表\s*\d|式\s*\d)/, label: "中文来源/结构指向" },
];

/** 单条答案的规则式格式自查：返回 {ok, hits} */
function checkAnswerFormat(text, lang = "en") {
  const isZh = String(lang || "").toLowerCase().startsWith("zh");
  const rules = isZh
    ? [...ANSWER_FORMAT_RULES, ...ZH_FORMAT_RULES]
    : [...ANSWER_FORMAT_RULES, { re: /[\u4e00-\u9fff]/, label: "非英文（含 CJK 字符）" }];
  const hits = rules.filter((r) => r.re.test(String(text || ""))).map((r) => r.label);
  return { ok: hits.length === 0, hits };
}

// ---------------------------------------------------------------------------
// 统计 / 用量辅助
// ---------------------------------------------------------------------------

function emptyUsage() {
  return { calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 };
}

function addUsage(dst, u) {
  if (!u) return;
  dst.calls += 1;
  dst.promptTokens += Number(u.promptTokens) || 0;
  dst.completionTokens += Number(u.completionTokens) || 0;
  dst.totalTokens += Number(u.totalTokens) || 0;
}

function selfCheckOk(check) {
  if (!check) return true;
  const ruleBad = check.rule && check.rule.ok === false;
  const llmBad = check.llm && check.llm.keep === false;
  return !ruleBad && !llmBad;
}

/**
 * 审计通过的行持久化 selfCheck。
 * 此前只持久化被拒行，导致"查过且通过"的行在 -qa.jsonl 上无记录、清单里混入"未检查"。
 * 仅标记 LLM 已审计的行（_selfCheck.llm 存在）：规则通过但 LLM 未触达的行保持无记录（未检查）。
 * @returns {{pass: number}} 本轮新记录为通过的行数
 */
function persistCleanSelfChecks(rows, checkedAt = nowIso()) {
  let pass = 0;
  for (const r of rows) {
    if (!r || !r._selfCheck) continue;
    const { rule, llm } = r._selfCheck;
    const ruleBad = rule && rule.ok === false;
    const llmBad = llm && llm.keep === false;
    if (!ruleBad && !llmBad && llm) {
      r.selfCheck = { checkedAt, corrected: false, ok: true, status: "pass" };
      pass++;
    }
  }
  return { pass };
}

/**
 * LLM 审计是否只发现“问题本身”的格式问题（答案无法修正）。
 * 优先用 issue.location；旧输出无 location 时按 evidence 是否只出现在 question 中判断。
 */
function llmIssuesAreQuestionOnly(llm, row) {
  if (!llm || !Array.isArray(llm.issues) || !llm.issues.length) return false;
  return llm.issues.every((issue) => {
    if (!issue || typeof issue !== "object") return false;
    if (issue.location === "question") return true;
    if (issue.location === "answer" || issue.location === "both") return false;
    if (issue.type === "question_format") return true;
    const ev = String(issue.evidence || "").trim();
    if (!ev) return false;
    return String(row.question || "").includes(ev) && !String(row.answer || "").includes(ev);
  });
}

/** 汇总一组行的自查结果（供测试与报告） */
function summarizeSelfCheck(rows) {
  const list = rows || [];
  return {
    total: list.length,
    ruleRejected: list.filter((r) => r._selfCheck && r._selfCheck.rule && r._selfCheck.rule.ok === false).length,
    llmRejected: list.filter((r) => r._selfCheck && r._selfCheck.llm && r._selfCheck.llm.keep === false).length,
    rejected: list.filter((r) => !selfCheckOk(r._selfCheck)).length,
  };
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function loadRefMapForQPath(qPath) {
  const refsPath = String(qPath || "").replace(/-q\.jsonl$/i, "-q-refs.json");
  if (!refsPath || !fs.existsSync(refsPath)) return new Map();
  try {
    return refsFromList(JSON.parse(fs.readFileSync(refsPath, "utf8")));
  } catch {
    return new Map();
  }
}

/** 简单围栏：比正文最长反引号串更长 */
function fenced(text) {
  const s = String(text == null ? "" : text);
  const longest = (s.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  return [fence + "text", s.replace(/\s+$/, ""), fence].join("\n");
}

// ---------------------------------------------------------------------------
// 自查（规则 + LLM）
// ---------------------------------------------------------------------------

/** 对 rows 跑规则式自查，写入 rows[i]._selfCheck = {rule, llm} */
function runRuleCheck(rows, lang) {
  for (const r of rows || []) {
    r._selfCheck = { rule: checkAnswerFormat(r.answer, lang), llm: null };
  }
}

/**
 * 统一批量 LLM QA 格式审计（只输入 QA，不需要来源块）。
 *
 * 提示词为 selfcheck-prompt.md（QA Format Auditor），占位符 {{qas}} 为
 * [{index, id, question, answer}] JSON 数组；模型只返回失败项（未返回 = 通过）。
 * 按 selfCheck.batchSize（默认 20）分批；某批失败时自动二分重试（最小 5 条），
 * 避免单次长请求被端点终止导致整批丢失。
 */
async function runLlmSelfCheck({ rows, judgeModel, settings, selfCheckPrompt, log = () => {}, stop = { stopped: false }, usage, checkKey = "_selfCheck" }) {
  const result = { checked: 0, flagged: 0, error: "", failedRows: 0, chunks: 0 };
  if (!rows || !rows.length) return result;
  if (!judgeModel || !judgeModel.endpoint) {
    result.error = "judge 模型未配置接口";
    return result;
  }
  if (!selfCheckPrompt) {
    result.error = "格式自查提示词为空";
    return result;
  }
  if (stop.stopped) return result;

  const batchSize = Math.max(5, Math.min(100, Number(settings && settings.pipeline && settings.pipeline.selfCheck && settings.pipeline.selfCheck.batchSize) || 20));
  const maxTokens = Math.max(Number(judgeModel.maxTokens) || 4096, 16384);
  let fatal = false;

  const auditChunk = async (batch, depth, offset) => {
    if (stop.stopped || fatal || !batch.length) return;
    const payload = batch.map((r, i) => ({ index: i + 1, id: r.id, question: r.question, answer: r.answer }));
    let finishReason = null;
    try {
      const out = await chatCompletion(
        { ...judgeModel, maxTokens },
        fillTemplate(selfCheckPrompt, { qas: JSON.stringify(payload, null, 1) }),
        {
          timeoutMs: 120000,
          retries: 0,
          onUsage: (u) => usage && addUsage(usage.check, u),
          onFinishReason: (fr) => {
            finishReason = fr || null;
          },
        }
      );
      if (finishReason === "length") throw new Error(`审计输出被 max_tokens 截断（${maxTokens}）`);
      const parsed = extractJson(out);
      if (!Array.isArray(parsed)) throw new Error("输出不是 JSON 数组");

      const byIndex = new Map();
      for (const v of parsed) {
        if (v && Number.isFinite(Number(v.index))) byIndex.set(Number(v.index), v);
      }
      let flaggedInBatch = 0;
      batch.forEach((row, i) => {
        const v = byIndex.get(i + 1) || parsed.find((x) => x && x.id != null && String(x.id) === String(row.id));
        if (!row[checkKey]) row[checkKey] = { rule: null, llm: null };
        if (!v) {
          // 提示词只返回失败项；未返回 = 通过
          row[checkKey].llm = {
            keep: true,
            pass: true,
            severity: 0,
            sourceLeakage: false,
            citationLeakage: false,
            issues: [],
            reason: "Not flagged by the auditor (omitted = pass).",
          };
          result.checked++;
          return;
        }
        const severity = Number(v.severity);
        const hasPass = typeof v.pass === "boolean";
        const keep = hasPass ? v.pass : !(Number.isFinite(severity) && severity >= 2);
        row[checkKey].llm = {
          keep,
          pass: keep,
          severity: Number.isFinite(severity) ? severity : null,
          sourceLeakage: v.source_leakage === true,
          citationLeakage: v.citation_leakage === true,
          issues: Array.isArray(v.issues) ? v.issues.slice(0, 20) : [],
          reason: String(v.reason || "").slice(0, 300),
        };
        result.checked++;
        if (!keep) {
          result.flagged++;
          flaggedInBatch++;
        }
      });
      result.chunks++;
      log(`  自查(LLM)批次 ${offset + 1}-${offset + batch.length}/${rows.length}：拒绝 ${flaggedInBatch} 条`);
    } catch (e) {
      result.error = e.message;
      // 鉴权/连接类错误继续请求没有意义
      if (/401|403|ENOTFOUND|ECONNREFUSED|fetch failed/i.test(e.message)) {
        fatal = true;
        return;
      }
      if (batch.length <= 5 || depth >= 2) {
        result.failedRows += batch.length;
        log(`  自查(LLM)批次 ${offset + 1}-${offset + batch.length}/${rows.length} 放弃（仅规则式）：${e.message}`);
        return;
      }
      const mid = Math.ceil(batch.length / 2);
      log(`  自查(LLM)批次 ${offset + 1}-${offset + batch.length}/${rows.length} 失败，拆分 ${mid}+${batch.length - mid} 重试：${e.message}`);
      await auditChunk(batch.slice(0, mid), depth + 1, offset);
      if (!fatal && !stop.stopped) await auditChunk(batch.slice(mid), depth + 1, offset + mid);
    }
  };

  for (let start = 0; start < rows.length; start += batchSize) {
    if (stop.stopped || fatal) break;
    await auditChunk(rows.slice(start, start + batchSize), 0, start);
  }
  if (result.checked) log(`  自查(LLM)：共审计 ${result.checked}/${rows.length} 条，拒绝 ${result.flagged} 条（成功 ${result.chunks} 批）`);
  if (result.failedRows) log(`  自查(LLM)：${result.failedRows} 条因批次失败未审计（仅规则式）`);
  return result;
}

// ---------------------------------------------------------------------------
// 重跑答案
// ---------------------------------------------------------------------------

/** 用当前 answer 提示词重跑一条答案；返回 {ok, answer, references, finishReason, usage, model} */
async function regenerateAnswer({ row, questionRow, answerModel, refMap, settings, log = () => {}, stop = { stopped: false }, usage }) {
  const chunkContent = String((questionRow && questionRow.chunkContent) || "").trim();
  if (!chunkContent) return { ok: false, error: "问题文件缺少该题的 chunkContent" };
  const refIds = refMap && refMap.size ? refsInText(chunkContent) : [];
  const text = refIds.length ? chunkContent + "\n" + buildRefAppendix(refIds, refMap) : chunkContent;

  // 四阶段管线重跑：复用 row.answer_pipeline 中已完成的 Stage 1/2（不重复抽取与增强），
  // 重新执行 Stage 3/4；旧记录无 answer_pipeline 时全量跑四阶段。
  const { runAnswerPipeline } = require("./pipeline");
  const r = await runAnswerPipeline({
    question: row.question,
    text,
    existing: row.answer_pipeline || null,
    settings,
    tokens: { sink: () => () => {} },
    log,
    stop,
  });
  if (!r.answer) {
    const failed = Object.entries(r.stages).filter(([, st]) => st.status === "failed").map(([k, st]) => `${k}: ${st.error || "failed"}`);
    return { ok: false, error: failed.join("; ") || "四阶段未产出最终答案" };
  }
  const { answer, refs } = resolveAnswerRefs(r.answer, refMap);
  const finalAnswer = refs.length && settings.appendRefsInAnswer ? appendRefsToAnswer(answer, refs) : answer;
  return {
    ok: true,
    answer: finalAnswer,
    references: refs,
    finishReason: r.finishReason,
    usage: null,
    model: answerModel ? answerModel.modelName : null,
    answer_pipeline: r.stages,
  };
}

// ---------------------------------------------------------------------------
// 报告
// ---------------------------------------------------------------------------

/** LLM 审计结论的可读摘要：severity / issues / reason */
function formatLlmVerdict(llm) {
  if (!llm) return "—";
  const sev = llm.severity != null ? `severity ${llm.severity}` : llm.keep === false ? "pass=false" : "pass=true";
  const issues = Array.isArray(llm.issues) && llm.issues.length
    ? llm.issues.map((x) => (typeof x === "string" ? x : `${x.type || "issue"}${x.location ? `@${x.location}` : ""}${x.evidence ? `: ${x.evidence}` : ""}`)).join("；")
    : "";
  const reason = llm.reason ? `（${llm.reason}）` : "";
  return `${sev}${issues ? `：${issues}` : ""}${reason}`;
}

function renderCorrectionReport(d) {
  const lines = [];
  lines.push(`# q-a-factual 自查修正报告 / Self-Check Correction Report: ${d.stem}`, "");
  lines.push(`- 生成时间 / created: ${d.createdAt}`);
  lines.push(`- 状态 / status: ${d.enabled ? "enabled" : "disabled"}`);
  lines.push(`- 输入问题 / q: ${d.qPath}`);
  lines.push(`- QA 文件 / qa: ${d.qaPath}`);
  lines.push(`- 答案模型 / answer model: ${d.answerModel || "—"}`);
  lines.push(`- 自查模型 / judge model: ${d.judgeModel || "—"}`);
  lines.push(`- 答案提示词 md5 / answer prompt: ${d.answerPromptMd5 || "—"}`);
  lines.push(`- 自查提示词 md5 / self-check prompt: ${d.selfCheckPromptMd5 || "—"}`);
  lines.push(`- 自查提示词来源 / prompt source: ${d.promptNote || "—"}`);
  lines.push("");
  lines.push("### 0. 本次预检 / Precheck", "");
  lines.push(`- QA 总数：${d.before.total}`);
  lines.push(`- 规则式格式拒绝：${d.before.ruleRejected} 条`);
  if (d.llmChecked) {
    lines.push(`- LLM 格式自查：已查 ${d.llmChecked} 条，拒绝 ${d.llmFlagged} 条${d.llmFailedRows ? `；${d.llmFailedRows} 条因批次失败未审计（仅规则式）` : ""}`);
  } else {
    lines.push(`- LLM 格式自查：未执行${d.llmError ? `（${d.llmError}）` : ""}`);
  }
  if (d.llmError && d.llmChecked) lines.push(`- LLM 自查错误：${d.llmError}`);
  lines.push(`- 合计待修正：${d.before.rejected} 条`, "");
  lines.push("> 修正范围：规则式或 LLM 自查拒绝的答案；重跑使用当前 answer 提示词与 primary 模型。");
  lines.push("> 重跑后只再自查一次，不继续迭代；重跑后仍不通过的行保留新答案并标记 still_failed；生成失败保留原答案。", "");

  lines.push("## 2. 被自查拒绝的 QA / Rejected QAs", "");
  if (!d.results.length) {
    lines.push("本次没有发现问题，无需重跑。", "");
  } else {
    lines.push("| ID | 问题 | 规则命中 | LLM 结论 |");
    lines.push("|---|---|---|---|");
    for (const r of d.results) {
      const rule = (r.before.ruleHits || []).join("；");
      lines.push(`| ${esc(r.id)} | ${esc(clip(r.question, 120))} | ${esc(rule || "—")} | ${esc(formatLlmVerdict(r.before.llm))} |`);
    }
    lines.push("");
  }

  lines.push("## 3. 重跑与复核结果 / Regeneration results", "");
  if (!d.results.length) {
    lines.push("（无重跑）", "");
  } else {
    lines.push("| ID | 状态 | 旧答案字符 | 新答案字符 | 重跑后仍失败 | 说明 |");
    lines.push("|---|---|---:|---:|---|---|");
    for (const r of d.results) {
      const afterFail = r.status === "regenerated" ? !r.after.ok : true;
      lines.push(`| ${esc(r.id)} | ${esc(r.status)} | ${r.oldLength} | ${r.newLength == null ? "—" : r.newLength} | ${afterFail ? "是" : "否"} | ${esc(r.error || r.note || "")} |`);
    }
    lines.push("");
  }

  const still = d.results.filter((r) => r.status === "regenerated" && !r.after.ok);
  if (still.length) {
    lines.push("### 3.1 重跑后仍未通过 / Still failing after regeneration", "");
    for (const r of still) {
      lines.push(`- ${r.id}：规则 ${esc((r.after.ruleHits || []).join("；") || "—")}；LLM ${esc(formatLlmVerdict(r.after.llm))}`);
    }
    lines.push("");
  }

  lines.push("### 4. 修正后 / After correction", "");
  lines.push(`- QA 总数：${d.after.total}`);
  lines.push(`- 仍被拒绝：${d.after.rejected} 条（规则 ${d.after.ruleRejected} / LLM ${d.after.llmRejected}）`);
  lines.push(`- 已重跑：${d.corrected} 条；重跑后通过：${d.corrected - still.length} 条；生成失败/缺来源：${d.generationFailed} 条；问题本身不合格（未重跑）：${d.questionIssues || 0} 条`);
  lines.push(`- token 消耗（自查 / 重跑）：${d.tokenUsage.check.totalTokens} / ${d.tokenUsage.generate.totalTokens}`, "");

  lines.push("## 5. 本次自查提示词 / Self-check prompt", "");
  lines.push(`md5 ${d.selfCheckPromptMd5 || "—"}`, "");
  lines.push(fenced(d.selfCheckPrompt || ""), "");
  lines.push("## 6. 说明", "");
  lines.push("- 自查提示词为 QA Format Auditor（server/selfcheck-prompt.md），所有 QA 统一一次调用，输入只有 QA；规则式答案检查作为零 LLM 兜底。");
  lines.push("- 修正会原地更新 `-qa.jsonl` 中对应行的 answer/references/finishReason/tokens/model，并重建 `-qa-report.md`；干净行不改动。");
  lines.push("- 报告中“仍被拒绝”包含生成失败、缺来源以及重跑后仍未通过的行；这些行在 `-qa.jsonl` 中保留（生成失败保留原答案）。");
  lines.push("");
  return lines.join("\n") + "\n";
}

function esc(s) {
  return String(s == null ? "" : s).replace(/\|/g, "\\|").replace(/\n+/g, " ").slice(0, 300);
}

// ---------------------------------------------------------------------------
// 独立执行
// ---------------------------------------------------------------------------

/**
 * 对已有 -qa.jsonl 执行一次格式自查自纠。
 * @param {Object} p
 * @param {string} p.qaPath
 * @param {string} [p.qPath] 省略时按 meta / id 重合自动定位
 * @param {Object} p.settings
 * @param {Function} [p.log]
 * @param {Object} [p.stop]
 */
async function runSelfCorrection({ qaPath, qPath = "", settings, log = () => {}, stop = { stopped: false } }) {
  const absQa = path.resolve(String(qaPath || ""));
  if (!absQa || !fs.existsSync(absQa)) throw new Error("QA 文件不存在: " + absQa);
  const base = path.basename(absQa);
  if (!base.endsWith(QA_SUFFIX)) throw new Error("输入必须是 -qa.jsonl 答案文件: " + absQa);
  const stem = base.slice(0, -QA_SUFFIX.length);
  const outDir = path.dirname(absQa);
  const started = Date.now();

  const rows = readQaJsonl(absQa);
  if (!rows.length) throw new Error("QA 文件没有可自查的答案行: " + absQa);

  let resolvedQPath = qPath ? path.resolve(String(qPath)) : "";
  if (!resolvedQPath) resolvedQPath = findQPathForAnswers(absQa, stem, rows.map((r) => r.id)).qPath;
  if (!resolvedQPath || !fs.existsSync(resolvedQPath)) {
    throw new Error("未找到问题文件（-q.jsonl），无法重跑答案；请检查 -qa-meta.json 的 qPath 或显式指定");
  }
  const qRows = readQJsonl(resolvedQPath);
  const qById = new Map(qRows.map((q) => [String(q.id), q]));
  // 每次运行重新读取自查提示词（改完即生效）
  const selfCheckPrompt = getSelfCheckPrompt();

  const metaPath = path.join(outDir, stem + "-qa-meta.json");
  const oldMeta = readJson(metaPath, {}) || {};
  const lang = settings.language || "en";
  const answerModel = settings.models[settings.pipeline.answerGen?.modelKey || "primary"];
  if (!answerModel || !answerModel.endpoint) throw new Error("答案模型缺失或未配置接口（models.primary）");
  const judgeModel = settings.models[settings.pipeline.answerCheck?.modelKey || "judge"] || settings.models.judge;
  const refMap = loadRefMapForQPath(resolvedQPath);
  const tokenUsage = { check: emptyUsage(), generate: emptyUsage() };
  const paths = outputPaths(outDir, stem);

  // 1. 预检：规则 + LLM
  log(`格式自查：规则式检查 ${rows.length} 条`);
  runRuleCheck(rows, lang);
  const llmPre = await runLlmSelfCheck({ rows, judgeModel, settings, selfCheckPrompt, log, stop, usage: tokenUsage });
  log(`格式自查：LLM ${llmPre.checked} 条，拒绝 ${llmPre.flagged} 条${llmPre.error ? `（${llmPre.error}）` : ""}`);
  const before = summarizeSelfCheck(rows);
  const rejected = rows.filter((r) => !selfCheckOk(r._selfCheck));
  const clean = persistCleanSelfChecks(rows);
  if (clean.pass) log(`格式自查：${clean.pass} 条审计通过（已记录 selfCheck，清单计为通过）`);
  log(`自查完成：${before.rejected} 条待修正（规则 ${before.ruleRejected} / LLM ${before.llmRejected}）`);

  // 2. 逐条重跑被拒绝的答案
  const results = [];
  const regeneratedRows = [];
  for (const row of rejected) {
    if (stop.stopped) break;
    const questionRow = qById.get(String(row.id));
    const oldLength = String(row.answer || "").length;
    const record = {
      id: row.id,
      question: row.question,
      status: "pending",
      oldLength,
      newLength: null,
      before: {
        ruleHits: (row._selfCheck.rule && row._selfCheck.rule.hits) || [],
        llm: row._selfCheck.llm || null,
      },
      after: { ok: false, ruleHits: [], llm: null },
      error: "",
      note: "",
    };
    const ruleBad = row._selfCheck.rule && row._selfCheck.rule.ok === false;
    if (llmIssuesAreQuestionOnly(row._selfCheck.llm, row) && !ruleBad) {
      record.status = "question_issue";
      record.error = "问题本身格式不合格（需上游修正）；不重跑答案";
      row.selfCheck = {
        checkedAt: nowIso(),
        corrected: false,
        ok: false,
        status: record.status,
        error: record.error,
        issues: row._selfCheck.llm.issues || [],
      };
      results.push(record);
      continue;
    }
    if (!questionRow) {
      record.status = "missing_source";
      record.error = "问题文件中找不到该 id";
      row.selfCheck = { checkedAt: nowIso(), corrected: false, ok: false, status: record.status, error: record.error };
      results.push(record);
      continue;
    }
    const res = await regenerateAnswer({ row, questionRow, answerModel, refMap, settings, log, stop, usage: tokenUsage });
    if (!res.ok) {
      record.status = stop.stopped ? "stopped" : "generation_failed";
      record.error = res.error || "";
      row.selfCheck = { checkedAt: nowIso(), corrected: false, ok: false, status: record.status, error: record.error };
      results.push(record);
      continue;
    }

    row.answer = res.answer;
    row.references = res.references;
    row.finishReason = res.finishReason || null;
    row.model = res.model || row.model;
    // 重跑后的 Stage 3/4 输出必须同步回 answer_pipeline；否则 qa.jsonl 的
    // answer 已更新、stage_3/stage_4.output 却仍是旧答案，审计工件不一致。
    if (res.answer_pipeline) row.answer_pipeline = res.answer_pipeline;
    if (res.usage) row.tokens = { prompt: res.usage.promptTokens, completion: res.usage.completionTokens, total: res.usage.totalTokens };
    row._afterCheck = { rule: checkAnswerFormat(row.answer, lang), llm: null };
    record.status = "regenerated";
    record.newLength = String(row.answer || "").length;
    regeneratedRows.push(row);
    results.push(record);
    log(`  重跑 ${row.id}：${oldLength} → ${record.newLength} 字符`);
  }

  // 中途停止时，未进入重跑的拒绝项也记入报告（保留原答案）
  const coveredIds = new Set(results.map((r) => String(r.id)));
  for (const row of rejected) {
    if (coveredIds.has(String(row.id))) continue;
    const record = {
      id: row.id,
      question: row.question,
      status: "stopped",
      oldLength: String(row.answer || "").length,
      newLength: null,
      before: {
        ruleHits: (row._selfCheck.rule && row._selfCheck.rule.hits) || [],
        llm: row._selfCheck.llm || null,
      },
      after: { ok: false, ruleHits: [], llm: null },
      error: "已停止：未重跑",
      note: "",
    };
    results.push(record);
    row.selfCheck = { checkedAt: nowIso(), corrected: false, ok: false, status: record.status, error: record.error };
  }

  // 3. 对重跑结果再自查一次（只一次）
  if (regeneratedRows.length) {
    const llmAfter = await runLlmSelfCheck({
      rows: regeneratedRows,
      judgeModel,
      settings,
      selfCheckPrompt,
      log,
      stop,
      usage: tokenUsage,
      checkKey: "_afterCheck",
    });
    if (llmAfter.error) log(`  重跑后自查(LLM)：${llmAfter.error}`);
    for (const row of regeneratedRows) {
      const after = row._afterCheck || { rule: checkAnswerFormat(row.answer, lang), llm: null };
      const ok = selfCheckOk(after);
      row.selfCheck = {
        checkedAt: nowIso(),
        corrected: true,
        ok,
        status: ok ? "corrected" : "still_failed",
        ruleHits: (after.rule && after.rule.hits) || [],
        llm: after.llm || null,
      };
      const rec = results.find((r) => r.id === row.id);
      if (rec) {
        rec.after = {
          ok,
          ruleHits: row.selfCheck.ruleHits,
          llm: after.llm || null,
        };
        rec.note = ok ? "重跑后通过" : "重跑后仍未通过";
      }
    }
  }

  // 4. 统计修正后状态
  const stillFailing = rejected.filter((r) => !selfCheckOk(r._afterCheck || r._selfCheck));
  const after = {
    total: rows.length,
    rejected: stillFailing.length,
    ruleRejected: stillFailing.filter((r) => {
      const c = r._afterCheck || r._selfCheck;
      return c.rule && c.rule.ok === false;
    }).length,
    llmRejected: stillFailing.filter((r) => {
      const c = r._afterCheck || r._selfCheck;
      return c.llm && c.llm.keep === false;
    }).length,
  };
  const correctedCount = results.filter((r) => r.status === "regenerated").length;
  const passedCount = results.filter((r) => r.status === "regenerated" && r.after.ok).length;
  const generationFailed = results.filter((r) => r.status === "generation_failed" || r.status === "missing_source").length;
  const questionIssues = results.filter((r) => r.status === "question_issue").length;

  // 5. 落盘：QA / meta / 简单报告 / 自查修正报告
  for (const r of rows) {
    delete r._selfCheck;
    delete r._afterCheck;
  }
  fs.writeFileSync(absQa, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

  const correctedAt = nowIso();
  const meta = {
    ...oldMeta,
    tool: oldMeta.tool || "q-a-factual",
    stem,
    qPath: resolvedQPath,
    outDir,
    correctedAt,
    selfCorrect: {
      checkedAt: correctedAt,
      total: rows.length,
      before,
      after,
      checkedLlm: llmPre.checked,
      llmFailedRows: llmPre.failedRows || 0,
      llmError: llmPre.error || null,
      rejected: before.rejected,
      corrected: correctedCount,
      passed: passedCount,
      stillFailed: stillFailing.length,
      generationFailed,
      questionIssues,
      models: { answer: answerModel.modelName || null, judge: judgeModel ? judgeModel.modelName || null : null },
      answerPromptMd5: (() => {
        try {
          const { getAnswerTemplate } = require("./prompts");
          return md5(getAnswerTemplate("en"));
        } catch {
          return null;
        }
      })(),
      selfCheckPromptMd5: md5(selfCheckPrompt),
      tokenUsage,
      durationSec: Math.round((Date.now() - started) / 1000),
      correctionReport: path.basename(paths.correction),
    },
    reportPath: reportPathFor(outDir, stem),
    listPath: listPathFor(outDir, stem),
  };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf8");

  let reportPath = "";
  try {
    const rep = writeQaReport({ stem, qPath: resolvedQPath, qaPath: absQa, outDir, meta });
    reportPath = rep.path;
  } catch (e) {
    log(`简单实验报告重建失败（不影响修正结果）：${e.message}`);
  }

  // QA 清单同步刷新（含最新格式自查判断）
  let listPath = listPathFor(outDir, stem);
  try {
    writeQaList({ stem, qaPath: absQa, outDir, meta });
  } catch (e) {
    log(`QA 清单刷新失败（不影响修正结果）：${e.message}`);
  }

  const reportData = {
    stem,
    createdAt: correctedAt,
    enabled: true,
    qPath: resolvedQPath,
    qaPath: absQa,
    answerModel: answerModel.modelName || answerModel.modelId || "",
    judgeModel: judgeModel ? judgeModel.modelName || judgeModel.modelId || "" : "",
    answerPromptMd5: (() => {
      try {
        const { getAnswerTemplate } = require("./prompts");
        return md5(getAnswerTemplate("en"));
      } catch {
        return null;
      }
    })(),
    selfCheckPromptMd5: md5(selfCheckPrompt),
    selfCheckPrompt,
    promptNote: "QA Format Auditor（server/selfcheck-prompt.md）",
    before,
    after,
    llmChecked: llmPre.checked,
    llmFailedRows: llmPre.failedRows || 0,
    llmFlagged: llmPre.flagged,
    llmError: llmPre.error || "",
    corrected: correctedCount,
    generationFailed,
    questionIssues,
    results,
    tokenUsage,
  };
  try {
    fs.writeFileSync(paths.correction, renderCorrectionReport(reportData), "utf8");
  } catch (e) {
    log(`自查修正报告写出失败（不影响 QA 产物）：${e.message}`);
  }

  log(
    `自查自纠完成：拒绝 ${before.rejected} 条，重跑 ${correctedCount} 条，重跑后通过 ${passedCount} 条，仍失败 ${after.rejected} 条`
  );
  return {
    ok: true,
    stem,
    qaPath: absQa,
    qPath: resolvedQPath,
    outDir,
    correctionPath: paths.correction,
    reportPath,
    before,
    after,
    llmChecked: llmPre.checked,
    llmFailedRows: llmPre.failedRows || 0,
    llmFlagged: llmPre.flagged,
    llmError: llmPre.error || null,
    corrected: correctedCount,
    passed: passedCount,
    generationFailed,
    questionIssues,
    stillFailed: stillFailing.length,
    results,
    tokenUsage,
    durationSec: Math.round((Date.now() - started) / 1000),
  };
}

module.exports = {
  persistCleanSelfChecks,
  ANSWER_FORMAT_RULES,
  SELF_CHECK_PROMPT_PATH,
  getSelfCheckPrompt,
  checkAnswerFormat,
  summarizeSelfCheck,
  selfCheckOk,
  runRuleCheck,
  runLlmSelfCheck,
  regenerateAnswer,
  renderCorrectionReport,
  runSelfCorrection,
};

"use strict";

/**
 * 证据恢复与结构化溯源（知识点的原文依赖重定位；不改命题、不重提取）：
 *
 * 背景：v5 提取提示词要求"每条 source_evidence 支持完整命题、仅 1-2 条短引文"，
 * 对"多个句子/段落共同支撑一个科学聚焦"的知识点过严，导致部分知识点证据缺失
 * （模型未返回 / 归一化丢弃 / split 子点未分配 / merge 幸存点未继承）。
 *
 * 本模块对【既有】知识清单做事后证据接地（evidence recovery）：
 *   1. splitSourceBlocks：确定性源块索引（段落/标题/列表/表格/公式块，稳定 ID + 字符区间），
 *      作为 LLM 定位参照；原文本体永不改动（块 ID 仅为元数据，§3.3）。
 *   2. recoverEvidenceForChunk：每块一次 LLM 调用——逐点判定现有证据是否【集合性】覆盖
 *      命题的全部实质科学内容；不足则从原文定位补充引文（每条注明支撑的命题成分 supports）；
 *      确无原文支撑则如实 unresolved。数学目标（M 点）同路径（§3.7）。
 *   3. 确定性校验：所有引文必须在【本块原文】逐字命中（空白归一化匹配 + 位置回映射），
 *      未命中 → 一次有界重试 → 仍失败则丢弃并留档（绝不静默接受近似改写，§3.4）。
 *   4. buildEvidenceSpans：为全部证据（旧提取 + 新恢复）构造结构化 span
 *      {spanId, blockId, startChar, endChar, quote, supports, origin, verified}，
 *      兼容保留 sourceEvidence 字符串数组接口（下游已依赖，§3.2）。
 *
 * 不做的事：不改命题本身；不做穷举句级提取；不用模糊匹配冒充逐字证据。
 */

const crypto = require("crypto");
const { chatCompletion } = require("./llm");
const { extractJsonFromLLMOutput } = require("./llm-util");
const { fillTemplate, clip } = require("./util");

const EVIDENCE_RECOVERY_PROMPT_VERSION = "evidence-recovery-v1";

const md5 = (s) => crypto.createHash("md5").update(String(s)).digest("hex");

// ---------------------------------------------------------------------------
// 确定性源块索引（§3.3）：按空行切块 + 类型判定 + 稳定 ID + 原文区间
// ---------------------------------------------------------------------------

/**
 * 把 chunk 原文切成确定性源块。块 ID 稳定（按出现顺序 B001…），保留原文区间。
 * 类型：heading / list / table / math / caption / paragraph。
 */
function splitSourceBlocks(content) {
  const text = String(content || "");
  const blocks = [];
  const re = /\n{2,}/g;
  let start = 0;
  let m;
  const push = (from, to) => {
    const raw = text.slice(from, to);
    if (!raw.trim()) return;
    const first = raw.trim().split("\n")[0].trim();
    let type = "paragraph";
    if (/^#{1,6}\s/.test(first)) type = "heading";
    else if (/^\$\$/.test(first)) type = "math";
    else if (/^\|/.test(first)) type = "table";
    else if (/^!\[/.test(first) || /^(figure|table|图|表)\s*\d*/i.test(first)) type = "caption";
    else if (raw.trim().split("\n").every((l) => /^\s*([-*+] |\d+\. |>)/.test(l))) type = "list";
    blocks.push({ blockId: `B${String(blocks.length + 1).padStart(3, "0")}`, type, startChar: from, endChar: to, text: raw });
  };
  while ((m = re.exec(text))) {
    if (m.index > start) push(start, m.index);
    start = re.lastIndex;
  }
  if (start < text.length) push(start, text.length);
  return blocks;
}

/** 空白归一化：norm[i] 的原文字符位置 = map[i]（供引文定位回映射） */
function buildNormMap(text) {
  let norm = "";
  const map = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (norm.endsWith(" ")) continue;
      norm += " ";
      map.push(i);
    } else {
      norm += ch;
      map.push(i);
    }
  }
  return { norm, map };
}

/**
 * 在单一归一化视图（norm + map）上定位引文 → {startChar, endChar}；失败返回 null。
 * 匹配口径：空白归一化子串（与提取校验同一容差：换行/多空格视为等价；标点/措辞差异不算命中）。
 * 前缀退步（长引文以省略号截断）只接受「整条引文在命中位置逐字一致」的情形：
 * 命中前缀之后若中途出现实质差异（改写/错字，如 events 对 e\-vents），按未命中处理（§3.4 不允许伪装逐字）；
 * 仅引文剩余部分为省略号（真正的截断引用）时接受，span 只覆盖已逐字匹配的前缀。
 */
function locateInNorm({ norm, map }, raw) {
  let at = norm.indexOf(raw);
  let len = raw.length;
  if (at < 0) {
    for (const plen of [120, 60]) {
      if (raw.length > plen) {
        const p = norm.indexOf(raw.slice(0, plen));
        if (p >= 0) { at = p; break; }
      }
    }
    if (at >= 0) {
      let i = 0;
      while (i < raw.length && at + i < norm.length && raw[i] === norm[at + i]) i++;
      if (i < raw.length && !/^[\s.…]*$/.test(raw.slice(i))) return null; // 中途实质差异 → 改写，不是逐字
      len = Math.min(i, raw.length);
    } else {
      return null;
    }
  }
  const qlen = Math.min(len, map.length - at);
  return { startChar: map[at], endChar: map[at + qlen - 1] + 1 };
}

/**
 * 在原文中定位引文 → {startChar, endChar, blockId}；失败返回 null。
 * 硬转义等价（仅限"整词转义"）：原正文 \\*word\\* 与引文 word 互为等价书写——
 * 注意这不是模糊匹配：去除的是 markdown 清洗产物人为添加的转义符，语义字符集完全一致；
 * \\-vents ≠ vents 这类"拆词转义"【不】算等价（原文即含连字符，改写即改写，按未命中处理）。
 */
function locateQuote(content, normInfo, blocks, quote) {
  const raw = String(quote || "").replace(/\s+/g, " ").trim();
  if (!raw) return null;
  const direct = locateInNorm(normInfo, raw);
  if (direct) {
    const blockId = (blocks.find((b) => direct.startChar >= b.startChar && direct.startChar < b.endChar) || {}).blockId || "";
    return { ...direct, blockId };
  }
  // 整词转义等价：原文含 markdown 转义（\*word\*、孤立 \-），模型引用了去转义形式。
  // 在「原文去转义视图」上定位，位置经视图字符位置映射表精确回映原文区间——
  // 语义字符集完全一致（仅去除了清洗产物人为添加的转义符），非模糊匹配；
  // e\-vents ≠ events 这类"拆词转义"不在此列（词内连字符保留，改写即改写）。
  const stripWordEsc = (s) => s
    .replace(/(^|\s|[^\\*])\\?\*([^*\n]*?)\\?\*(?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/\\([$&+,.\/:;<=>@\[\]^_`{|}~])/g, "$1"); // 孤立转义标点 \. → .（\- 不在此列：词内连字符保留）
  if (stripWordEsc(content) !== content) {
    const view = stripWordEsc(content);
    const viewInfo = buildNormMap(view);
    const vloc = locateInNorm(viewInfo, raw);
    if (vloc) {
      const vStart = vloc.startChar;
      const vEnd = vloc.endChar;
      // 视图位置 → 原文位置（视图仅删转义符：字符数 ≤ 原文；从头部同步双指针扫描）
      let oi = 0, vi = 0;
      const syncTo = (vTarget) => {
        while (vi < vTarget && oi < content.length) {
          if (view[vi] === content[oi]) { vi++; oi++; }
          else if (content[oi] === "\\") oi += /\\[$&+,.\/:;<=>@\[\]^_`{|}~*]/.test(content[oi + 1] || "") ? 2 : 1;
          else oi++;
        }
      };
      syncTo(vStart);
      const startChar = oi;
      syncTo(vEnd);
      const endChar = oi;
      if (startChar < content.length) {
        const blockId = (blocks.find((b) => startChar >= b.startChar && startChar < b.endChar) || {}).blockId || "";
        return { startChar, endChar, blockId, viaEscapedEquivalence: true };
      }
    }
  }
  return null;
}

/**
 * 结构化 span 构造（§3.2/3.3 legacy fallback）：把一组已验证引文转为
 * {spanId, blockId, startChar, endChar, quote, supports, origin, verified}，按去重后顺序编号。
 */
function buildEvidenceSpans(ownerId, quotesWithSupports, { content, normInfo, blocks, origin, startNo = 1 }) {
  const spans = [];
  const seen = new Set();
  let n = startNo;
  for (const item of quotesWithSupports) {
    const quote = typeof item === "string" ? item : String((item && item.quote) || "");
    const supports = typeof item === "string" ? [] : Array.isArray(item && item.supports) ? item.supports.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 6) : [];
    const norm = quote.replace(/\s+/g, " ").trim();
    const key = norm.toLowerCase();
    if (!norm || seen.has(key)) continue;
    const loc = locateQuote(content, normInfo, blocks, quote);
    if (!loc) continue;
    seen.add(key);
    spans.push({
      spanId: `${ownerId}-EV-${String(n).padStart(2, "0")}`,
      blockId: loc.blockId,
      startChar: loc.startChar,
      endChar: loc.endChar,
      quote: norm,
      supports,
      origin,
      verified: true,
    });
    n++;
  }
  return { spans, spanCount: n };
}

// ---------------------------------------------------------------------------
// 恢复提示词（§3.5）：定位缺失/不足的原文支撑，不生成新知识
// ---------------------------------------------------------------------------

const EVIDENCE_RECOVERY_PROMPT_EN = `# Role: Scientific Source-Evidence Recovery Specialist

## Task

You receive one textbook chunk, presented as a numbered sequence of source blocks (B001, B002, …), together with the chunk's existing knowledge points and mathematical targets. Each knowledge point is a scientific proposition whose evidence may be missing, incomplete, or scattered across several sentences, paragraphs, or an equation plus its explanatory text.

Your job is NOT to create new knowledge. For each existing knowledge point and mathematical target, decide whether its CURRENT source evidence, taken together, covers all the material scientific claims of the proposition, and when it does not, locate the missing original passages.

## Rules for every item

- Judge evidence COVERAGE COLLECTIVELY: the full set of evidence spans must support all material claims of the proposition; an individual span does NOT need to support the whole proposition. Conditions, assumptions, direction, scales, and limitations in the proposition all need support.
- If the existing evidence already covers the proposition collectively, return "status": "sufficient" and no additional evidence.
- If support is missing or partial, return "status": "additions" and locate "additional_evidence": exact quotations FROM THE SUPPLIED SOURCE TEXT for each uncovered claim component, each with a short "supports" note (which part of the proposition it supports).
- If a material claim genuinely has no support in this chunk, return "status": "unresolved" with a short "note" naming the unsupported part. Do NOT invent quotations. Do NOT paraphrase: every quote must be copied verbatim from the source blocks.
- Quote the minimal passage that carries the needed support (usually 1-3 sentences); do not copy whole paragraphs or blocks unnecessarily.
- Equations may be quoted inside evidence spans when they carry the support (copy them exactly, including $ delimiters).

## Output

Return valid JSON only, no markdown fences:

{"knowledge_points":[{"node_id":"K1","status":"sufficient","additional_evidence":[{"quote":"exact source quotation","supports":"which claim component this supports"}],"note":""}],"math_targets":[{"target_id":"M1","status":"additions","additional_evidence":[{"quote":"...","supports":"..."}],"note":""}]}

- Every node_id / target_id must be one of the supplied IDs. Return an entry for EVERY supplied item.
- status: sufficient | additions | unresolved. additional_evidence may be empty.
- No extra fields.

## Source Blocks

{{sourceBlocks}}

## Knowledge Points

{{pointsPayload}}

## Mathematical Targets

{{mathPayload}}`;

// ---------------------------------------------------------------------------
// 单块证据恢复（一次调用 + 校验 + 一次有界重试）
// ---------------------------------------------------------------------------

const STATUS_VALUES = new Set(["sufficient", "additions", "unresolved"]);

function parseRecoveryOutput(out, { pointIds, targetIds }) {
  const parsed = extractJsonFromLLMOutput(String(out || ""));
  if (parsed === undefined || !parsed || typeof parsed !== "object") return { error: "恢复输出不是合法 JSON" };
  const points = [];
  const targets = [];
  const issues = [];
  const seenP = new Set();
  for (const p of Array.isArray(parsed.knowledge_points) ? parsed.knowledge_points : []) {
    if (!p || typeof p !== "object") continue;
    const id = String(p.node_id || "").trim();
    if (!id || !pointIds.has(id) || seenP.has(id)) {
      issues.push(`未知/重复 node_id：${id || "(空)"}（忽略）`);
      continue;
    }
    seenP.add(id);
    const status = STATUS_VALUES.has(String(p.status || "").trim()) ? String(p.status).trim() : "unresolved";
    const additions = (Array.isArray(p.additional_evidence) ? p.additional_evidence : [])
      .filter((e) => e && typeof e === "object")
      .map((e) => ({ quote: String(e.quote || "").trim(), supports: String(e.supports || "").trim() }))
      .filter((e) => e.quote);
    points.push({ id, status, additions, note: String(p.note || "").trim().slice(0, 300) });
  }
  const seenT = new Set();
  for (const t of Array.isArray(parsed.math_targets) ? parsed.math_targets : []) {
    if (!t || typeof t !== "object") continue;
    const id = String(t.target_id || "").trim();
    if (!id || !targetIds.has(id) || seenT.has(id)) {
      issues.push(`未知/重复 target_id：${id || "(空)"}（忽略）`);
      continue;
    }
    seenT.add(id);
    const status = STATUS_VALUES.has(String(t.status || "").trim()) ? String(t.status).trim() : "unresolved";
    const additions = (Array.isArray(t.additional_evidence) ? t.additional_evidence : [])
      .filter((e) => e && typeof e === "object")
      .map((e) => ({ quote: String(e.quote || "").trim(), supports: String(e.supports || "").trim() }))
      .filter((e) => e.quote);
    targets.push({ id, status, additions, note: String(t.note || "").trim().slice(0, 300) });
  }
  // 漏判的条目按 unresolved 兜底（不静默丢失）
  for (const id of pointIds) if (!seenP.has(id)) { points.push({ id, status: "unresolved", additions: [], note: "恢复输出未覆盖该点，按 unresolved 兜底" }); issues.push(`node ${id} 未被恢复输出覆盖`); }
  for (const id of targetIds) if (!seenT.has(id)) { targets.push({ id, status: "unresolved", additions: [], note: "恢复输出未覆盖该目标，按 unresolved 兜底" }); issues.push(`target ${id} 未被恢复输出覆盖`); }
  return { points, targets, issues };
}

/**
 * 对单个 chunk 的既有知识清单执行证据恢复。
 * @param {Object} p { chunk, points, mathTargets, settings, model, callModel, tokens, log, stop, signal, jsonMode, maxRetries }
 *   points: [{id, proposition, sourceEvidence, keyVariables, keyProcesses}]（提取后的最终点）
 * @returns {Promise<{points, mathTargets, ms, attempts}>} 每点 {id, status, verifiedAdditions, failedQuotes, note}
 */
async function recoverEvidenceForChunk({ chunk, points, mathTargets, settings, model, callModel = chatCompletion, tokens, log = () => {}, stop = { stopped: false }, signal, jsonMode = false, maxRetries = 1 }) {
  const cfg = (settings && settings.taskConfig && settings.taskConfig.knowledgeExtraction) || {};
  const content = String(chunk.content || "");
  if (!content.trim()) throw new Error("块正文为空，无法恢复证据");
  const pts = (points || []).filter((p) => p && p.id && p.proposition);
  const mts = (mathTargets || []).filter((m) => m && m.id && (m.statement || (m.equations || []).length));
  if (!pts.length && !mts.length) return { points: [], mathTargets: [], ms: 0, attempts: 0 };

  const blocks = splitSourceBlocks(content);
  const normInfo = buildNormMap(content);
  const sourceView = blocks.map((b) => `[${b.blockId} ${b.type}]\n${b.text}`).join("\n\n");
  const pointsPayload = pts.map((p) => ({
    node_id: p.id,
    proposition: p.proposition,
    existing_evidence: (p.sourceEvidence || []).slice(0, 6),
    anchors: [...(p.keyVariables || []).slice(0, 6), ...(p.keyProcesses || []).slice(0, 6)],
  }));
  const mathPayload = mts.map((m) => ({
    target_id: m.id,
    statement: clip(m.statement, 400),
    equations: (m.equations || []).slice(0, 4),
    existing_evidence: (m.sourceEvidence || []).slice(0, 6),
  }));
  const pointIds = new Set(pts.map((p) => p.id));
  const targetIds = new Set(mts.map((m) => m.id));

  const buildPrompt = (failedFeedback) =>
    fillTemplate(EVIDENCE_RECOVERY_PROMPT_EN, {
      sourceBlocks: sourceView,
      pointsPayload: JSON.stringify(pointsPayload, null, 1),
      mathPayload: JSON.stringify(mathPayload, null, 1),
    }) + (failedFeedback ? `\n\n## Retry Notice\n\nThe following quotations were NOT found verbatim in the source text. Re-locate them exactly from the source blocks, or mark the relevant item unresolved:\n${failedFeedback.map((f) => `- [${f.owner}] ${clip(f.quote, 140)}`).join("\n")}` : "");

  const timeoutMs = Math.max(5000, Number(cfg.timeoutMs) || 600000);
  const retries = Math.max(0, Number(cfg.retries) ?? 1);
  const started = Date.now();
  let parsed = null;
  let attempts = 0;
  let lastErr = null;
  let feedback = null;
  const maxAttempts = 1 + Math.max(0, Number(maxRetries) || 0);

  while (attempts < maxAttempts && !stop.stopped) {
    attempts++;
    let out;
    try {
      const modelCfg = { ...model, maxTokens: Math.max(8192, model.maxTokens || 8192) };
      if (jsonMode) modelCfg.jsonMode = true;
      out = await callModel(modelCfg, buildPrompt(feedback), { timeoutMs, retries, signal, tokens, stage: "证据恢复" });
    } catch (e) {
      if (stop.stopped) throw e;
      lastErr = e;
      break;
    }
    const res = parseRecoveryOutput(out, { pointIds, targetIds });
    if (res.error) {
      lastErr = new Error(res.error);
      feedback = null;
      continue; // 解析失败 → 重试（不再叠加 feedback）
    }
    // 校验所有补充引文；未命中的进入反馈，触发一次重试
    const failed = [];
    for (const p of res.points) {
      for (const a of p.additions) {
        if (!locateQuote(content, normInfo, blocks, a.quote)) failed.push({ owner: p.id, quote: a.quote });
      }
    }
    for (const t of res.targets) {
      for (const a of t.additions) {
        if (!locateQuote(content, normInfo, blocks, a.quote)) failed.push({ owner: t.id, quote: a.quote });
      }
    }
    parsed = res;
    if (!failed.length) break;
    if (attempts >= maxAttempts) {
      parsed.failedQuotes = failed; // 记录后由调用方剔除（绝不静默接受）
      log(`  证据恢复：${failed.length} 条补充引文未逐字命中（已重试仍失败，剔除并留档）`);
      break;
    }
    feedback = failed;
    log(`  证据恢复：${failed.length} 条补充引文未逐字命中，重试定位…`);
  }
  if (!parsed) throw lastErr || new Error("证据恢复无有效输出");

  return { points: parsed.points, mathTargets: parsed.targets, failedQuotes: parsed.failedQuotes || [], issues: parsed.issues || [], ms: Date.now() - started, attempts };
}

/**
 * 把恢复结果应用到单个知识点/数学目标（纯函数，供 CLI 与自测复用）。
 * 返回更新后的 point 对象（就地修改并返回）：
 *   sourceEvidence = 旧(已验证) ∪ 新增(已验证)，按 norm 去重；
 *   sourceEvidenceSpans = 全部 span（origin: extraction | recovery）；
 *   evidenceStatus: verified（有 span 且恢复判定 sufficient/additions 已补齐）| partial（有 span 但 unresolved）| unresolved（无 span）。
 */
function applyRecoveryToItem(item, recovery, { content, normInfo, blocks, isTarget = false }) {
  const ownerId = item.id;
  const existing = Array.isArray(item.sourceEvidence) ? item.sourceEvidence : [];
  const verifiedAdditions = [];
  const failedQuotes = [];
  const failedSet = new Set((recovery.failedQuotes || []).filter((f) => f.owner === ownerId).map((f) => f.quote.replace(/\s+/g, " ").trim()));
  for (const a of (recovery.additions || [])) {
    const norm = String(a.quote || "").replace(/\s+/g, " ").trim();
    if (!norm) continue;
    if (failedSet.has(norm)) { failedQuotes.push(norm); continue; }
    if (locateQuote(content, normInfo, blocks, norm)) verifiedAdditions.push({ quote: norm, supports: a.supports || "" });
    else failedQuotes.push(norm);
  }
  // 旧证据中未能在原文定位的（理论上不该有——提取期已过滤）剔除并不计入
  const existingQuotes = existing.map((q) => ({ quote: q, supports: "" }));
  const { spans } = buildEvidenceSpans(ownerId, [...existingQuotes, ...verifiedAdditions], { content, normInfo, blocks, origin: "extraction" });
  // origin 修正：后半部分为 recovery
  const nOld = existingQuotes.length;
  spans.forEach((s, i) => { s.origin = i < nOld ? "extraction" : "recovery"; });
  const mergedEvidence = [...new Map([...existing, ...verifiedAdditions.map((v) => v.quote)].map((q) => [q.replace(/\s+/g, " ").trim().toLowerCase(), q])).values()];
  const hasSpan = spans.length > 0;
  const status = hasSpan && (recovery.status === "sufficient" || recovery.status === "additions") ? "verified" : hasSpan ? "partial" : "unresolved";
  item.sourceEvidence = mergedEvidence;
  item.sourceEvidenceSpans = spans;
  item.evidenceStatus = status;
  item.evidenceRecovery = {
    version: EVIDENCE_RECOVERY_PROMPT_VERSION,
    status: recovery.status || "unresolved",
    note: recovery.note || "",
    added: verifiedAdditions.length,
    failedQuotes,
  };
  void isTarget;
  return item;
}

/** 恢复缓存键：内容 + 清单签名 + 提示词版本 + 模型 */
function recoveryCacheKey({ contentHash, inventorySig, modelId }) {
  return md5([contentHash, EVIDENCE_RECOVERY_PROMPT_VERSION, inventorySig, modelId].join("|"));
}

module.exports = {
  EVIDENCE_RECOVERY_PROMPT_EN,
  EVIDENCE_RECOVERY_PROMPT_VERSION,
  splitSourceBlocks,
  buildNormMap,
  locateQuote,
  buildEvidenceSpans,
  recoverEvidenceForChunk,
  applyRecoveryToItem,
  recoveryCacheKey,
  parseRecoveryOutput,
};

"use strict";

/**
 * 参考文献处理（答案生成侧，完整移植自 md-qa/server/refs.js，ESM → CommonJS）：
 * - parseReferences:   解析 `[ref-N] display — full entry` 统一参考文献表（亦可从 -q-refs.json 快照构造）
 * - refsInText:        提取块内容中出现的 ref id（<span cite="ref-N"> 与裸 [ref-N]）
 * - buildRefAppendix:  生成追加到块内容末尾的“本块引用文献”附表（A 生成阶段可见）
 * - resolveAnswerRefs: 从答案回溯用到的文献（USED_REFS 标记 → 裸 ref-N → (Author, Year) 模糊匹配）
 * - appendRefsToAnswer: 完整条目以 References 块附在答案末尾
 */

const REF_LINE_RE = /^\[ref-(\d+)\]\s+(.+)$/;
const DASH_SPLIT_RE = /\s+[—–]\s+|\s+--\s+/;

/** 从 md 文本解析参考文献表 */
function parseReferences(md) {
  return refsFromList(refLinesFromMd(md));
}

/** 从 `[ref-N] display — entry` 行数组（如 -q-refs.json 快照）构造 Map */
function refsFromList(list) {
  const map = new Map();
  for (const item of list || []) {
    if (item && item.id) {
      map.set(item.id, { id: item.id, num: item.num, display: item.display, entry: item.entry, year: item.year, key: normalizeName(item.display) });
    }
  }
  return map;
}

function refLinesFromMd(md) {
  const out = [];
  for (const rawLine of String(md || "").split(/\r?\n/)) {
    const m = REF_LINE_RE.exec(rawLine.trim());
    if (!m) continue;
    const num = parseInt(m[1], 10);
    const rest = m[2].trim();
    let display = rest;
    let entry = rest;
    const dashM = DASH_SPLIT_RE.exec(rest);
    if (dashM && dashM.index > 0) {
      display = rest.slice(0, dashM.index).trim();
      entry = rest.slice(dashM.index + dashM[0].length).trim();
    }
    const yearM = /\(((?:19|20)\d{2}[a-z]?)\)\s*$/.exec(display);
    out.push({ id: "ref-" + num, num, display, entry, year: yearM ? yearM[1] : "" });
  }
  return out;
}

/** 提取一段文本中引用到的 ref id，按编号升序去重 */
function refsInText(text) {
  const ids = new Set();
  for (const m of String(text || "").matchAll(/(?:cite="ref-(\d+)"|\[ref-(\d+)\])/g)) {
    ids.add("ref-" + (m[1] || m[2]));
  }
  return [...ids].sort((a, b) => parseInt(a.slice(4), 10) - parseInt(b.slice(4), 10));
}

/** 生成追加到块内容末尾的参考文献附表 */
function buildRefAppendix(ids, refMap) {
  const lines = [
    "",
    "------ 本段引用文献（仅供答案生成时核对，禁止照抄进答案正文） ------",
  ];
  for (const id of ids) {
    const ref = refMap.get(id);
    if (ref) lines.push(`[${ref.id}] ${ref.display} — ${ref.entry}`);
    else lines.push(`[${id}] (缺失条目)`);
  }
  lines.push("------ 引用文献结束 ------", "");
  return lines.join("\n");
}

/**
 * 解析答案文本：剥离 USED_REFS 标记行，回溯答案实际用到的文献。
 * @returns {{answer:string, refs:Array<{id,display,entry}>, viaMarker:boolean}}
 */
function resolveAnswerRefs(answer, refMap) {
  let text = String(answer || "").trim();
  const used = new Set();
  let viaMarker = false;

  const markerM = /^.*USED_REFS\s*[:：]\s*(.*)$/im.exec(text);
  if (markerM) {
    viaMarker = true;
    for (const m of markerM[1].matchAll(/ref-(\d+)/g)) used.add("ref-" + m[1]);
    text = (text.slice(0, markerM.index) + text.slice(markerM.index + markerM[0].length)).trimEnd();
  }

  for (const m of text.matchAll(/\[?ref-(\d+)\]?/g)) used.add("ref-" + m[1]);

  for (const m of text.matchAll(/\(([^()]{2,80}?),?\s*((?:19|20)\d{2}[a-z]?)\)/g)) {
    const cited = normalizeName(m[1]);
    const year = String(m[2]);
    if (!cited) continue;
    for (const ref of refMap.values()) {
      if (used.has(ref.id)) continue;
      if (ref.year && ref.year !== year) continue;
      if (nameSimilar(cited, ref.key)) used.add(ref.id);
    }
  }

  // 叙述式引用：Chan (1995) / Schmidt et al. (2001)（人名在括号外，括号内仅年份）
  for (const m of text.matchAll(
    /\b([A-Z][A-Za-z''\u2019.-]+(?:\s+(?:et\s+al\.?|and\s+[A-Z][A-Za-z''\u2019.-]+))?)\s*\(((?:19|20)\d{2}[a-z]?)\)/g
  )) {
    const cited = normalizeName(m[1]);
    const year = String(m[2]);
    if (!cited || cited.length < 3) continue;
    for (const ref of refMap.values()) {
      if (used.has(ref.id)) continue;
      if (ref.year && ref.year !== year) continue;
      if (nameSimilar(cited, ref.key)) used.add(ref.id);
    }
  }

  const refs = [...used]
    .filter((id) => refMap.has(id))
    .sort((a, b) => parseInt(a.slice(4), 10) - parseInt(b.slice(4), 10))
    .map((id) => {
      const r = refMap.get(id);
      return { id: r.id, display: r.display, entry: r.entry };
    });
  return { answer: text, refs, viaMarker };
}

/** 将完整条目以 References 块附在答案末尾 */
function appendRefsToAnswer(answer, refs) {
  if (!refs || refs.length === 0) return answer;
  const block = refs.map((r) => `- [${r.id}] ${r.entry}`).join("\n");
  return `${answer}\n\nReferences\n${block}`;
}

function normalizeName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/(?:et\s+al\.?|and\s+others|e\.g\.,?|see|cf\.)/g, " ")
    .replace(/[^a-z\u00c0-\u024f\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function nameSimilar(a, b) {
  if (!a || !b) return false;
  if (a === b || b.startsWith(a) || a.startsWith(b)) return true;
  const ta = a.split(" ").filter((w) => w.length > 1);
  const tb = b.split(" ").filter((w) => w.length > 1);
  if (ta.length === 0 || tb.length === 0) return false;
  return ta[0] === tb[0]; // 首词（姓氏）相同即认为命中
}

module.exports = {
  parseReferences,
  refsFromList,
  refsInText,
  buildRefAppendix,
  resolveAnswerRefs,
  appendRefsToAnswer,
};

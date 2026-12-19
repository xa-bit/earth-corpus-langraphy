"use strict";

/**
 * wiki-qa QA 审阅总览（Markdown，左右双栏）。
 *
 * 设计目标（对齐 chunks-knowledge-groups / chunks-q-factual 的 overview 约定）：
 *   - 左栏：该 wiki 条目清理后的完整有用信息（Definition 定义框 + 导言 + 正文章节）；
 *           References / See also / Related articles / 作者框 / 图注 / 公式表等噪声不进入。
 *   - 右栏：该条目Generated QA。
 *   - 每个 QA 对应的源段落与 QA 卡片使用同一种高亮色/阴影；颜色按段落在分部内交替循环 8 色。
 *   - 每个 overview 分部的承载能力受限：最多 90 个 wiki 条目、源+QA 原始文本约 ≤450K 字符。
 *     超过容量的条目/文章会被拆到多个分部，防止预览卡顿。
 *
 * 输出：
 *   overview.md      索引（所有分部、条目与 QA 数）
 *   overview1.md…    左右对照分部
 */

const fs = require("fs");
const path = require("path");
const { splitParagraphs } = require("./paragraphs");
const { renderMathToHtml, looksLikeMath } = require("./math");

const MAX_ENTRIES_PER_OVERVIEW = 90; // 3x the previous limit of 30 entries, reducing part count
const MAX_CHARS_PER_OVERVIEW = 450000; // source + QA text budget (3x the previous 150K), reducing part count for review

/** 8 色高亮调色板（与 chunks-knowledge / md-chunks 同源） */
const PALETTE = [
  { bg: "#FFF3B0", fg: "#8A6D00", name: "yellow" },
  { bg: "#D9F2D9", fg: "#1E6B3A", name: "green" },
  { bg: "#D9E8FB", fg: "#1D4F91", name: "blue" },
  { bg: "#F6DCF3", fg: "#8A1F73", name: "purple" },
  { bg: "#FFE3CC", fg: "#A34A00", name: "orange" },
  { bg: "#D6F0F0", fg: "#0E6B6B", name: "teal" },
  { bg: "#F0E6D6", fg: "#7A4A1F", name: "brown" },
  { bg: "#E3E3F0", fg: "#3D3D8F", name: "slate" },
];
const colorOf = (i) => PALETTE[((i % PALETTE.length) + PALETTE.length) % PALETTE.length];

const nowIso = () => new Date().toISOString();

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const MATH_TOKEN_RE = /\u0002M(\d+)\u0002/g;

/**
 * Protect $...$ / $$...$$ segments and render them to MathML placeholders.
 * Unrecognised pairs (for example currency amounts) stay literal.
 */
function maskMathForRender(text) {
  const src = String(text == null ? "" : text);
  const store = [];
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (
      ch !== "$" ||
      (i > 0 && src[i - 1] === "\\") ||
      // US$5.17 / A$5: currency prefix, not a math delimiter.
      (i > 0 && /[A-Za-z0-9]/.test(src[i - 1]) && /[0-9]/.test(src[i + 1] || ""))
    ) {
      out += ch;
      i++;
      continue;
    }
    if (src[i + 1] === "$") {
      const end = src.indexOf("$$", i + 2);
      if (end >= 0) {
        const html = renderMathToHtml(src.slice(i + 2, end), true);
        if (html) {
          store.push(html);
          out += `\u0002M${store.length - 1}\u0002`;
          i = end + 2;
          continue;
        }
      }
      out += ch;
      i++;
      continue;
    }
    const end = src.indexOf("$", i + 1);
    if (end >= 0) {
      const tex = src.slice(i + 1, end);
      if (looksLikeMath(tex)) {
        const html = renderMathToHtml(tex, false);
        if (html) {
          store.push(html);
          out += `\u0002M${store.length - 1}\u0002`;
          i = end + 1;
          continue;
        }
      }
    }
    out += ch;
    i++;
  }
  return {
    text: out,
    restore: (escaped) => escaped.replace(MATH_TOKEN_RE, (m, idx) => (store[Number(idx)] != null ? store[Number(idx)] : m)),
  };
}

function renderInline(text) {
  const math = maskMathForRender(text);
  let s = escapeHtml(math.text);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  return math.restore(s);
}

/** 轻量 Markdown→HTML：保留段落、换行、粗体、斜体、行内代码与简单列表；不处理公式渲染。 */
function mdToHtml(text) {
  const t = String(text || "").replace(/\r\n?/g, "\n");
  if (!t.trim()) return "";
  const lines = t.split("\n");
  const html = [];
  let plain = [];
  let list = null; // { type: "ul"|"ol", items: [] }
  const flushPlain = () => {
    if (!plain.length) return;
    html.push('<p style="margin:4px 0;">' + plain.map((x) => renderInline(x)).join("<br>") + "</p>");
    plain = [];
  };
  const flushList = () => {
    if (!list) return;
    const tag = list.type;
    const attrs = [];
    if (tag === "ol" && list.start && list.start !== 1) attrs.push(`start="${list.start}"`);
    html.push(
      "<" + tag + ' style="margin:4px 0 4px 18px; padding-left:6px;"' + (attrs.length ? " " + attrs.join(" ") : "") + ">" +
        list.items
          .map((x) => {
            const text = typeof x === "string" ? x : x.text;
            const value = typeof x === "object" && x.value ? ` value="${x.value}"` : "";
            return "<li" + value + ">" + renderInline(text) + "</li>";
          })
          .join("") +
        "</" + tag + ">"
    );
    list = null;
  };
  for (const line of lines) {
    if (!line.trim()) {
      // 列表项之间允许空行，保持同一列表；普通段落空行则分段。
      if (!list) flushPlain();
      continue;
    }
    const m = line.match(/^\s*[-*+•]\s+(.*)$/);
    const n = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    if (m || n) {
      flushPlain();
      const type = m ? "ul" : "ol";
      if (!list || list.type !== type) {
        flushList();
        const start = n ? Number(n[1]) : 0;
        list = { type, items: [], start };
      }
      list.items.push(m ? m[1] : { text: n[2], value: Number(n[1]) });
    } else {
      flushList();
      plain.push(line);
    }
  }
  flushList();
  flushPlain();
  return html.join("");
}

function blockSize(block) {
  return String((block && block.text) || "").length + String((block && block.heading) || "").length + 24;
}

function rowSize(row) {
  return String((row && row.question) || "").length + String((row && row.answer) || "").length + 48;
}

function entryKey(entry) {
  return entry.relFile || entry.file || entry.title || "";
}

function rowBlockId(row) {
  return String((row && row.source && (row.source.block_id || row.source.blockId)) || "");
}

/** 旧 QA 行缺少 block_id 时的保守回退；优先按类型/章节/答案定位。 */
function fallbackBlockId(row, blocks) {
  const kind = row.label || (row.source && row.source.source_field) || "";
  const section = (row.source && row.source.section) || "";
  const answer = String(row.answer || "");
  if (kind === "lead") {
    const b = blocks.find((x) => x.id === "lead");
    if (b) return b.id;
  }
  if (kind === "definition") {
    const hit = blocks.find((x) => x.kind === "definition" && (x.text === answer || x.text.includes(answer)));
    if (hit) return hit.id;
    const first = blocks.find((x) => x.kind === "definition");
    if (first) return first.id;
  }
  const hitSection = blocks.find(
    (x) =>
      x.id === "section:" + section ||
      (x.path && x.path.join(" — ") === section) ||
      String(x.heading || "") === section
  );
  if (hitSection) return hitSection.id;
  const hitText = blocks.find((x) => x.text && (x.text === answer || x.text.includes(answer)));
  if (hitText) return hitText.id;
  return "";
}

/**
 * 将 QA 行映射到源块；返回 { rowsByBlock, rowToBlock, blocks }。
 * 无法定位的 QA 收进一个伪块，左栏显示提示，右栏仍列出 QA。
 */
function mapRowsToBlocks(rows, sourceBlocks) {
  let blocks = Array.isArray(sourceBlocks) ? sourceBlocks.slice() : [];
  const rowsByBlock = new Map();
  const rowToBlock = new Map();
  let unmapped = [];
  for (const row of rows || []) {
    let bid = rowBlockId(row);
    if (!blocks.some((b) => b.id === bid)) bid = fallbackBlockId(row, blocks);
    if (!bid) {
      unmapped.push(row);
      continue;
    }
    rowToBlock.set(row, bid);
    if (!rowsByBlock.has(bid)) rowsByBlock.set(bid, []);
    rowsByBlock.get(bid).push(row);
  }
  if (unmapped.length) {
    const pseudo = blocks.find((b) => b.id === "__unmapped");
    const b = pseudo || { id: "__unmapped", kind: "unmapped", heading: "(source block not located)", text: "", path: [] };
    if (!pseudo) blocks.push(b);
    rowsByBlock.set(b.id, (rowsByBlock.get(b.id) || []).concat(unmapped));
    for (const row of unmapped) rowToBlock.set(row, b.id);
  }
  if (!blocks.length && (rows || []).length) {
    const b = { id: "__qa_only", kind: "unmapped", heading: "(no source block available)", text: "", path: [] };
    blocks = [b];
    rowsByBlock.set(b.id, (rows || []).slice());
    for (const row of rows || []) rowToBlock.set(row, b.id);
  }
  return { rowsByBlock, rowToBlock, blocks };
}

/** 把一个条目的源块+QA 拆成不超过字符预算的单元。 */
function buildUnitsForEntry(entry, maxChars) {
  const rows = Array.isArray(entry.rows) ? entry.rows : [];
  const mapped = mapRowsToBlocks(rows, entry.blocks);
  const { rowsByBlock, rowToBlock, blocks } = mapped;
  const units = [];
  let cur = { blocks: [], rows: [], size: 0, rowsByBlock: new Map(), rowToBlock: new Map() };
  const flush = () => {
    if (!cur.blocks.length && !cur.rows.length) return;
    units.push(cur);
    cur = { blocks: [], rows: [], size: 0, rowsByBlock: new Map(), rowToBlock: new Map() };
  };
  for (const b of blocks) {
    const br = rowsByBlock.get(b.id) || [];
    const segSize = blockSize(b) + br.reduce((n, r) => n + rowSize(r), 0);
    if (cur.blocks.length && cur.size + segSize > maxChars) flush();
    cur.blocks.push(b);
    cur.size += blockSize(b);
    cur.rows.push(...br);
    cur.rowsByBlock.set(b.id, br);
    for (const r of br) cur.rowToBlock.set(r, b.id);
    cur.size += br.reduce((n, r) => n + rowSize(r), 0);
    // 单个源块已经超出预算：它独占一个单元，保证信息不丢（极端情况下仍会略超）。
    if (cur.size > maxChars) flush();
  }
  // 理论上不会剩 unmapped（已并入伪块），这里兜底。
  flush();
  const rejectedSize = (entry.rejected || []).reduce((n, r) => n + String(r.reason || "").length + String(r.text || "").length + 40, 0);
  if (units.length && rejectedSize) units[0].size += rejectedSize;
  for (let i = 0; i < units.length; i++) {
    units[i].entryPart = i + 1;
    units[i].entryPartCount = units.length;
    units[i].entry = entry;
    units[i].entryKey = entryKey(entry);
  }
  return units;
}

function buildUnits(entries, maxChars) {
  const units = [];
  for (const entry of entries) {
    const rows = Array.isArray(entry.rows) ? entry.rows : [];
    if (!rows.length) continue;
    units.push(...buildUnitsForEntry(entry, maxChars));
  }
  return units;
}

function packUnits(units, { maxEntries, maxChars }) {
  const parts = [];
  let cur = { units: [], entrySet: new Set(), size: 0 };
  const flush = () => {
    if (cur.units.length) {
      parts.push({ units: cur.units, size: cur.size });
    }
    cur = { units: [], entrySet: new Set(), size: 0 };
  };
  for (const unit of units) {
    const wouldEntries = cur.entrySet.has(unit.entryKey) ? cur.entrySet.size : cur.entrySet.size + 1;
    if (cur.units.length && (wouldEntries > maxEntries || cur.size + unit.size > maxChars)) flush();
    cur.units.push(unit);
    cur.entrySet.add(unit.entryKey);
    cur.size += unit.size;
    if (unit.size > maxChars) flush();
  }
  flush();
  return parts;
}

function partEntries(part) {
  const seen = new Map();
  for (const unit of part.units) {
    if (!seen.has(unit.entryKey)) seen.set(unit.entryKey, unit.entry);
  }
  return [...seen.values()];
}

function sourceStyle(color) {
  if (!color) return ' style="margin:6px 0;"';
  return ` style="background-color:${color.bg}; box-shadow:0 0 0 2px ${color.bg}, 0 1px 3px rgba(0,0,0,0.08); border-radius:6px; padding:6px 8px; margin:6px 0;"`;
}

function qaStyle(color) {
  if (!color) return ' style="background:#ffffff; box-shadow:0 1px 4px rgba(0,0,0,0.10); border-radius:6px; padding:7px 9px; margin:6px 0;"';
  return ` style="background-color:${color.bg}; box-shadow:0 0 0 2px ${color.bg}, 0 1px 4px rgba(0,0,0,0.10); border-radius:6px; padding:7px 9px; margin:6px 0;"`;
}

function splitTextParagraphs(text) {
  return splitParagraphs(text);
}

function normalizeTextForMatch(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function findParagraphIndex(paragraphs, answer) {
  const a = normalizeTextForMatch(answer);
  if (!a) return paragraphs.length ? 0 : -1;
  for (let i = 0; i < paragraphs.length; i++) {
    const p = normalizeTextForMatch(paragraphs[i]);
    if (p === a || p.includes(a) || a.includes(p)) return i;
  }
  // Fallback: highest word overlap (source/answer should already be cleaned identically).
  const aw = new Set(a.toLowerCase().match(/[a-z0-9à-ÿ]+|[\u3400-\u9fff]/g) || []);
  let best = -1;
  let bestScore = -1;
  for (let i = 0; i < paragraphs.length; i++) {
    const pw = new Set(normalizeTextForMatch(paragraphs[i]).toLowerCase().match(/[a-z0-9à-ÿ]+|[\u3400-\u9fff]/g) || []);
    let n = 0;
    for (const w of aw) if (pw.has(w)) n++;
    if (n > bestScore) {
      bestScore = n;
      best = i;
    }
  }
  return best;
}

function renderBlockHeading(block) {
  if (!block) return "";
  if (block.kind === "definition") {
    return `<div style="font-weight:700; margin:3px 0;">${escapeHtml(block.heading || "Definition")}</div>`;
  }
  if (block.kind === "lead") {
    return `<div style="font-size:12px; color:#666; font-weight:600; margin:2px 0;">Lead</div>`;
  }
  if (!block.heading) return "";
  const depth = block.path && block.path.length ? block.path.length : 1;
  const tag = depth <= 1 ? "h4" : depth === 2 ? "h5" : "h6";
  return `<${tag} style="margin:12px 0 4px; font-size:${depth <= 1 ? "15px" : depth === 2 ? "14px" : "13px"};">${escapeHtml(block.heading)}</${tag}>`;
}

function renderSourceParagraph(text, color) {
  return `<div${sourceStyle(color || null)}>${mdToHtml(text)}</div>`;
}

function renderQaCard(row, color, index) {
  const label = row.label || (row.source && row.source.source_field) || "qa";
  const src = (row && row.source) || {};
  const tags = [label, src.knowledge_type || "", src.time_sensitivity || ""].filter(Boolean).join(" · ");
  return (
    `<div${qaStyle(color)}>` +
    `<div style="font-size:11px; color:#666; margin-bottom:2px;">#${index} · ${escapeHtml(tags)}</div>` +
    `<div style="font-weight:700; margin-bottom:4px;">Q: ${renderInline(row.question || "")}</div>` +
    `<div><strong>A:</strong> ${mdToHtml(row.answer || "")}</div>` +
    `</div>`
  );
}

/**
 * 给 td 内容加一层限宽横向滚动容器：长公式（MathML）/长不可断文本只在单元格内部滚动，
 * 不会视觉溢出到相邻列。空内容保持空单元格，便于对齐断言与排版。
 */
const CELL_CONTENT_WRAPPER_STYLE = "overflow-x:auto; max-width:100%;";
function wrapCellContent(html) {
  return html ? `<div style="${CELL_CONTENT_WRAPPER_STYLE}">${html}</div>` : "";
}

/**
 * 渲染一个单元的对齐行：每个源段落占一行，左栏是该段落，右栏是从该段落生成的 QA。
 * 同一段落的多条 QA 在右栏纵向排列；无 QA 的源段落保留左栏（右栏留白）。
 * colorIndex 在整个分部内累加。
 */
function renderUnit(unit, colorState) {
  const rowColors = new Map();
  const rowNumbers = new Map();
  (unit.rows || []).forEach((row, i) => rowNumbers.set(row, i + 1));
  const alignedRows = [];
  for (const b of unit.blocks) {
    const br = unit.rowsByBlock.get(b.id) || [];
    const rawParagraphs =
      Array.isArray(b.paragraphs) && b.paragraphs.length ? b.paragraphs : splitTextParagraphs(b.text);
    const paragraphs = rawParagraphs.length ? rawParagraphs : [""];
    const groups = new Map();
    for (const row of br) {
      const explicit = row && row.source ? row.source.paragraph_index : null;
      const hasExplicit = explicit !== null && explicit !== undefined && explicit !== "" && Number.isFinite(Number(explicit));
      let idx = hasExplicit
        ? Math.max(0, Math.min(paragraphs.length - 1, Number(explicit)))
        : findParagraphIndex(paragraphs, row.answer);
      const key = idx >= 0 ? idx : 0;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const colors = new Array(paragraphs.length).fill(null);
    for (const idx of [...groups.keys()].sort((a, b) => a - b)) {
      const color = colorOf(colorState.index++);
      if (colors[idx] == null) colors[idx] = color;
      for (const row of groups.get(idx)) rowColors.set(row, color);
    }
    if (b.kind === "unmapped") {
      const color = colors[0] || null;
      const groupRows = groups.get(0) || br;
      alignedRows.push({
        left: `<div${sourceStyle(color)}><em>${escapeHtml(b.heading || "(source block not located)")}</em></div>`,
        right: groupRows.map((row) => renderQaCard(row, rowColors.get(row), rowNumbers.get(row))).join(""),
      });
      continue;
    }
    const heading = renderBlockHeading(b);
    if (heading) alignedRows.push({ left: heading, right: "" });
    if (!rawParagraphs.length) {
      const groupRows = groups.get(0) || [];
      if (groupRows.length) {
        alignedRows.push({
          left: "",
          right: groupRows.map((row) => renderQaCard(row, rowColors.get(row), rowNumbers.get(row))).join(""),
        });
      }
      continue;
    }
    for (let i = 0; i < rawParagraphs.length; i++) {
      const groupRows = groups.get(i) || [];
      alignedRows.push({
        left: renderSourceParagraph(rawParagraphs[i], colors[i] || null),
        right: groupRows.map((row) => renderQaCard(row, rowColors.get(row), rowNumbers.get(row))).join(""),
      });
    }
  }
  return alignedRows;
}

function sourceBlocksSummary(part) {
  const titles = [];
  const seen = new Set();
  for (const u of part.units) {
    if (!seen.has(u.entryKey)) {
      seen.add(u.entryKey);
      titles.push(u.entry.title || u.entryKey);
    }
  }
  return titles;
}

function renderRejectedPanel(entry) {
  const rejected = Array.isArray(entry && entry.rejected) ? entry.rejected : [];
  if (!rejected.length) return "";
  const items = rejected
    .map((r) => {
      const where = [r.section || "", r.block_id || "", r.paragraph_index != null ? "paragraph " + r.paragraph_index : ""].filter(Boolean).join(" · ");
      return `<li><strong>${escapeHtml(r.reason || "rejected")}</strong>${where ? ` <span style="color:#666;">（${escapeHtml(where)}）</span>` : ""}<div style="color:#555; margin-top:2px;">${renderInline(String(r.text || "").slice(0, 240))}</div></li>`;
    })
    .join("");
  return (
    `<details style="margin:0 0 18px; font-size:13px;">` +
    `<summary style="cursor:pointer; color:#7a4a1f;">Rejected / skipped paragraphs & reasons (${rejected.length})</summary>` +
    `<ul style="margin:6px 0 0 18px; padding-left:6px;">${items}</ul>` +
    `</details>\n`
  );
}

function renderReviewNeededPanel(entry) {
  const list = Array.isArray(entry && entry.review_needed) ? entry.review_needed : [];
  if (!list.length) return "";
  const items = list
    .map((r) => `<li><strong>${escapeHtml(r.reason || "review_needed")}</strong><div style="color:#555; margin-top:2px;">${renderInline(String(r.text || "").slice(0, 240))}</div></li>`)
    .join("");
  return (
    `<details style="margin:0 0 18px; font-size:13px;">` +
    `<summary style="cursor:pointer; color:#1d4f91;">Needs manual review / rule conflicts (${list.length})</summary>` +
    `<ul style="margin:6px 0 0 18px; padding-left:6px;">${items}</ul>` +
    `</details>\n`
  );
}

function renderEntryUnit(unit, colorState, ctx) {
  const alignedRows = renderUnit(unit, colorState);
  const title = unit.entry.title || unit.entryKey;
  const partLabel = unit.entryPartCount > 1 ? ` (source part ${unit.entryPart}/${unit.entryPartCount})` : "";
  const anchor = `entry-${ctx.unitIndex}`;
  const firstRowSource = unit.rows && unit.rows[0] && unit.rows[0].source ? unit.rows[0].source : {};
  const generatorLabel =
    firstRowSource.generator === "llm"
      ? `LLM ${firstRowSource.model_id || (unit.entry.llm && unit.entry.llm.model_id) || ""}`.trim()
      : firstRowSource.generator === "rules-fallback"
        ? "rules fallback"
        : "deterministic rules";
  const domain = unit.entry.domain;
  const domainLabel = domain ? `domain ${domain.score}/3 ${domain.level}` : "";
  const aliasesLabel = Array.isArray(unit.entry.aliases) && unit.entry.aliases.length ? `aliases ${unit.entry.aliases.join("; ")}` : "";
  const meta = [
    unit.entry.language ? `language ${unit.entry.language}` : "",
    unit.entry.relFile ? `source file ${unit.entry.relFile}` : "",
    unit.entry.source && unit.entry.source.url ? `page ${unit.entry.source.url}` : "",
    unit.entry.source && unit.entry.source.revid ? `revid ${unit.entry.source.revid}` : "",
    domainLabel,
    aliasesLabel,
    generatorLabel,
    `${unit.rows.length} QA`,
  ]
    .filter(Boolean)
    .map((x) => escapeHtml(x))
    .join(" · ");
  const rejectedPanel = unit.entryPart === 1 ? renderRejectedPanel(unit.entry) : "";
  const reviewPanel = unit.entryPart === 1 ? renderReviewNeededPanel(unit.entry) : "";
  const leftCellStyle = "width:50%; vertical-align:top; border-right:1px solid #c8c8c8; padding:8px 14px 0 0; overflow-wrap:anywhere;";
  const rightCellStyle = "width:50%; vertical-align:top; padding:8px 0 0 14px; overflow-wrap:anywhere;";
  const rowsHtml = alignedRows.length
    ? alignedRows
        .map(
          (row) =>
            `<tr>` +
            `<td style="${leftCellStyle}">${wrapCellContent(row.left || "")}</td>` +
            `<td style="${rightCellStyle}">${wrapCellContent(row.right || "")}</td>` +
            `</tr>`
        )
        .join("\n")
    : `<tr><td style="${leftCellStyle}"><div style="color:#999;">(no source text)</div></td><td style="${rightCellStyle}"><div style="color:#999;">(no QA)</div></td></tr>`;
  return (
    `<a id="${anchor}"></a>\n` +
    `### ${escapeHtml(title)}${escapeHtml(partLabel)}\n\n` +
    `<div style="font-size:12px; color:#666; margin:2px 0 8px; word-break:break-all;">${meta}</div>\n\n` +
    `<table style="width:100%; border-collapse:collapse; table-layout:fixed; margin:6px 0 18px;">\n` +
    `<colgroup><col style="width:50%;"><col style="width:50%;"></colgroup>\n` +
    `<thead><tr>` +
    `<th style="width:50%; text-align:left; font-size:12px; color:#555; padding:4px 14px 6px 0; border-bottom:1px solid #c8c8c8;">Source article (cleaned useful content)</th>` +
    `<th style="width:50%; text-align:left; font-size:12px; color:#555; padding:4px 0 6px 14px; border-bottom:1px solid #c8c8c8;">Generated QA</th>` +
    `</tr></thead>\n<tbody>\n${rowsHtml}\n</tbody>\n</table>\n` +
    reviewPanel +
    rejectedPanel
  );
}

function renderPart(part, partIndex, parts, ctx) {
  const entries = partEntries(part);
  const qaCount = part.units.reduce((n, u) => n + u.rows.length, 0);
  const titles = entries.map((e) => `"${e.title}"`).join(", ");
  const nav = ctx.singleFile ? [] : [`[Overview index](overview.md)`];
  if (!ctx.singleFile) {
    if (partIndex > 1) nav.push(`[Previous part](overview${partIndex - 1}.md)`);
    if (partIndex < parts.length) nav.push(`[Next part](overview${partIndex + 1}.md)`);
  }
  const outputLabel = ctx.singleFile ? ctx.outputDir || "qa/" : "qa/";
  const colorState = { index: ctx.colorStart || 0 };
  let body = "";
  for (const unit of part.units) {
    body += renderEntryUnit(unit, colorState, { unitIndex: ctx.unitIndex++ });
    body += "\n";
  }
  const markdown = [
    `# ${ctx.collection} · wiki-qa QA Review Overview${ctx.singleFile ? "" : ` (Part ${partIndex}/${parts.length})`}`,
    "",
    `> Generated: ${ctx.generatedAt}  ·  Output: \`${outputLabel}\`  ·  ${ctx.entries.length} entries with QA / ${ctx.qaTotal} QA`,
    `> This part covers ${entries.length} entries (${titles}), ${part.units.length} source/QA units and ${qaCount} QA.`,
    ctx.singleFile
      ? `> Single-file aggregate mode: all entries are merged in this file without splitting (full side-by-side preserved).`
      : `> Capacity: up to ${ctx.maxEntries} entries per part and ~≤${ctx.maxChars} chars of source + QA; larger sets are split into additional parts to keep preview responsive.`,
    ...(nav.length ? [`> Navigation: ${nav.join(" · ")}`] : []),
    "",
    `> 🎨 **Highlight guide**: a highlighted paragraph in the left column is the source paragraph for a QA; the QA card with the same color in the right column was generated from that paragraph (chunks from the same paragraph share a color). Colors cycle through 8 shades (yellow · green · blue · purple · orange · teal · brown · slate) with a highlight shadow. Each source paragraph sits in its own table row, and its generated QA cards start at the same top position in the right cell; paragraphs without QA keep an empty right cell.`,
    `> 📖 **Left-column scope**: definition box + lead + body sections; noise such as References / See also / Related articles / author boxes / captions / formula tables is excluded. Unhighlighted paragraphs are kept source text that produced no QA, so omissions stay visible for manual review.`,
    "",
    `## Entries and QA in this part`,
    "",
    "| Entry | Language | Source file | QA |",
    "|---|---|---|---:|",
    ...part.units.map((u) => {
      const label = u.entryPartCount > 1 ? `${u.entry.title}（${u.entryPart}/${u.entryPartCount}）` : u.entry.title;
      return `| ${String(label).replace(/\|/g, "\\|")} | ${u.entry.language || ""} | ${String(u.entry.relFile || "").replace(/\|/g, "\\|")} | ${u.rows.length} |`;
    }),
    "",
    `## Side-by-side comparison`,
    "",
    body,
  ].join("\n");
  return { file: `overview${partIndex}.md`, markdown, entries, qaCount, size: part.size, unitCount: part.units.length };
}

function buildOverviewParts({
  entries = [],
  collection = "Coastal Wiki",
  outputDir = "",
  generatedAt = nowIso(),
  maxEntries = MAX_ENTRIES_PER_OVERVIEW,
  maxChars = MAX_CHARS_PER_OVERVIEW,
  maxEntriesPerOverview,
  maxCharsPerOverview,
} = {}) {
  const maxE = Math.max(1, Number(maxEntriesPerOverview || maxEntries) || MAX_ENTRIES_PER_OVERVIEW);
  const maxC = Math.max(1000, Number(maxCharsPerOverview || maxChars) || MAX_CHARS_PER_OVERVIEW);
  const withQa = (entries || []).filter((e) => Array.isArray(e.rows) && e.rows.length);
  const units = buildUnits(withQa, maxC);
  const packed = packUnits(units, { maxEntries: maxE, maxChars: maxC });
  const qaTotal = withQa.reduce((n, e) => n + e.rows.length, 0);
  const ctx = {
    collection,
    outputDir,
    generatedAt,
    entries: withQa,
    qaTotal,
    maxEntries: maxE,
    maxChars: maxC,
    unitIndex: 0,
    colorStart: 0,
  };
  const parts = packed.map((p, idx) => {
    const part = renderPart(p, idx + 1, packed, ctx);
    ctx.colorStart = (ctx.colorStart + p.units.reduce((n, u) => n + u.rows.length, 0)) % PALETTE.length;
    return part;
  });
  const index = renderIndex({ entries, withQa, parts, qaTotal, collection, generatedAt, maxEntries: maxE, maxChars: maxC, outputDir });
  return { index, parts, qaTotal, withQa, maxEntries: maxE, maxChars: maxC, units: units.length };
}

function buildSingleOverview({ entries = [], collection = "Wiki Collections", outputDir = "", generatedAt = nowIso() } = {}) {
  const withQa = (entries || []).filter((e) => Array.isArray(e.rows) && e.rows.length);
  const units = buildUnits(withQa, Number.MAX_SAFE_INTEGER);
  const size = units.reduce((n, u) => n + u.size, 0);
  const part = { units, size };
  const qaTotal = withQa.reduce((n, e) => n + e.rows.length, 0);
  const ctx = {
    collection,
    outputDir,
    generatedAt,
    entries: withQa,
    qaTotal,
    maxEntries: withQa.length,
    maxChars: size,
    unitIndex: 0,
    colorStart: 0,
    singleFile: true,
  };
  const rendered = renderPart(part, 1, [part], ctx);
  return { index: { file: "overview.md", markdown: rendered.markdown, entries: rendered.entries, qaCount: rendered.qaCount, size, unitCount: rendered.unitCount }, qaTotal, withQa };
}

function renderIndex({ entries, withQa, parts, qaTotal, collection, generatedAt, maxEntries, maxChars, outputDir }) {
  const skipped = (entries || []).filter((e) => !e.rows || !e.rows.length);
  const lines = [
    `# ${collection} · wiki-qa QA Review Overview`,
    "",
    `> Generated: ${generatedAt}  ·  Output: \`${outputDir || "qa/"}\`  ·  ${entries.length} processed entries / ${qaTotal} QA`,
    `> Capacity: up to ${maxEntries} wiki entries per part and ~≤${maxChars} chars of source + QA (larger sets are split to keep preview responsive).`,
    `> Left column: cleaned source article (definition box + lead + body sections; References / See also / author boxes / captions / formula tables excluded). Right column: generated QA.`,
    `> Each QA source paragraph and its QA card share the same cyclic highlight color/shadow; matching colors on both sides correspond. Each source paragraph occupies its own row, with its QA cards starting at the same top position in the right cell. Unhighlighted left text is kept source text with no QA.`,
    "",
    `## Part files (${parts.length})`,
    "",
    "| Part | Entries covered | QA | File |",
    "|---|---|---:|---|",
    ...parts.map((p) => {
      const titles = p.entries.map((e) => `"${e.title}"`).join(", ");
      return `| [Part ${p.file.match(/\d+/)[0]}](${p.file}) | ${titles.replace(/\|/g, "\\|")} | ${p.qaCount} | \`${p.file}\` |`;
    }),
    "",
    ...(parts.length ? [] : ["> No overview part containing QA was generated in this run.", ""]),
    ...(skipped.length
      ? [
          `## 0 QA / skipped entries (${skipped.length})`,
          "",
          ...skipped.map((e) => {
            const rs = (e.skipReasons || e.skip_reasons || []).join(", ") || "no_extractable_content";
            return `- ${e.title || e.relFile || e.file} — ${rs}`;
          }),
          "",
        ]
      : []),
    "---",
    "",
    `Note: this file is only an index; the side-by-side comparison is in ${parts.length <= 3 ? parts.map((p) => p.file).join(", ") : `${parts[0].file}, ${parts[1].file}… (${parts.length} parts in total)`}. Each entry/source paragraph uses the same highlight color and shadow on both sides.`,
  ];
  return lines.join("\n") + "\n";
}

/**
 * 写出 overview.md 索引与 overviewN.md 分部；清理旧版 overview*.md。
 * @param {object} p {entries, outputDir, collection, generatedAt,...}
 */
function writeOverviews({ entries = [], outputDir, collection = "Coastal Wiki", generatedAt = nowIso(), maxEntries, maxChars, singleFile = false } = {}) {
  if (!outputDir) throw new Error("writeOverviews requires outputDir");
  fs.mkdirSync(outputDir, { recursive: true });
  // 清理本次运行之前的 overview 文件（不要碰 test-record.md 等其他文件）。
  for (const f of fs.readdirSync(outputDir)) {
    if (/^overview\d*\.md$/i.test(f)) {
      try {
        fs.rmSync(path.join(outputDir, f));
      } catch {
        /* ignore */
      }
    }
  }
  if (singleFile) {
    const built = buildSingleOverview({ entries, collection, outputDir, generatedAt });
    const indexPath = path.join(outputDir, "overview.md");
    fs.writeFileSync(indexPath, built.index.markdown, "utf8");
    return {
      indexPath,
      partPaths: [indexPath],
      partCount: 1,
      qaTotal: built.qaTotal,
      maxEntries: built.withQa.length,
      maxChars: built.index.size,
      entries: built.withQa.length,
    };
  }
  const built = buildOverviewParts({ entries, collection, outputDir, generatedAt, maxEntries, maxChars });
  const indexPath = path.join(outputDir, "overview.md");
  fs.writeFileSync(indexPath, built.index, "utf8");
  const partPaths = [];
  for (const part of built.parts) {
    const p = path.join(outputDir, part.file);
    fs.writeFileSync(p, part.markdown, "utf8");
    partPaths.push(p);
  }
  return {
    indexPath,
    partPaths,
    partCount: built.parts.length,
    qaTotal: built.qaTotal,
    maxEntries: built.maxEntries,
    maxChars: built.maxChars,
    entries: built.withQa.length,
  };
}

module.exports = {
  MAX_ENTRIES_PER_OVERVIEW,
  MAX_CHARS_PER_OVERVIEW,
  PALETTE,
  escapeHtml,
  mdToHtml,
  colorOf,
  mapRowsToBlocks,
  buildUnitsForEntry,
  buildUnits,
  packUnits,
  buildOverviewParts,
  buildSingleOverview,
  writeOverviews,
};

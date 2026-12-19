"use strict";

/**
 * 提示词记录产物（<stem>-qa-prompts.md）：记录当次流水线运行实际使用的全部提示词。
 *
 * 内容按当次设置的启用阶段组装：
 *   - 四阶段（answer_extract / answer_enhance / answer / answer_correct，来自 prompts.md，每次运行重新读取）
 *   - A 检查（answerCheck.enabled 时，内置于 server/prompts.js）
 *   - 对比评审（compare.enabled 时，内置于 server/prompts.js）
 *   - 格式自查 QA Format Auditor（selfCorrect.enabled 时，来自 server/selfcheck-prompt.md）
 *
 * 每条记录：提示词 ID、来源文件、md5（可追溯版本）、占位符契约、全文。
 * 该文件是运行时快照——提示词文件随后被编辑不会改变已写出的记录。
 */

const fs = require("fs");
const path = require("path");

const { getExtractTemplate, getEnhanceTemplate, getAnswerTemplate, getCorrectTemplate, ACHECK_PROMPT, COMPARE_PROMPT } = require("./prompts");

const PROMPTS_RECORD_SUFFIX = "-qa-prompts.md";

function promptsRecordPathFor(outDir, stem) {
  return path.join(outDir, stem + PROMPTS_RECORD_SUFFIX);
}

function md5Of(text) {
  const crypto = require("crypto");
  return crypto.createHash("md5").update(String(text)).digest("hex");
}

/** 用比正文最长反引号串更长的围栏包裹，避免提示词内的代码围栏截断 */
function fenced(text) {
  const s = String(text == null ? "" : text);
  const longest = (s.match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, longest + 1));
  return [fence + "text", s.replace(/\s+$/, ""), fence].join("\n");
}

/**
 * 组装并写入提示词记录。
 * @param {Object} p
 * @param {string} p.stem
 * @param {string} p.outDir
 * @param {Object} p.settings   流水线设置（决定哪些评审/自查提示词计入）
 * @param {Object} [p.meta]     运行元数据（取 createdAt）
 * @param {Object} [p.selfCheckPrompt] 格式自查提示词全文（由调用方读入；缺省时自行读取失败则跳过该节）
 * @returns {{ path: string, sections: Array }}
 */
function writePromptsRecord({ stem, outDir, settings, meta = null, selfCheckPrompt = null }) {
  const sections = [];
  const add = (id, name, source, placeholders, content) => {
    sections.push({
      id,
      name,
      source,
      md5: md5Of(content),
      placeholders: placeholders.join(" "),
      content,
    });
  };

  add("answer_extract|en", "Stage 1 — 问题导向源信息抽取 / Source Information Extraction", "prompts.md", ["{{text}}", "{{question}}"], getExtractTemplate("en"));
  add("answer_enhance|en", "Stage 2 — 科学知识增强与校验 / Knowledge Enhancement & Validation", "prompts.md", ["{{text}}", "{{question}}", "{{source_extraction}}"], getEnhanceTemplate("en"));
  add("answer|en", "Stage 3 — 答案生成 / Answer Generation", "prompts.md", ["{{question}}", "{{source_extraction}}", "{{enhanced_knowledge}}"], getAnswerTemplate("en"));
  add("answer_correct|en", "Stage 4 — 仅答案硬纠偏 / Answer Hard Correction", "prompts.md", ["{{answer_draft}}"], getCorrectTemplate("en"));

  const pc = (settings && settings.pipeline) || {};
  if (pc.answerCheck && pc.answerCheck.enabled) {
    add("acheck|internal", "A 检查 / Answer Check（judge）", "server/prompts.js（内置常量）", ["{{question}}", "{{text}}", "{{answer}}"], ACHECK_PROMPT);
  }
  if (pc.compare && pc.compare.enabled) {
    add("compare_judge|internal", "对比评审 / Compare Judge（judge）", "server/prompts.js（内置常量）", ["{{question}}", "{{text}}", "{{answerA}}", "{{answerB}}", "{{modelA}}", "{{modelB}}"], COMPARE_PROMPT);
  }
  if (pc.selfCorrect && pc.selfCorrect.enabled) {
    let sc = selfCheckPrompt;
    if (!sc) {
      try {
        const { getSelfCheckPrompt } = require("./selfcorrect");
        sc = getSelfCheckPrompt();
      } catch {
        sc = null;
      }
    }
    if (sc) add("selfcheck|internal", "格式自查 / QA Format Auditor（judge）", "server/selfcheck-prompt.md", ["{{qas}}"], sc);
  }

  const lines = [];
  lines.push(`# 提示词记录 / Prompt Record — ${stem}`, "");
  lines.push(`- 生成时间 / generated: ${nowIsoSafe()}`);
  lines.push(`- 运行时间 / run created: ${(meta && meta.createdAt) || "—"}`);
  lines.push(`- 来源 / source: prompts.md（四阶段，每次运行重新读取）+ server 内置评审提示词 + server/selfcheck-prompt.md`);
  lines.push(`- 说明 / note: 本文件是当次运行的提示词快照；提示词文件随后被编辑不会改变本记录。md5 可用于追溯版本。`);
  lines.push(`- 共 ${sections.length} 条 / ${sections.length} prompts。`, "");
  for (const sec of sections) {
    lines.push(`## ${sec.id} · ${sec.name}`, "");
    lines.push(`- 来源 / source: ${sec.source}`);
    lines.push(`- md5: \`${sec.md5}\``);
    lines.push(`- 占位符 / placeholders: ${sec.placeholders}`, "");
    lines.push(fenced(sec.content), "");
  }

  fs.mkdirSync(outDir, { recursive: true });
  const target = promptsRecordPathFor(outDir, stem);
  fs.writeFileSync(target, lines.join("\n"), "utf8");
  return { path: target, sections };
}

function nowIsoSafe() {
  try {
    return require("./util").nowIso();
  } catch {
    return new Date().toISOString();
  }
}

module.exports = { PROMPTS_RECORD_SUFFIX, promptsRecordPathFor, writePromptsRecord };

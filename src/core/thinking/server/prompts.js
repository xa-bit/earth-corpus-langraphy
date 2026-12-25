"use strict";

/**
 * QA-R 提示词加载器：唯一来源是项目根目录 prompts.md（thinking_prepare / thinking_generate /
 * thinking_validate 三节，纯英文）。每次调用重新读盘并校验占位符——改完 md 即生效，无需重启。
 * 旧的单节 reasoning 提示词与 gen/correction/review 三段已在三阶段重构中被替换；
 * 历史版本保留在 /tmp/qa-r-backup-*.tar.gz 备份中。
 */

const fs = require("fs");
const path = require("path");

const PROMPTS_MD_PATH = path.join(__dirname, "..", "prompts.md");
const SECTION_RE = /<!--\s*prompt:\s*([a-zA-Z_-]+)\s*\|\s*language:\s*([a-zA-Z-]+)\s*-->/g;

const THINKING_PREPARE_PLACEHOLDERS = ["{{question}}", "{{reference_answer}}", "{{source_chunk}}", "{{stage_outputs}}", "{{question_type_directive}}"];
const THINKING_GENERATE_PLACEHOLDERS = ["{{question}}", "{{reference_answer}}", "{{reasoning_plan}}", "{{question_type_directive}}"];
const THINKING_VALIDATE_PLACEHOLDERS = ["{{thinking}}"];

/** 占位符校验：缺失即抛错（提示词 md 被误改时给出明确报错，而不是生成跑偏） */
function assertPlaceholders(tpl, placeholders, label) {
  for (const ph of placeholders) {
    if (!String(tpl || "").includes(ph)) {
      throw new Error(`prompts.md 的 ${label} 分节缺少占位符 ${ph}`);
    }
  }
}

/** 解析 prompts.md 的全部分节 → { "thinking_prepare|en": "...", ... } */
function parsePromptsMd(raw) {
  const text = String(raw || "");
  const marks = [...text.matchAll(SECTION_RE)];
  if (!marks.length) {
    throw new Error(`提示词文件中没有分节标记（应为 <!-- prompt: thinking_prepare | language: en --> 形式）: ${PROMPTS_MD_PATH}`);
  }
  const sections = {};
  for (let i = 0; i < marks.length; i++) {
    const [, kind, lang] = marks[i];
    const start = marks[i].index + marks[i][0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const key = `${kind}|${lang}`;
    if (sections[key]) throw new Error(`提示词文件存在重复分节: ${kind}/${lang}`);
    sections[key] = text.slice(start, end).trim();
  }
  return sections;
}

/** 读取指定分节（每次调用重新读盘；缺失/占位符不全即抛错） */
function getPromptSection(kind, placeholders) {
  let raw;
  try {
    raw = fs.readFileSync(PROMPTS_MD_PATH, "utf8");
  } catch (e) {
    throw new Error(`提示词文件不可读: ${PROMPTS_MD_PATH}（${e.message}）`);
  }
  const sections = parsePromptsMd(raw);
  const key = `${kind}|en`;
  const tpl = sections[key];
  if (!tpl) {
    const available = Object.keys(sections).join(", ") || "无";
    throw new Error(`提示词文件缺少分节 ${key}（当前: ${available}）`);
  }
  assertPlaceholders(tpl, placeholders, key);
  return tpl;
}

/** Stage 1 提示词（thinkingPrepare；占位符 {{question}} {{reference_answer}} {{source_chunk}} {{stage_outputs}}） */
function getThinkingPrepareTemplate() {
  return getPromptSection("thinking_prepare", THINKING_PREPARE_PLACEHOLDERS);
}

/** Stage 2 提示词（thinkingGenerate；占位符 {{question}} {{reference_answer}} {{reasoning_plan}}） */
function getThinkingGenerateTemplate() {
  return getPromptSection("thinking_generate", THINKING_GENERATE_PLACEHOLDERS);
}

/** Stage 3 提示词（thinkingValidate；占位符 {{thinking}}） */
function getThinkingValidateTemplate() {
  return getPromptSection("thinking_validate", THINKING_VALIDATE_PLACEHOLDERS);
}

/** 填充后校验：替换后若仍有未解析的 {{...}} 占位符（缺失参数/拼写错误）即抛错，API 调用前拦截 */
function fillTemplateChecked(template, params) {
  let out = String(template || "");
  for (const [k, v] of Object.entries(params || {})) {
    out = out.split("{{" + k + "}}").join(String(v ?? ""));
  }
  const leftover = out.match(/\{\{[^{}]*\}\}/g);
  if (leftover && leftover.length) {
    throw new Error(`提示词模板存在未解析占位符: ${[...new Set(leftover)].join(", ")}`);
  }
  return out;
}

/** 仅做占位符替换，不做残留校验（用于把「自带契约占位符的提示词」嵌入分析模板） */
function fillTemplateRaw(template, params) {
  let out = String(template || "");
  for (const [k, v] of Object.entries(params || {})) {
    out = out.split("{{" + k + "}}").join(String(v ?? ""));
  }
  return out;
}

/** 从 LLM 输出中提取 JSON（容忍围栏/杂讯/思考标签） */
function extractJson(text) {
  const { extractJsonFromLLMOutput } = require("./llm-util");
  const parsed = extractJsonFromLLMOutput(String(text || ""));
  return parsed === undefined ? null : parsed;
}

module.exports = {
  PROMPTS_MD_PATH,
  THINKING_PREPARE_PLACEHOLDERS,
  THINKING_GENERATE_PLACEHOLDERS,
  THINKING_VALIDATE_PLACEHOLDERS,
  assertPlaceholders,
  parsePromptsMd,
  getThinkingPrepareTemplate,
  getThinkingGenerateTemplate,
  getThinkingValidateTemplate,
  extractJson,
  fillTemplate: fillTemplateChecked,
  fillTemplateRaw,
};

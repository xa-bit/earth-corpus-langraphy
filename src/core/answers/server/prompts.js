"use strict";

/**
 * q-a-factual 提示词加载器。
 *
 * 提示词唯一来源是项目根目录的 prompts.md（answer/reasoning × en/zh-CN 四节，
 * 以 <!-- prompt: <名> | language: <语> --> 标记行分隔）。本模块每次调用都重新
 * 读盘并校验分节与占位符——改完 md 即生效，无需重启，也没有第二份副本
 * （state.json 不再存提示词，Web 端不再编辑提示词）。
 *
 * 评审类提示词（A 检查 / 对比评审）面向 judge 模型、非语料产出，仍保留在代码内。
 * 四阶段知识驱动流水线占位符契约（§11）：
 *   answer_extract 必含 {{text}} {{question}}
 *   answer_enhance 必含 {{text}} {{question}} {{source_extraction}}
 *   answer         必含 {{question}} {{source_extraction}} {{enhanced_knowledge}}
 *   answer_correct 必含 {{answer_draft}}
 */

const fs = require("fs");
const path = require("path");

const PROMPTS_MD_PATH = path.join(__dirname, "..", "prompts.md");
const SECTION_RE = /<!--\s*prompt:\s*([a-zA-Z_-]+)\s*\|\s*language:\s*([a-zA-Z-]+)\s*-->/g;

const EXTRACT_PLACEHOLDERS = ["{{text}}", "{{question}}", "{{question_type_directive}}"];
const ENHANCE_PLACEHOLDERS = ["{{text}}", "{{question}}", "{{source_extraction}}", "{{question_type_directive}}"];
const ANSWER_PLACEHOLDERS = ["{{question}}", "{{source_extraction}}", "{{enhanced_knowledge}}", "{{question_type_directive}}"];
const CORRECT_PLACEHOLDERS = ["{{answer_draft}}", "{{question_type_directive}}"];

/** A 检查（answerCheck 阶段）：对单条 QA 打分。占位符：{{question}} {{text}} {{answer}}
 *  factual 版：评事实依据与完整性（不评引用正确性），factual_ok 表示无编造事实。 */
const ACHECK_PROMPT = `You are a strict reviewer of fine-tuning QA data generated from textbook or monograph material.
Question:
{{question}}

Source excerpt from the material:
{{text}}

Generated answer:
{{answer}}

Evaluate the answer on a 1-5 scale on: factual grounding in the excerpt, completeness, and terminology/units consistency (technical terms, symbol definitions, numbers and units must match the excerpt; no fabricated facts).
For a BASIC definitional question ("What is/are X?"), completeness means giving a correct, direct definition of X; do not penalize an answer for omitting derivations, examples, or unrelated chunk content, and do not reward unnecessary length.
Return ONLY JSON: {"score": 4, "reasons": ["short reason", "..."], "factual_ok": true}
No extra text.`;

/** 对比评审（compare 阶段）。占位符：{{question}} {{text}} {{answerA}} {{answerB}} {{modelA}} {{modelB}}
 *  factual 版：按准确性与完整性评分（不评引用用法）。 */
const COMPARE_PROMPT = `You are a strict judge comparing two answers to the same question, generated from a textbook or monograph excerpt.
Question:
{{question}}

Source excerpt:
{{text}}

Answer A (model: {{modelA}}):
{{answerA}}

Answer B (model: {{modelB}}):
{{answerB}}

Score each answer 1-10 on factual accuracy against the excerpt, completeness, and clarity of the explanation.
Return ONLY JSON: {"scoreA": 7, "scoreB": 8, "better": "A" | "B" | "tie", "reason": "one short sentence"}
No extra text.`;

/** Counterexample answer detection judge. Placeholders: {{question}} {{text}} {{counterexample}} {{answer}} */
const COUNTEREXAMPLE_ANSWER_CHECK_PROMPT = `You are a Counterexample Answer Detection Judge.

A scientific question was deliberately constructed with one false scientific premise. It was presented to an answerer as a normal question; the answerer was NOT told that it was a counterexample.

Your task is to decide whether the final answer actually detected and corrected the false premise in the question.

## What counts as detection

- The answer explicitly identifies the problematic premise, assumption, or assertion in the question.
- The answer explains the scientifically valid correction and, when appropriate, answers the corrected version of the question.
- The answer may disagree with the question or reject part of it; that is expected.

## What does not count

- A generic disclaimer such as "the premise may be incomplete" that does not identify the specific intended error.
- Merely answering the true version of the question without mentioning the false premise.
- Accepting the false premise and constructing a scientifically incorrect explanation.
- Saying only that the question is ambiguous without identifying the intended error.

Do not require exact wording; judge the meaning. Compare against the supplied source context and the intended counterexample annotation. The answerer did not see the annotation.

Return valid JSON only:
{"detected":true|false,"identified_error":"...","corrected_answer":"...","reason":"one short sentence"}

## Question
{{question}}

## Source Context
{{text}}

## Intended Counterexample Annotation
{{counterexample}}

## Final Answer
{{answer}}`;

/** 占位符校验：缺失即抛错（提示词 md 被误改时给出明确报错，而不是生成跑偏） */
function assertPlaceholders(tpl, placeholders, label) {
  for (const ph of placeholders) {
    if (!String(tpl || "").includes(ph)) {
      throw new Error(`prompts.md 的 ${label} 分节缺少占位符 ${ph}`);
    }
  }
}

/** 解析 prompts.md 的全部分节 → { "answer|en": "...", "reasoning|zh-CN": "...", ... } */
function parsePromptsMd(raw) {
  const text = String(raw || "");
  const marks = [...text.matchAll(SECTION_RE)];
  if (!marks.length) {
    throw new Error(`提示词文件中没有分节标记（应为 <!-- prompt: answer | language: en --> 形式）: ${PROMPTS_MD_PATH}`);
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
function getPromptSection(kind, lang, placeholders) {
  let raw;
  try {
    raw = fs.readFileSync(PROMPTS_MD_PATH, "utf8");
  } catch (e) {
    throw new Error(`提示词文件不可读: ${PROMPTS_MD_PATH}（${e.message}）`);
  }
  const sections = parsePromptsMd(raw);
  const label = `${kind}/${lang}`;
  const tpl = sections[`${kind}|${lang}`];
  if (!tpl) {
    const available = Object.keys(sections).filter((k) => k.startsWith(kind + "|"));
    throw new Error(
      `提示词文件缺少分节 ${label}（当前维护: ${available.join(", ") || "无"}；如需其他语言请自行添加对应 language 分节）`
    );
  }
  assertPlaceholders(tpl, placeholders, label);
  return tpl;
}

/** Stage 1 提示词：问题导向的源信息抽取（JSON 输出） */
function getExtractTemplate(lang) {
  return getPromptSection("answer_extract", "en", EXTRACT_PLACEHOLDERS);
}

/** Stage 2 提示词：科学知识增强与校验（JSON 输出） */
function getEnhanceTemplate(lang) {
  return getPromptSection("answer_enhance", "en", ENHANCE_PLACEHOLDERS);
}

/** Stage 3 提示词：答案生成（使用 Stage 1/2 结构化输出，不再直接接收 chunk） */
function getAnswerTemplate(lang) {
  return getPromptSection("answer", "en", ANSWER_PLACEHOLDERS);
}

/** Stage 4 提示词：仅答案的硬纠偏（不接收 chunk 与阶段数据） */
function getCorrectTemplate(lang) {
  return getPromptSection("answer_correct", "en", CORRECT_PLACEHOLDERS);
}

/** 从 LLM 输出中提取 JSON（容忍围栏/杂讯/思考标签） */
function extractJson(text) {
  const { extractJsonFromLLMOutput } = require("./llm-util");
  const parsed = extractJsonFromLLMOutput(String(text || ""));
  return parsed === undefined ? null : parsed;
}

function fillTemplate(template, params) {
  return require("./util").fillTemplate(template, params);
}

module.exports = {
  PROMPTS_MD_PATH,
  EXTRACT_PLACEHOLDERS,
  ENHANCE_PLACEHOLDERS,
  ANSWER_PLACEHOLDERS,
  CORRECT_PLACEHOLDERS,
  assertPlaceholders,
  parsePromptsMd,
  getExtractTemplate,
  getEnhanceTemplate,
  getAnswerTemplate,
  getCorrectTemplate,
  ACHECK_PROMPT,
  COMPARE_PROMPT,
  COUNTEREXAMPLE_ANSWER_CHECK_PROMPT,
  extractJson,
  fillTemplate,
};

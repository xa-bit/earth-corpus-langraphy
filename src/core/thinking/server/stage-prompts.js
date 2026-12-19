"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PROMPT_DIR = path.join(__dirname, "..", "prompts");
const VERSION_DIR = path.join(PROMPT_DIR, "versions");
const STAGES = [
  { key: "source_relation_extraction", label: "① 源关系提取 / Source relation extraction", file: "source_relation_extraction.md" },
  { key: "reasoning_generation", label: "② 推理生成 + 关系提取 / Reasoning generation", file: "reasoning_generation.md" },
  { key: "reasoning_relation_diagnosis", label: "③ 关系诊断 / Relation diagnosis", file: "reasoning_relation_diagnosis.md" },
];

function md5(s) { return crypto.createHash("md5").update(String(s)).digest("hex"); }

function loadStagePrompt(key) {
  const meta = STAGES.find((s) => s.key === key);
  if (!meta) throw new Error("未知三阶段提示词: " + key);
  const file = path.join(PROMPT_DIR, meta.file);
  if (!fs.existsSync(file)) throw new Error("三阶段提示词文件不存在: " + file);
  const text = fs.readFileSync(file, "utf8");
  const hash = md5(text);
  fs.mkdirSync(VERSION_DIR, { recursive: true });
  const snap = path.join(VERSION_DIR, `${key}_${hash}.md`);
  if (!fs.existsSync(snap)) fs.writeFileSync(snap, text, "utf8");
  return { ...meta, text, chars: text.length, md5: hash };
}

function listStagePrompts() {
  return STAGES.map((s) => {
    const p = loadStagePrompt(s.key);
    return { key: p.key, label: p.label, chars: p.chars, md5: p.md5, content: p.text };
  });
}

module.exports = { STAGES, loadStagePrompt, listStagePrompts, md5 };

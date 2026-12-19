"use strict";

/**
 * 分类提示词（L1 批量 / L2 单题仲裁 / 维度补全 / 结构探测共用约束）。
 * 标签白名单（带一句描述）、优先二级、兜底"其他"、仅输出 JSON。
 *
 * v4：一级学科唯一 + 二级方向上限；内容类型可关闭；一级仅模式树清单瘦身。
 * 提示词语言双语（lang: "en" | "zh"，默认 en）：英文省 token（中文字符成本约为英文 3~4 倍）。
 * 英文模式下树/内容类型清单只输出标签原文（省略 zh 对照与描述）；reasons 也要求英文。
 * 注意：label 白名单本身不受语言影响——中文树的标签仍是中文原文（照常输出）。
 * 另含：标签库归纳建议稿提示词（easy-dataset getLabelPrompt 同款范式，产出双语标签，保持中文）。
 */

const PROMPT_VERSION = "v6"; // v6：分级分类——一级任务固定 L1-only，二级任务按一级学科（l2Subjects）用补全提示词
/** 模式化提示词版本（续跑复用按此对齐；二级完成度按行内 l2Of[l1] 独立判定，不进版本号） */
function promptVersionFor({ classifyContentType = true } = {}) {
  return PROMPT_VERSION + (classifyContentType ? "" : "-noct");
}

/** 当前树生效的兜底类 label（英文树 Other / 中文树 其他；与 taxonomy.js 校验口径一致） */
function fallbackLabelOf(taxonomy) {
  const nodes = (taxonomy && taxonomy.tree) || [];
  for (const fb of ["Other", "其他"]) {
    if (nodes.some((n) => n.label === fb)) return fb;
  }
  for (const n of nodes) {
    if (/^others?$/i.test(n.label)) return n.label;
  }
  return "Other";
}

/**
 * 学科树渲染：默认英文紧凑（只有标签原文）；zh 模式带中文对照与描述；l1Only 只渲染一级。
 * 格式（zh）：- EnglishLabel（中文名）：描述 / （compact/en）：- Label
 */
function renderTaxonomy(taxonomy, { l1Only = false, compact = true } = {}) {
  const lines = [];
  const gloss = (n) => (n.en ? ` (${n.en})` : "");
  for (const n of taxonomy.tree) {
    if (compact) lines.push(`- ${n.label}${gloss(n)}`);
    else {
      const zh = n.zh ? `（${n.zh}）` : "";
      lines.push(`- ${n.label}${zh}：${n.desc || ""}`);
    }
    if (l1Only) continue;
    for (const c of n.children || []) {
      if (compact) lines.push(`  - ${c.label}${gloss(c)}`);
      else {
        const czh = c.zh ? `（${c.zh}）` : "";
        lines.push(`  - ${c.label}${czh}：${c.desc || ""}`);
      }
    }
  }
  return lines.join("\n");
}

function renderContentTypes(contentTypes, { compact = true } = {}) {
  if (compact) return contentTypes.types.map((t) => t.label).join(", ");
  return contentTypes.types.map((t) => `${t.label}：${t.desc || ""}`).join("\n");
}

function renderItems(items) {
  return JSON.stringify(
    items.map((it) => ({
      id: it.id,
      q: String(it.question).slice(0, 400),
      a: String(it.answer ?? "").slice(0, 400),
      chunk: it.chunkName || "",
      prior: it.priors && (it.priors.subject || it.priors.contentType)
        ? {
            subject: it.priors.subject ? `${it.priors.subject.l1}/${it.priors.subject.l2 || ""}` : "",
            contentType: it.priors.contentType ? it.priors.contentType.type : "",
          }
        : null,
    })),
    null,
    0
  );
}

// ---------- 系统提示（双语） ----------

const SYSTEM_PROMPTS = {
  en: "You are a corpus labeling expert. Assign subject labels to each item (and content type when requested). One top-level category per item; sub-directions follow strict counting discipline. Use only the label lists provided. Output JSON only.",
  zh: "你是语料库标注专家，任务是为每道题选择学科与内容类型标签。学科允许交叉多标签，但必须遵守数量纪律。严格按用户给定的标签清单作答，只输出 JSON。",
};
function buildSystemPrompt(lang = "en") {
  return SYSTEM_PROMPTS[lang === "zh" ? "zh" : "en"];
}

// ---------- 学科规则（双语） ----------

const SUBJECT_RULES_EN = (maxL2, fb) => `1. Subjects (1..${maxL2} elements; exactly ONE top-level category l1 per item; up to ${maxL2} sub-directions l2, primary first):
   - Assign exactly ONE top-level subject category per item; all elements share that l1;
   - Prefer the most specific applicable sub-direction; output a single element with l2 "" only when no sub-direction fits;
   - If the information is insufficient for a reliable call, output your best candidate with confidence <= 0.5 instead of guessing confidently — low-confidence items are routed to human review;
   - If nothing fits, use the fallback category "${fb}" with l2 "";
   - [Labels] Output labels VERBATIM from the list; never invent, translate, or alter them beyond case;
   - The prior field holds previous annotations and may be wrong: judge every item independently from its question and answer; never treat a prior as evidence;
2. Classification principles:
   - Classify by the primary scientific mechanism and the core knowledge required to answer the question — never by surface keywords, named phenomena, or environmental forcing alone;
   - Distinguish the research object, the environmental forcing, and the scientific mechanism; for interdisciplinary items, pick the discipline that carries the central scientific knowledge;
   - Examples (illustrating principles, not extra labels): typhoon-induced beach erosion -> Coastal & Estuarine Oceanography, not Atmospheric Sciences; denitrification in oxygen-minimum zones -> Marine Biogeochemistry & Carbon Cycle; wave-driven sediment transport -> Coastal & Estuarine Oceanography;
   - Priority order when aspects compete: primary scientific mechanism > main research objective > core knowledge domain > environmental context / external forcing;
3. Sub-direction discipline:
   - One primary sub-direction whenever the taxonomy supports it; add another only when it is genuinely indispensable (${maxL2} is a hard cap and should be rare);
   - Do not add sub-directions merely because several concepts are mentioned; do not invent sub-directions; if none fits, use the fallback;
4. confidence: your overall confidence for this item, a decimal in 0~1 (one decimal place); reasons: one short sentence in English (<= 20 words);
5. Never invent labels outside the lists; output a JSON array only, no other text.`;

const SUBJECT_RULES_ZH = (maxL2, fb) => `1. 学科（subjects：一级学科恰好 1 个，其下二级方向最多 ${maxL2} 个，按主次排序）：
   - subjects 中所有元素的 l1 必须完全相同（一级学科唯一），选内容最核心归属的一级学科；
   - 每个元素是一个二级方向（l2），第一个是主方向；优先给到二级标签，仅当该一级下没有任何合适二级时，才只输出一个 l2 为空字符串的元素（仅一级）；
   - 仅当题目内容确实横跨同一级下的另一个方向（该方向知识对回答此题不可或缺）时，才追加第二个二级方向；${maxL2} 个是上限且应当少见；
   - 数量纪律：绝大多数题给 1 个元素；确有交叉才给 2 个。禁止为凑数、求全面而多贴标签——全集语料的标签数量分布应当紧凑；
   - 都匹配不到时，一级学科选兜底类「${fb}」且只输出一个 l2 为空字符串的元素；
   - 【标签语言】输出必须是清单中「英文标签原文」，禁止翻译成中文、禁止改写大小写以外的任何字符；清单中的中文括号内容仅供你理解，绝不出现在输出里；
   - 结合题面、答案要点与来源章节名（chunk）综合判断，已给出的先验（prior）仅供参考，可以推翻；`;

const SUBJECT_RULES_L1_ONLY_EN = (fb) => `1. Subjects (exactly 1 element; top-level category ONLY, no sub-directions):
   - Assign exactly ONE top-level subject category per item; l2 fixed to "";
   - Classify by the primary scientific mechanism and the core knowledge required — never by surface keywords, named phenomena, or environmental forcing alone; for interdisciplinary items, pick the discipline carrying the central scientific knowledge;
   - If the information is insufficient for a reliable call, output your best candidate with confidence <= 0.5 — low-confidence items are routed to human review;
   - If nothing fits, use the fallback category "${fb}";
   - [Labels] Output labels VERBATIM from the list; never invent, translate, or alter them beyond case;
   - The prior field holds previous annotations and may be wrong: judge every item independently; never treat a prior as evidence;
2. confidence: a decimal in 0~1 (one decimal place); reasons: one short sentence in English (<= 20 words);
3. Never invent labels outside the list; output a JSON array only, no other text.`;

const SUBJECT_RULES_L1_ONLY_ZH = (fb) => `1. 学科（subjects：恰好 1 个元素，只判断一级学科，不涉及二级方向）：
   - 只输出一个元素，l1 为内容最核心归属的一级学科，l2 固定为空字符串 ""；
   - 都匹配不到时选兜底类「${fb}」；
   - 【标签语言】输出必须是清单中「英文标签原文」，禁止翻译成中文、禁止改写大小写以外的任何字符；
   - 结合题面与答案要点综合判断，已给出的先验（prior）仅供参考，可以推翻；`;

function subjectRules(lang, maxL2, fb, l1Only) {
  if (l1Only) return lang === "zh" ? SUBJECT_RULES_L1_ONLY_ZH(fb) : SUBJECT_RULES_L1_ONLY_EN(fb);
  return lang === "zh" ? SUBJECT_RULES_ZH(maxL2, fb) : SUBJECT_RULES_EN(maxL2, fb);
}

/** 一级分类任务提示词（L1-only：每题恰好 1 个一级标签，不涉及二级方向）。withContentType=false 省略内容类型段。 */
function buildClassifyPrompt(items, taxonomy, contentTypes, { withContentType = true, lang = "en" } = {}) {
  const en = lang !== "zh";
  const fb = fallbackLabelOf(taxonomy);
  const task = en
    ? `For each item below, choose its SUBJECT (top-level category ONLY, exactly one per item)${withContentType ? " and its CONTENT TYPE (single choice)" : ""}.`
    : `请为下列每道题选择【学科】（仅一级学科，每题恰好 1 个）${withContentType ? "与【内容类型】（单选）" : ""}。`;
  const ctSection = withContentType
    ? (en
      ? `Content-type list (closed set; labels must be taken verbatim):\n${renderContentTypes(contentTypes)}\n\n2. Content type: single choice based on the actual nature of the answer; prior.contentType is for reference and may be overturned;\n`
      : `内容类型清单（封闭集；标签必须严格取自本清单）：\n${renderContentTypes(contentTypes, { compact: false })}\n\n2. 内容类型：单选。按答案实际内容性质选择；\n`)
    : "";
  const ctOutput = withContentType ? (en ? `,"contentType":"ContentType"` : `,"contentType":"类型标签"`) : "";
  const rules = subjectRules(lang, 0, fb, true);
  const confLine = en ? `3. confidence: a decimal in 0~1 (one decimal place);` : `3. confidence 为你对这道题整体判定的把握程度，取 0~1 的小数（保留一位即可）；`;
  const reaLine = en ? `4. reasons: one short sentence in English (<= 20 words);` : `4. reasons 用一句话说明判定依据（中文，不超过 40 字）；`;
  const whitelistLine = en ? `5. Never invent labels outside the lists; output a JSON array only, no other text.` : `5. 禁止编造清单之外的标签；仅输出 JSON 数组，不要任何其他文字。`;
  const outExample = en
    ? `[{"id":"...","subjects":[{"l1":"TopLabel","l2":""}]${ctOutput},"confidence":0.0,"reasons":"..."}]`
    : `[{"id":"...","subjects":[{"l1":"一级标签","l2":""}]${ctOutput},"confidence":0.0,"reasons":"..."}]`;
  const outNote = en
    ? `Exactly 1 element with l2 "".${withContentType ? " contentType must come from the content-type list." : " Do not output a contentType field this time."}`
    : `subjects 恰好 1 个元素、l2 固定为 ""。${withContentType ? "contentType 必须取自内容类型清单。" : "本次任务不输出 contentType 字段。"}`;
  const treeHeader = en ? `Subject list (top-level only; labels must be taken verbatim):` : `学科清单（仅一级学科；标签必须严格取自本清单英文原文）：`;
  const listHeader = en ? "Items:" : "题目列表：";
  return `${task}

${treeHeader}
${renderTaxonomy(taxonomy, { l1Only: true, compact: en })}

${ctSection}Rules:
${rules}
${confLine}
${reaLine}
${whitelistLine}

Output format (one element per input id, cover every item, do not omit any):
${outExample}
Note: ${outNote}

${listHeader}
${renderItems(items)}`;
}

/** 一级仲裁提示词（L1-only 单题重判，可换 judge 模型） */
function buildArbitratePrompt(item, taxonomy, contentTypes, { withContentType = true, lang = "en" } = {}) {
  const en = lang !== "zh";
  const fb = fallbackLabelOf(taxonomy);
  const ctSection = withContentType
    ? (en
      ? `Content-type list (closed set; labels must be taken verbatim):\n${renderContentTypes(contentTypes)}\n\n- Content type: single choice based on the actual nature of the answer;\n`
      : `内容类型清单（封闭集；标签必须严格取自本清单）：\n${renderContentTypes(contentTypes, { compact: false })}\n\n- 内容类型单选；\n`)
    : "";
  const ctOutput = withContentType ? `,"contentType":"..."` : "";
  const task = en
    ? `Carefully re-judge the SUBJECT (top-level category ONLY) of the item below. It was flagged as low-confidence or conflicting with rule priors; give your independent judgment.`
    : `请仔细重判下面这一道题的【学科】（仅一级学科）。此题此前被判为低置信或与规则先验冲突，请给出你的独立判断。`;
  const rules = subjectRules(lang, 0, fb, true);
  const outExample = en
    ? `{"id":"...","subjects":[{"l1":"TopLabel","l2":""}]${ctOutput},"confidence":0.0,"reasons":"..."}`
    : `{"id":"...","subjects":[{"l1":"一级标签","l2":""}]${ctOutput},"confidence":0.0,"reasons":"..."}`;
  const treeHeader = en ? `Subject list (top-level only; labels must be taken verbatim):` : `学科清单（仅一级学科；标签必须严格取自英文原文）：`;
  const itemsHeader = en ? "Item:" : "题目：";
  return `${task}

${treeHeader}
${renderTaxonomy(taxonomy, { l1Only: true, compact: en })}

${ctSection}Rules:
${rules}
- confidence: a decimal in 0~1; reasons: one short sentence${en ? " in English (<= 20 words)" : "（中文，不超过 40 字）"}.
Output a single JSON object only (no array, no other text):
${outExample}

${itemsHeader}
${renderItems([item])}`;
}

/**
 * 维度补全提示词：一级学科已定（fixedL1），在其下补充二级方向（可选内容类型）。
 * 树清单只渲染本批涉及的一级子树；items 元素形如 {id, l1, question, answer, chunkName}。
 */
function buildSupplementPrompt(items, taxonomy, contentTypes, { maxSubjects = 2, withContentType = true, lang = "en" } = {}) {
  const en = lang !== "zh";
  const ctSection = withContentType
    ? (en
      ? `Content-type list (closed set; labels must be taken verbatim):\n${renderContentTypes(contentTypes)}\n\n2. Content type: single choice based on the actual nature of the answer;\n`
      : `内容类型清单（封闭集；标签必须严格取自本清单）：\n${renderContentTypes(contentTypes, { compact: false })}\n\n2. 内容类型：单选，按答案实际内容性质选择；\n`)
    : "";
  const ctOutput = withContentType ? `,"contentType":"ContentType"` : "";
  const wanted = [...new Set(items.map((i) => i.l1))];
  const treeLines = [];
  for (const n of taxonomy.tree) {
    if (!wanted.includes(n.label)) continue;
    if (en) treeLines.push(`- ${n.label}`);
    else {
      const zh = n.zh ? `（${n.zh}）` : "";
      treeLines.push(`- ${n.label}${zh}：${n.desc || ""}`);
    }
    for (const c of n.children || []) {
      if (en) treeLines.push(`  - ${c.label}`);
      else {
        const czh = c.zh ? `（${c.zh}）` : "";
        treeLines.push(`  - ${c.label}${czh}：${c.desc || ""}`);
      }
    }
  }
  const itemsTxt = "[" + items.map((i) => `{"id":${JSON.stringify(String(i.id))},"fixedL1":${JSON.stringify(i.l1)},"q":${JSON.stringify(String(i.question || "").slice(0, 400))},"a":${JSON.stringify(String(i.answer ?? "").slice(0, 400))},"chunk":${JSON.stringify(i.chunkName || "")}}`).join(",") + "]";
  const task = en
    ? `The top-level subject (fixedL1) of the items below is ALREADY DETERMINED and must not be changed. For each item, fill in up to ${maxSubjects} sub-directions (l2) under its fixedL1${withContentType ? ", and its content type" : ""}.`
    : `下面这些题的【一级学科】已经确定（每题的 fixedL1，不可更改）。请为每道题在其一级学科下补充【二级方向】${withContentType ? "与【内容类型】" : ""}。`;
  const treeHeader = en
    ? `Relevant top-level categories and their sub-directions (labels must be taken verbatim):`
    : `相关一级学科及其二级方向清单（标签必须严格取自英文原文）：`;
  const rules = en
    ? `1. Sub-directions (subjects, 1..${maxSubjects} elements, ordered by importance):
   - All elements' l1 must exactly equal the item's fixedL1 (the top-level cannot be changed);
   - Each element is one sub-direction (l2), the first is the primary one; output a single element with l2 "" only when no sub-direction fits;
   - Add a second l2 only for genuine overlap; ${maxSubjects} is a hard cap;
${withContentType ? "2. Content type: single choice;\n" : ""}3. confidence in 0~1; reasons: one short sentence${en ? " in English (<= 20 words)" : "（中文 ≤40 字）"}; output a JSON array only, one element per input id.`
    : `1. 二级方向（subjects，1~${maxSubjects} 个元素，按主次排序）：
   - subjects 中所有元素的 l1 必须与该题的 fixedL1 完全一致（一级不可更改）；
   - 每个元素是一个二级方向（l2），第一个是主方向；仅当该一级下确实没有合适二级时，输出一个 l2 为空字符串的元素；
   - 仅当内容确实横跨该一级下另一方向时才追加，${maxSubjects} 个是上限；
${withContentType ? "2. 内容类型：单选；\n" : ""}3. confidence 取 0~1；reasons 一句话（中文 ≤40 字）；仅输出 JSON 数组，每题元素与输入 id 一一对应。`;
  const outExample = en
    ? `[{"id":"...","subjects":[{"l1":"fixedL1 verbatim","l2":"SubDirectionOrEmpty"}]${ctOutput},"confidence":0.0,"reasons":"..."}]`
    : `[{"id":"...","subjects":[{"l1":"fixedL1原文","l2":"二级方向或空字符串"}]${ctOutput},"confidence":0.0,"reasons":"..."}]`;
  const listHeader = en ? "Items:" : "题目列表：";
  return `${task}

${treeHeader}
${treeLines.join("\n")}

${ctSection}Rules:
${rules}

Output format:
${outExample}

${listHeader}
${itemsTxt}`;
}

// ---------- 结构探测提示词（英文省 token；角色白名单不变） ----------

function buildSchemaProbePrompt(fieldsInfo) {
  const table = fieldsInfo
    .map((f) => `- "${f.name}": kind=${f.kind}, medianLen=${f.medLen}, qMarkRate=${f.qMarkRate}, qWordRate=${f.qWordRate}, reasoningMarkRate=${f.thinkRate}, paragraphRate=${f.paraRate}. samples: ${f.samples.map((s) => JSON.stringify(s)).join(" | ") || "(none)"}`)
    .join("\n");
  return `Below is the field inventory of a QA-corpus JSONL file (per-row object fields with value-shape stats and samples). Decide which role each field plays in a QA pipeline.

Allowed roles (whitelist — choose only from these):
- question: the question / prompt text
- answer: the final answer
- reasoning: the model's internal thinking / analysis (not the final answer)
- reasoningRaw: raw unpolished chain-of-thought text
- id: item identifier
- label / gaPair / track / chunkIndex / chunkName / model / references / qCheck / eval / finishReason: upstream metadata (section role / question angle / track / block index / source chunk / generating model / citation list / question self-check / quality score / truncation reason)
- other: auxiliary field unrelated to QA content

Rules:
1. Exactly one role per field; to distinguish answer vs reasoning, check whether the content is the final user-facing reply or an intermediate derivation;
2. Judge from field-name semantics and samples; when samples are empty, rely on stats;
3. Output a JSON object only: {"mapping": {"field": "role", ...}, "notes": "one sentence"}. Every field must appear in mapping.

Field inventory:
${table}`;
}

// ---------- 标签库归纳建议稿（人工确认流程，保持中文与双语产出） ----------

/**
 * 从语料样本归纳学科二级树建议稿（easy-dataset getLabelPrompt 范式）。
 * 产出双语标签（英文规范名 + 中文对照），与主流期刊分类体系粒度对齐。samples：[{question, answer, chunkName}]
 */
function buildTaxonomyProposePrompt(samples, { maxL1 = 14, maxL2 = 8 } = {}) {
  const items = samples
    .map((s) => `- [${s.chunkName || "无章节"}] Q: ${String(s.question || "").slice(0, 150)} / A: ${String(s.answer || "").slice(0, 120)}`)
    .join("\n");
  return `下面是一个 QA 语料库的抽样。请从内容出发归纳一套【学科分类二级树】，作为该语料的标签库建议稿。

要求：
1. 一级学科 ${maxL1 - 2}~${maxL1} 个（含兜底类），粒度参考主流学术期刊公认分类体系（AGU 学科分会 / Nature Portfolio 学科 / Science 与 Scopus 学科类别），但以本语料实际内容为准——语料集中在某领域时一级要相应细化该领域，不生搬硬套；
2. 每个一级学科下 1~${maxL2} 个二级方向；避免完全重复的方向；
3. 每个标签的 label 用【英文规范学科名】（不超过 4 个英文单词，最终统计口径），zh 用【中文对照名】（不超过 8 个字，仅供理解），desc 用一句不超过 20 字的中文描述；
4. 二级树必须覆盖抽样中出现的学科；兜底类放最后（label 用 "Other"，zh 用 "其他"）、无二级；
5. 仅输出 JSON（不要任何其他文字）：
{"tree":[{"label":"English Name","zh":"中文名","desc":"一句中文描述","children":[{"label":"English Sub","zh":"中文名","desc":"一句描述"}]}],"notes":"归纳思路一句话"}

语料抽样：
${items}`;
}

module.exports = {
  PROMPT_VERSION, promptVersionFor, buildSystemPrompt, buildClassifyPrompt, buildArbitratePrompt,
  buildSupplementPrompt, renderTaxonomy, renderContentTypes, buildTaxonomyProposePrompt, fallbackLabelOf,
};
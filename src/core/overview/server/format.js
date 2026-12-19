"use strict";

/**
 * Deterministic QA format / leakage checks.
 *
 * Ports the rule-based parts of chunks-q-factual's generation + format-check prompts:
 *   - the question must stand on its own; no source/document/reference dependence;
 *   - no figure/table/chapter/section navigation;
 *   - no answer leakage in the question stem;
 *   - answers must not contain residual source-document references, URLs or citations.
 *
 * This project is deterministic: it uses these rules as a hard gate, not as an LLM judge.
 */

const SOURCE_REFERENCE_PATTERNS = [
  {
    re: /\b(in|from|according to|based on)\s+the\s+(passage|text|textbook|book|chapter|section|paragraph|excerpt|fragment|article|paper|document|source|material|website)\b/i,
    label: "in/from the passage·text 等来源指向",
  },
  {
    re: /\bwhat\s+does\s+the\s+(?:article|passage|text|source|document|paper|study|textbook)\b/i,
    label: "what does the article say 类表述",
  },
  {
    re: /\b(this|that|above|following)\s+(passage|text|textbook|book|chapter|section|paragraph|excerpt|fragment)\b/i,
    label: "this/the passage·text 等来源指向",
  },
  {
    re: /\bthe\s+(passage|text|fragment|excerpt|article)\s+(state|states|describe|describes|mention|mentions|define|defines|explain|explains|say|says|note|notes|claim|claims|argue|argues|discuss|discusses|provide|provides|give|gives|indicate|indicates)\b/i,
    label: "the passage states 类表述",
  },
  {
    re: /\b(the|this|that)\s+passage\s+(characteriz\w*|portray\w*|summariz\w*|outlin\w*|present\w*|describ\w*|discuss\w*|explain\w*|state\w*|show\w*|indicat\w*|suggest\w*)\b/i,
    label: "the passage characterize/summarize 等文档指代",
  },
  { re: /\bsynthesiz\w*\s+(the|this|that)\s+passage\b/i, label: "synthesizing the passage" },
  {
    re: /\b(mentioned|described|stated|shown|discussed|defined)\s+(above|in the text|in the passage|earlier|previously)\b/i,
    label: "described above 类表述",
  },
  {
    re: /\b(according to|in)\s+(the\s+)?(author|authors|writer|paper|article|study|book|textbook)\b/i,
    label: "according to the paper/author 类表述",
  },
  {
    re: /\b(?:what|which)\s+(?:information|facts|details)\s+(?:is|are)\s+(?:provided|reported|listed|shown|mentioned|described)\b/i,
    label: "what information is provided 类表述",
  },
  {
    re: /\b(?:figure|fig\.?|table|equation|eq\.?|formula|expression|section|chapter)\s*\(?\s*\d+([\-.]\d+)?\)?\b/i,
    label: "图表/公式/章节编号引用",
  },
  {
    re: /(文中|原文|本段|该段|这段文字|这段文本|如上所述|上述内容|上述文本|如前所述|下述|本书|本教材|教材中|本章|本节|该节|该章|章节中|图\s*\d|表\s*\d|(?:式|公式|方程|等式)\s*[（(]?\s*\d+(?:\.\d+)?\s*[）)]?)/,
    label: "文中/本段/本章 等来源指向",
  },
  {
    re: /\b(?:vgl\.?|vergelijking|formule|équation|equation)\s*\(?\s*\d+(?:\.\d+)?\s*\)?/i,
    label: "公式/方程编号引用",
  },
  // Dutch source/document navigation
  {
    re: /\b(?:in|volgens|uit)\s+(?:de|het)\s+(?:tekst|artikel|bron|document|hoofdstuk|sectie|paragraaf|passage)\b/i,
    label: "NL in/volgens de tekst 来源指向",
  },
  {
    re: /\b(?:dit|dat|deze|die)\s+(?:artikel|tekst|hoofdstuk|sectie|paragraaf|passage)\b/i,
    label: "NL dit artikel/deze sectie 来源指向",
  },
  {
    re: /\b(?:figuur|tabel|vergelijking|hoofdstuk|sectie|paragraaf)\s*\d+\b/i,
    label: "NL figuur/tabel/hoofdstuk 编号引用",
  },
  // French source/document navigation
  {
    re: /\b(?:dans|selon|d'après)\s+(?:le|la|ce|l')\s*(?:texte|article|source|document|chapitre|section|paragraphe|passage)\b/i,
    label: "FR dans/selon le texte 来源指向",
  },
  {
    re: /\b(?:cet|ce|cette)\s+(?:article|texte|chapitre|section|paragraphe|passage)\b/i,
    label: "FR cet article/cette section 来源指向",
  },
  {
    re: /\b(?:figure|tableau|équation|chapitre|section|paragraphe)\s*\d+\b/i,
    label: "FR figure/tableau/chapitre 编号引用",
  },
];

const CITATION_PATTERNS = [
  {
    re: /\([A-Z][A-Za-z'’\-]+(?:\s+(?:et al\.|and\s+[A-Z][A-Za-z'’\-]+))?,?\s*(?:19|20)\d{2}[a-z]?(?:;\s*[^()]*?)?\)/,
    label: "author-year 括号引用",
  },
  {
    re: /\b[A-Z][A-Za-z'’\-]+\s+et\s+al\.\s*\((?:19|20)\d{2}[a-z]?\)/,
    label: "et al. 文献引用",
  },
  {
    re: /\b(?:doi\s*:\s*\S+|https?:\/\/\S+)/i,
    label: "DOI/URL 文献信息",
  },
  {
    re: /\[\d+(?:\s*[,;–—-]\s*\d+)*\]/,
    label: "编号引用标记",
  },
];

function formatQuestion(question) {
  const text = String(question || "");
  const hits = SOURCE_REFERENCE_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label);
  for (const p of CITATION_PATTERNS) {
    if (p.re.test(text)) hits.push(p.label);
  }
  return { ok: hits.length === 0, hits };
}

function formatAnswer(answer) {
  const text = String(answer || "");
  const hits = [];
  for (const p of SOURCE_REFERENCE_PATTERNS) {
    if (p.re.test(text)) hits.push(p.label);
  }
  for (const p of CITATION_PATTERNS) {
    if (p.re.test(text)) hits.push(p.label);
  }
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/** Remove residual bibliographic citations / URLs from an answer instead of dropping the paragraph. */
function sanitizeAnswer(answer) {
  let s = String(answer || "");
  s = s.replace(/\bhttps?:\/\/\S+/gi, (m) => (m.match(/[.,;:!?]+$/) || [""])[0]);
  s = s.replace(/\bdoi\s*:\s*\S+/gi, "");
  // author-year parenthetical citations (English/Western author names)
  s = s.replace(/\([A-Z][A-Za-z'’\-]+(?:\s+(?:et al\.|and\s+[A-Z][A-Za-z'’\-]+))?,?\s*(?:19|20)\d{2}[a-z]?(?:;\s*[^()]*?)?\)/g, "");
  s = s.replace(/\b[A-Z][A-Za-z'’\-]+\s+et\s+al\.\s*\((?:19|20)\d{2}[a-z]?\)\s*/g, "");
  s = s.replace(/\b[A-Z][A-Za-z'’\-]+\s+et\s+al\.\s*(?:19|20)\d{2}[a-z]?\s*/g, "");
  s = s.replace(/\[\d+(?:\s*[,;\u2013\u2014-]\s*\d+)*\]/g, "");
  // markdown links/empty links
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/[ \t]+([,.;:!?])/g, "$1");
  s = s.replace(/\([ \t]*\)/g, "").replace(/\[[ \t]*\]/g, "");
  s = s
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .trim();
  return s;
}

/**
 * Source-internal / dangling references that make an answer non-self-contained
 * (the preceding paragraph, the following matters, described above ...).
 */
const RESIDUE_PATTERNS = [
  { re: /\b(?:the\s+)?(?:preceding|previous|foregoing|aforementioned)\s+(?:paragraph|section|article|sentence|clause|provision|list|statement|text)\b/i, label: "preceding/previous paragraph 等悬空指代" },
  { re: /\b(?:set\s+out|described|mentioned|stated|prescribed|defined|detailed|listed|discussed)\s+(?:above|below|earlier|previously)\b/i, label: "described above/below 等悬空指代" },
  { re: /\bthe\s+(?:following|above|preceding)\s+(?:matters|points|provisions|requirements|items|measures|conditions|factors|topics)\b/i, label: "the following matters 等悬空指代" },
  { re: /\b(?:in|under|from|to)\s+the\s+(?:preceding|previous|above|following)\s+(?:paragraph|section|article|provision|annex)\b/i, label: "in the preceding paragraph 等悬空指代" },
  { re: /(?:上述|前述|上一段|前一段|前款|本段|该段|上文|下文|以下(?:事项|各点|内容|措施))/, label: "中文悬空指代（上述/上一段/以下事项）" },
];

function checkResidue(text) {
  const t = String(text || "");
  const hits = RESIDUE_PATTERNS.filter((p) => p.re.test(t)).map((p) => p.label);
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/**
 * LLM answers must be complete sentences, not fragments such as
 * "high volumes of ... are used" or "Included in ...".
 */
function sentenceComplete(answer) {
  const t = String(answer || "").trim();
  if (!t) return { ok: false, reason: "empty" };
  if (!/^(?:[A-ZÀ-Ý]|[\u3400-\u9fff]|[0-9]|["'\u201c\u2018(\[$])/.test(t)) {
    return { ok: false, reason: "answer_lowercase_fragment" };
  }
  if (!/[.!?\u3002\uff01\uff1f][)"'\u201d\u2019\]\u300d\u300f]*\s*$/.test(t)) {
    return { ok: false, reason: "answer_not_complete_sentence" };
  }
  return { ok: true, reason: "" };
}

/** Normalize math delimiters to a single style: \(...\) -> $...$, \[...\] -> $$...$$. */
function normalizeMathDelimiters(text) {
  let t = String(text || "");
  t = t.replace(/\\\[([\s\S]*?)\\\]/g, (_m, c) => "$$" + String(c).trim() + "$$");
  t = t.replace(/\\\(([\s\S]*?)\\\)/g, (_m, c) => "$" + String(c).trim() + "$");
  return t;
}

/**
 * Answers must open with an explicit grammatical subject, not an unresolved
 * pronoun ("It enhances ...", "它会增强 ...", "This means ...").
 */
function explicitSubject(answer) {
  const t = String(answer || "").trim();
  if (!t) return { ok: false, reason: "empty" };
  const enPronounVerb = /^(?:It|They|He|She|We|You|I|Its|Their|His|Her|Them|This|These|Those|That|Such)\s+(?:is|are|was|were|has|have|had|can|could|will|would|may|might|must|should|does|do|did|be|becomes?|became|helps?|causes?|produces?|means?|refers?|allows?|requires?|makes?|shows?|indicates?|leads?|increases?|decreases?|represents?|serves?|provides?|affects?|influences?|occurs?|differs?|depends?|controls?|determines?|results?|creates?|forms?|enables?|contains?|includes?|uses?|gives?|carries?|keeps?|brings?|supports?|drives?|moves?|transfers?|stores?|releases?|absorbs?|enhances?|strengthens?|weakens?|reduces?|keeps?|fuels?|drives?)\b/i;
  if (enPronounVerb.test(t)) return { ok: false, reason: "answer_pronoun_start" };
  if (/^(?:它|它们|他|他们|她|她们|其)/.test(t)) return { ok: false, reason: "answer_pronoun_start" };
  return { ok: true, reason: "" };
}

const STABILITY_PATTERNS = [
  {
    re: /\b(?:in\s+the\s+(?:last|past)|over\s+the\s+(?:last|past))\s+\d+\s+(?:years?|decades?|centur(?:y|ies))\b/i,
    label: "relative_time",
  },
  {
    re: /\bsince\s+(?:1[89]|20)\d{2}\b|\bas\s+of\s+(?:1[89]|20)\d{2}\b/i,
    label: "relative_time",
  },
  {
    re: /\b(?:currently|at\s+present|nowadays|recently|recent\s+(?:research|study|report|findings?)|new\s+research|annual\s+report|projected\s+to|is\s+expected\s+to|are\s+expected\s+to)\b/i,
    label: "relative_time",
  },
  {
    re: /(?:目前|当前|當前|近年来|近年來|最近|过去\s*\d+\s*年|過去\s*\d+\s*年|近\s*\d+\s*年|自\s*(?:18|19|20|21|22|23)\d{2}\s*年|至今|如今|現今|现今|现阶段|現階段|近期|最新研究|年度报告|年度報告|正在[^，。]{0,8}(?:上升|增加|减少|下降|变化|變化)|正变得|正變得|越來越|越来越)/,
    label: "relative_time",
  },
  {
    re: /(?<!持续)(?<!歷經)(?<!历经)(?<!经历)(?<!經過)(?<!经过)(?<!历时)(?<!歷時)(?<!长达)(?<!長達)(?<!大约)(?<!大約)(?<!约)(?<!約)(?<!近)(?<!超过)(?<!超過)(?<!不足)(?<![0-9])(?:18|19|20|21|22|23)\d{2}\s*年/,
    label: "specific_year",
  },
  {
    re: /(?<!持续)(?<!歷經)(?<!历经)(?<!经历)(?<!經過)(?<!经过)(?<!历时)(?<!歷時)(?<!长达)(?<!長達)(?<!大约)(?<!大約)(?<!约)(?<!約)(?<!近)(?<!超过)(?<!超過)(?<!不足)(?<![0-9])(?:1[0-7])\d{2}\s*年[^。！？\n]{0,30}(?:海啸|地震|火山|风暴|台风|飓风|洪水|干旱|灾害|事件|事故|战争|战役|条约|法案|调查|探险|案例|个例|报告|研究|评估|观测|调查报告|普查)/,
    label: "specific_year",
  },
  {
    re: /(?:公元前?|西元前?|公元|西元)\s*\d{1,4}\s*年/,
    label: "specific_year",
  },
  {
    re: /(?:^|[^0-9])(?:18|19|20|21|22|23)\d{2}\s*年代/,
    label: "specific_year",
  },
  {
    re: /\b(?:1[0-9]|20|21|22|23)\d{2}s\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:in|since|from|by|until|during|between|through|after|before|around|about|circa|ca\.?|of|on|at|van|de|du|des|en|im|am|aus|seit|nach|vor|bis|zwischen|während|depuis|dans|sur|par|après|avant|entre|pendant)\s+(?:the\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b(?!\s*(?:m|km|mm|cm|ft|feet|met(?:er|re)s?|years?|yrs?|ka|ma|kg|g\b|%|°|°c|km2|km²|m2|m²|s|pa|hpa|mb|bar|w|kw|mw|gw|j|cal|days?|hours?|hr|minutes?|seconds?|tons?|t|m\/s|km\/h|knots?|kt|m3|m³|km3|km³|million|billion|trillion))\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?),?\s+(?:\d{1,2}(?:\s*[-–—]\s*\d{1,2})?(?:st|nd|rd|th)?,?\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:1[0-9]|20|21|22|23)\d{2}\b(?!\s*(?:m|km|mm|cm|ft|feet|met(?:er|re)s?|years?|yrs?|ka|ma|kg|g\b|%|°|°c|km2|km²|m2|m²|s|pa|hpa|mb|bar|w|kw|mw|gw|j|cal|days?|hours?|hr|minutes?|seconds?|tons?|t|m\/s|km\/h|knots?|kt|m3|m³|km3|km³|million|billion|trillion)\b)\s+(?:[A-Za-z][A-Za-z0-9'’.-]*\s+){0,4}(?:tsunami|earthquake|eruption|hurricane|typhoon|cyclone|storm|derecho|tornado|flood|drought|heatwave|wildfire|oil\s+spill|spill|disaster|accident|event|incident|law|act|agreement|treaty|survey|expedition|war|battle|famine|epidemic|pandemic|crisis|case|study|report|assessment|review|paper|publication|census|campaign|measurement)\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december|voorjaar|lente|zomer|najaar|herfst|winter)\s+(?:van\s+|in\s+|uit\s+|tot\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre|printemps|été|ete|automne|hiver)\s+(?:de\s+|du\s+|en\s+|au\s+|jusqu[e']\s*)?(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Fruehling|Sommer|Herbst|Winter)\s+(?:im\s+|in\s+|von\s+|bis\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|primavera|verano|otoño|invierno|gennaio|febbraio|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|primavera|estate|autunno|inverno|janeiro|fevereiro|março|marco|abril|maio|junho|julho|setembro|outubro|novembro|dezembro|verão|verao|outono)\s+(?:de\s+|del\s+|di\s+|do\s+|da\s+|van\s+|von\s+|en\s+|im\s+|in\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year",
  },
  {
    re: /\b(?:RCP|SSP)\s*\d(?:\.\d)?\b/i,
    label: "future_scenario",
  },
  {
    re: /\b(?:21st|22nd|23rd)\s+century\b|(?:21|22|23)\s*(?:世纪|世紀)/i,
    label: "future_scenario",
  },
  {
    re: /(?:预测|預測|预计|預計|情景|情境|未来|未來|到|至|截止|截至)[^。！？\n]{0,60}(?:2[1-3]\d{2})\s*年/,
    label: "future_scenario",
  },
  {
    re: /\b(?:by|to|until|through|for|in|during)\s+(?:the\s+year\s+)?(?:21|22|23)\d{2}\b/i,
    label: "future_scenario",
  },
  {
    re: /\b(?:21|22|23)\d{2}\b(?!\s*(?:m|km|mm|cm|ft|feet|met(?:er|re)s?|years?|yrs?|ka|ma|kg|g\b|%|°|°c|km2|km²|m2|m²|s|pa|hpa|mb|bar|w|kw|mw|gw|j|cal|days?|hours?|hr|minutes?|seconds?|tons?|t|m\/s|km\/h|knots?|kt|m3|m³|km3|km³|million|billion|trillion)\b)\s+(?:scenarios?|projections?|outlook|pathways?|emissions?|warming|temperature|sea[- ]level|ice|climate)\b/i,
    label: "future_scenario",
  },
  {
    re: /^(?:which|what)\s+(?:organization|organisation|agency|institution|company|report|study)\b/i,
    label: "organization_actor",
  },
  {
    re: /\b(?:NOAA|NASA|IPCC|Global\s+Carbon\s+Project)\s+(?:collects?|uses?|monitors?|studies?|reports?|projects?|dispatches?|researchers?|scientists?|scholar)\b/i,
    label: "organization_actor",
  },
  {
    re: /\b(?:a\s+new\s+(?:study|research|report)|new\s+study|study\s+(?:finds?|shows?|suggests?)|researchers?\s+(?:found|show|report)|according\s+to\s+(?:a\s+)?(?:report|study))\b/i,
    label: "news_or_report",
  },
  {
    re: /(?:education\s+connection|learning\s+lesson|take\s+it\s+to\s+the\s+max)/i,
    label: "education_or_lesson",
  },
];

/** Organization / agency / service names that act as institutional subjects. */
const ORGANIZATION_REFERENCE_PATTERNS = [
  /\b(?:NOAA|NASA|IPCC|NWS|NTWC|PTWC|USGS|FEMA|WMO|UNESCO|NHC|WPC|SPC|NCEP)\b/i,
  /\b(?:U\.S\.|US|United States|National|Federal|International|World|Global|Regional|Pacific|Atlantic)\b[^?.!,;:]{0,80}\b(?:cent(?:er|re)s?|agenc(?:y|ies)|administrations?|services?|institutes?|offices?|bureaus?|departments?|organizations?|programs?|projects?|companies|company|associations?|societies?|foundations?|commissions?|councils?|committees?|unions?)\b/i,
  /\b(?:warning\s+cent(?:er|re)s?|tsunami\s+warning\s+cent(?:er|re)s?|weather\s+service|forecast\s+office|research\s+cent(?:er|re)s?)\b/i,
];

const ORGANIZATION_ACTOR_PATTERNS = [
  /\b(?:functions?|roles?|responsibilities?|duties?|tasks?|missions?|services?|activities?|operations?|purpose|mandate)\s+of\b/i,
  /\b(?:provides?|issues?|covers?|serves?|monitors?|forecasts?|warns?|predicts?|tracks?|operates?|manages?|maintains?|collects?|reports?|publishes?|prepares?|coordinates?|disseminates?)\b/i,
  /\b(?:regions?|areas?|countries?|states?|locations?|zones?|places?|territories?|coverage|jurisdiction)\b/i,
];

/** Historical / founding-event questions tied to a specific event or year. */
const HISTORICAL_EVENT_PATTERNS = [
  {
    re: /\b(?:what|which)\s+(?:event|events|incident|disaster|earthquake|tsunami|storm|hurricane|eruption|accident|episode|case)\s+(?:led\s+to|caused|triggered|prompted|resulted\s+in|gave\s+rise\s+to)\b/i,
    label: "historical_event",
  },
  {
    re: /\b(?:led\s+to|caused|triggered|prompted|resulted\s+in|gave\s+rise\s+to)\s+(?:the\s+)?(?:establishment|creation|founding|formation|development|construction|opening)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:establishment|creation|founding|formation|origins?|history)\s+of\s+(?:the\s+)?[^?]{0,100}\b(?:cent(?:er|re)s?|agenc(?:y|ies)|administrations?|services?|institutes?|offices?|bureaus?|departments?|organizations?|programs?|projects?|companies|company|associations?|societies?|foundations?|commissions?|councils?|committees?)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:when|why|how)\s+(?:was|were)\s+(?:the\s+)?[^?]{0,100}\b(?:cent(?:er|re)s?|agenc(?:y|ies)|administrations?|services?|institutes?|offices?|bureaus?|departments?|organizations?|programs?|projects?|companies|company|associations?|societies?|foundations?|commissions?|councils?|committees?)\s+(?:established|founded|created|formed|built|opened|launched)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:founding|establishing|establishment|creation|forming|formation|organizing|organisation)\b[^?]{0,80}\b(?:agenc(?:y|ies)|services?|offices?|administrations?|departments?|corps|cent(?:er|re)s?|organizations?|programs?)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:resolution|order|charter|act)\b[^?]{0,80}\b(?:establish|establishing|established|founded|created|formed|approved|required)\b[^?]{0,40}\b(?:agenc(?:y|ies)|services?|offices?|administrations?|departments?|corps|cent(?:er|re)s?|organizations?|programs?)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:agenc(?:y|ies)|services?|offices?|administrations?|departments?|corps|cent(?:er|re)s?|organizations?|programs?)\b[^?]{0,60}\b(?:assigned|placed|housed|transferred|moved|attached)\b[^?]{0,60}\b(?:secretary|war|department|corps|under|agency|service|office)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:NWS|NOAA|NHC|NCEP|National\s+Weather\s+Service|National\s+Hurricane\s+Center|weather\s+service|forecast\s+office|warning\s+cent(?:er|re)|meteorological\s+agency)\b[^?]{0,80}\b(?:assigned|placed|housed|transferred|moved|founded|established|created|formed|first\s+name|founding|history|origins?)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:first|original|initial)\s+name\b[^?]{0,60}\b(?:NWS|NOAA|NHC|NCEP|National|Weather|Meteorological|Tsunami|agenc(?:y|ies)|services?|offices?|administrations?|departments?|corps|cent(?:er|re)s?|organizations?|programs?)\b/i,
    label: "organization_history",
  },
  {
    re: /\bwho\s+(?:made|took|conducted|performed|established|founded|created)\s+the\s+first\b[^?]{0,80}\b(?:observations?|measurements?|forecasts?|warnings?|survey|expedition|agenc(?:y|ies)|services?|offices?)\b/i,
    label: "organization_history",
  },
  {
    re: /\b(?:1[0-9]|20|21|22|23)\d{2}\b(?!\s*(?:m|km|mm|cm|ft|feet|met(?:er|re)s?|years?|yrs?|ka|ma|kg|g\b|%|°|°c|km2|km²|m2|m²|s|pa|hpa|mb|bar|w|kw|mw|gw|j|cal|days?|hours?|hr|minutes?|seconds?|tons?|t|m\/s|km\/h|knots?|kt|m3|m³|km3|km³|million|billion|trillion)\b)\s+(?:[A-Za-z][A-Za-z0-9'’.-]*\s+){0,4}(?:tsunami|earthquake|eruption|storm|hurricane|typhoon|cyclone|derecho|disaster|accident|event|incident|war|crisis|battle|flood|drought|heatwave|wildfire|oil\s+spill|spill|law|act|agreement|treaty|survey|expedition|study|report|assessment)\b/i,
    label: "specific_year_event",
  },
  {
    re: /\b(?:established|founded|created|formed|built|opened|launched)\b\s+(?:on|in|after|following|during)\s+[^.]{0,120}\b(?:1[0-9]|20|21|22|23)\d{2}\b/i,
    label: "specific_year_event",
  },
  {
    re: /(?:什么|哪次|哪个)(?:事件|地震|海啸|海嘯|风暴|風暴|台风|颱風|飓风|颶風|火山|灾害|災害|事故).{0,30}(?:导致|導致|引发|引發|促成|促使).{0,50}(?:成立|建立|创建|創建|设立|設立)/,
    label: "specific_year_event",
  },
];

/** Course / lesson / module meta language. */
const COURSE_META_PATTERNS = [
  {
    re: /\b(?:this|the|our)\s+(?:[a-z0-9.'-]+\s+){0,6}(?:lesson|module|webcast|tutorial|workshop|syllabus|curriculum)\b/i,
    label: "course_or_module_description",
  },
  {
    re: /\b(?:this|our)\s+course\b|\b(?:the|this|our)\s+course\s+(?:covers?|describes?|introduces?|presents?|examines?|discusses?|provides?|is\s+(?:designed|intended|based)|focuses?|includes?|contains?|consists?)\b|\bcourse\s+(?:description|content|materials?|objectives?|syllabus|curriculum)\b/i,
    label: "course_or_module_description",
  },
  {
    re: /\b(?:lesson|module|webcast|presentation|training|exercise|activity|workshop)\s+(?:(?:on|about|for)\s+|covers?|describes?|introduces?|presents?|examines?|discusses?|provides?|contains?|includes?|uses?|used|is\s+(?:designed|intended|based))\b/i,
    label: "course_or_module_description",
  },
  {
    re: /\b(?:topics?|material|content)\s+(?:covered|presented|discussed|taught)\b/i,
    label: "course_topics",
  },
  {
    re: /\b(?:learners?|students?|participants?|trainees?|forecasters?)\s+(?:will|should|can)\b/i,
    label: "learning_objective",
  },
  {
    re: /\b(?:upon\s+completion|after\s+completing|learning\s+objectives?|course\s+description|module\s+description|lesson\s+description|audio\s+narration|print\s+version)\b/i,
    label: "course_boilerplate",
  },
  {
    re: /\b(?:this|our)\s+course\s+(?:covers?|describes?|introduces?|presents?|examines?|discusses?|provides?|is\s+(?:designed|intended|based))\b/i,
    label: "course_or_module_description",
  },
];

/** Awkward modal / hedging question constructions that read unnaturally. */
const QUESTION_STYLE_PATTERNS = [
  {
    re: /\bwhat\s+(?:may|might|could)\s+(?:[a-z0-9.'-]+\s+){0,10}(?:include|contain|consist\s+of)\b/i,
    label: "awkward_modal_question",
  },
  {
    re: /\b(?:may|might)\s+(?:include|contain|consist\s+of)\b/i,
    label: "hedged_modal_question",
  },
];

function regexMatches(re, text) {
  const rx = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  const out = [];
  let m;
  while ((m = rx.exec(text))) {
    out.push(m[0]);
    if (m.index === rx.lastIndex) rx.lastIndex++;
  }
  return out;
}

function organizationIsTitleSubject(phrase, titleHay) {
  if (!titleHay) return false;
  const p = String(phrase || "").toLowerCase();
  if (!p) return false;
  if (titleHay.includes(p)) return true;
  const acronyms = String(phrase || "").match(/\b[A-Z]{2,}[A-Za-z0-9]*\b/g) || [];
  for (const a of acronyms) if (titleHay.includes(a.toLowerCase())) return true;
  const orgNouns = new Set(
    (
      String(phrase || "").toLowerCase().match(
        /\b(?:cent(?:er|re)s?|agenc(?:y|ies)|administrations?|services?|institutes?|offices?|bureaus?|departments?|organizations?|programs?|projects?|companies|company|associations?|societies?|foundations?|commissions?|councils?|committees?|unions?)\b/g
      ) || []
    ).map((x) => x.replace(/s$/, ""))
  );
  const stop = new Set(
    "the a an and or of for in on at to by from with as is are was were this that these those national federal international world global regional pacific atlantic united states us u s".split(" ")
  );
  const tokens = [...new Set(String(phrase || "").toLowerCase().match(/[a-z0-9]+/g) || [])]
    .filter((t) => t.length >= 3 && !stop.has(t) && !orgNouns.has(t.replace(/s$/, "")));
  const nounInTitle = [...orgNouns].some((n) => titleHay.includes(n));
  const tokenHits = tokens.filter((t) => titleHay.includes(t)).length;
  if (nounInTitle && tokenHits >= 1) return true;
  if (tokenHits >= 2) return true;
  return false;
}

/**
 * Organization / agency as actor: definitions, functions, services, coverage,
 * operations, roles and history. The earlier "article is about the
 * organization" exemption let HR/role/organization-history QAs through; the
 * current policy only keeps treaty/regulation clause questions on instrument
 * pages (the treaty exception is supplied by the QA filter context).
 */
function orgReferencePhrases(text) {
  const out = [];
  for (const re of ORGANIZATION_REFERENCE_PATTERNS) {
    for (const phrase of regexMatches(re, text)) out.push(phrase);
  }
  return out;
}

function isDefinitionalQuestionText(q) {
  return /^\s*(?:what|which|who)\s+(?:is|are|was|were)\b|^\s*(?:什么是|什麼是|何為|何为|何谓|何謂)/i.test(String(q || ""));
}

function checkOrganizationActor(text, context = {}) {
  const q = String(text || "");
  const a = String(context.answer || "");
  if (!q && !a) return { ok: true, hits: [] };
  const titleHay = [context.title, ...(Array.isArray(context.aliases) ? context.aliases : [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const treatyIdentity = context.isTreaty === true;
  const treatyClause = context.isTreaty === true && context.isClause === true;
  // Definition of a named agency/office is organizational, not scientific
  // knowledge. Keep treaty identity definitions (e.g. "What is ACCOBAMS?").
  const qRefs = q ? orgReferencePhrases(q) : [];
  if (q && qRefs.length && isDefinitionalQuestionText(q) && !treatyIdentity) {
    return { ok: false, hits: ["organization_definition"] };
  }
  const orgPage =
    context.pageTypes &&
    Array.isArray(context.pageTypes.types) &&
    context.pageTypes.types.includes("org_definition_page");
  if (
    q &&
    orgPage &&
    !treatyClause &&
    /\b(?:officer|manager|meteorologist|technician|analyst|assistant|hydrologist|forecaster|program\s+leader|specialist|supervisor|director|chief|coordinator|administrator|official|secretary|staff|personnel|employee)\b/i.test(q)
  ) {
    return { ok: false, hits: ["organization_actor"] };
  }
  if (q && ORGANIZATION_ACTOR_PATTERNS.some((re) => re.test(q))) {
    for (const re of ORGANIZATION_REFERENCE_PATTERNS) {
      const matches = regexMatches(re, q);
      for (const phrase of matches) {
        if (treatyClause && organizationIsTitleSubject(phrase, titleHay)) continue;
        return { ok: false, hits: ["organization_actor"] };
      }
    }
  }
  // Answer-level guard: only when the explicit grammatical subject is the
  // organization and its predicate is an agency/service action. An institution
  // mentioned as a standardizing body or data source deep in a scientific
  // sentence must not be rejected.
  if (a) {
    const lead = a.slice(0, 300).trim();
    for (const re of ORGANIZATION_REFERENCE_PATTERNS) {
      const m = lead.match(re);
      if (!m || m.index > 4) continue;
      const rest = lead.slice(m.index + m[0].length);
      if (!/^\s*(?:\([A-Z][A-Za-z0-9.\-]{1,12}\))?\s*(?:also\s+)?(?:provides?|issues?|covers?|serves?|monitors?|forecasts?|warns?|predicts?|tracks?|operates?|manages?|maintains?|collects?|reports?|publishes?|prepares?|coordinates?|disseminates?|functions?|roles?|responsibilities?|duties?|tasks?|missions?|services?|activities?|operations?|purpose|mandate)\b/i.test(rest)) continue;
      if (treatyClause && organizationIsTitleSubject(m[0], titleHay)) continue;
      return { ok: false, hits: ["organization_actor"] };
    }
  }
  return { ok: true, hits: [] };
}

/** Historical event / organization founding questions. */
function checkHistoricalEvent(text) {
  const t = String(text || "");
  const hits = HISTORICAL_EVENT_PATTERNS.filter((p) => p.re.test(t)).map((p) => p.label);
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/** Course / lesson / module meta descriptions, learning objectives, topic lists. */
function checkCourseMeta(text) {
  const t = String(text || "");
  const hits = COURSE_META_PATTERNS.filter((p) => p.re.test(t)).map((p) => p.label);
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/** Natural-language question style guard (awkward modal hedging). */
function checkQuestionStyle(question) {
  const t = String(question || "");
  const hits = QUESTION_STYLE_PATTERNS.filter((p) => p.re.test(t)).map((p) => p.label);
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/**
 * Deterministic stability guard: time-bound / relative-time / year-specific
 * event / organization-actor / news / education patterns must not be exported
 * as stable knowledge.
 */
function checkStability(text) {
  const t = String(text || "");
  const hits = [];
  for (const p of STABILITY_PATTERNS) {
    if (p.re.test(t)) hits.push(p.label);
  }
  return { ok: hits.length === 0, hits: [...new Set(hits)] };
}

/** Month + day/range + year (e.g. "July 4-5, 1999") — a dated historical case. */
function hasMonthDayYearEvent(text) {
  return /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?),?\s+(?:\d{1,2}(?:\s*[-–—]\s*\d{1,2})?(?:st|nd|rd|th)?,?\s+)?(?:1[0-9]|20|21|22|23)\d{2}\b/i.test(String(text || ""));
}

function wordTokens(s) {
  return (String(s || "").toLowerCase().match(/[a-z0-9à-ÿ]+|[\u3400-\u9fff]/g) || []);
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Longest run of consecutive words shared by question and answer after removing
 * allowed subject/title/heading phrases. Detects verbatim answer leakage into the stem.
 */
function leakage(question, answer, allowedPhrases = []) {
  let q = String(question || "");
  let a = String(answer || "");
  for (const p of allowedPhrases || []) {
    const s = String(p || "").trim();
    if (!s || s.length < 3) continue;
    const re = new RegExp(escapeRegExp(s), "gi");
    q = q.replace(re, " ");
    a = a.replace(re, " ");
  }
  const qw = wordTokens(q);
  const aw = wordTokens(a);
  let longest = 0;
  let phrase = "";
  if (qw.length && aw.length) {
    let prev = new Array(aw.length + 1).fill(0);
    let cur = new Array(aw.length + 1).fill(0);
    for (let i = 1; i <= qw.length; i++) {
      cur.fill(0);
      for (let j = 1; j <= aw.length; j++) {
        if (qw[i - 1] === aw[j - 1]) {
          cur[j] = prev[j - 1] + 1;
          if (cur[j] > longest) {
            longest = cur[j];
            phrase = qw.slice(i - cur[j], i).join(" ");
          }
        }
      }
      [prev, cur] = [cur, prev];
    }
  }
  // CJK characters are individual tokens in wordTokens(); 7 characters is much
  // shorter than 7 English words, so use a higher threshold for CJK text.
  const hasCjk = /[\u3400-\u9fff]/.test(q + a);
  const threshold = hasCjk ? 18 : 7;
  let ok = longest < threshold;
  // A "how does X change as Y..." question legitimately repeats the condition
  // clause in its answer while adding the actual change/comparison (for example
  // "becomes stronger", "over twice", "6.27 ft"). Do not treat that condition
  // echo as answer leakage when the answer contributes a new quantitative or
  // comparative detail.
  if (!ok && /\b(?:how|what)\b[^?]*\b(?:change|changes|changed|vary|varies|varied|depend|depends|depended|compare|compares|compared|affect|affects|affected)\b/i.test(q)) {
    const detailRe = /\b(?:\d[\d,.]*\s*[-–]?\s*(?:times|%|percent|km|kilometers?|kilometres?|miles?|meters?|metres?|feet|ft|days?|hours?|minutes?|years?|ka|ma|degrees?|°)?|stronger|weaker|higher|lower|greater|greatest|smaller|smallest|faster|slower|more|less|increases?|decreases?|maximum|minimum)\b/gi;
    const details = a.match(detailRe) || [];
    const qLower = q.toLowerCase();
    if (details.some((d) => !qLower.includes(d.toLowerCase()))) ok = true;
  }
  return { ok, longest, threshold, phrase };
}

module.exports = {
  SOURCE_REFERENCE_PATTERNS,
  CITATION_PATTERNS,
  RESIDUE_PATTERNS,
  STABILITY_PATTERNS,
  ORGANIZATION_REFERENCE_PATTERNS,
  ORGANIZATION_ACTOR_PATTERNS,
  HISTORICAL_EVENT_PATTERNS,
  COURSE_META_PATTERNS,
  QUESTION_STYLE_PATTERNS,
  formatQuestion,
  formatAnswer,
  sanitizeAnswer,
  normalizeMathDelimiters,
  explicitSubject,
  checkStability,
  hasMonthDayYearEvent,
  checkOrganizationActor,
  checkHistoricalEvent,
  checkCourseMeta,
  checkQuestionStyle,
  checkResidue,
  sentenceComplete,
  leakage,
};

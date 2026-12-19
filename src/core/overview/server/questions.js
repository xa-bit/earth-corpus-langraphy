"use strict";

/**
 * Deterministic, self-contained question generation.
 *
 * The question stem must obey the same rules as chunks-q-factual's LLM prompts:
 *   - stand alone; no "according to the article/passage/text" or section/figure navigation;
 *   - one primary information target;
 *   - do not reveal the answer / core mechanism / numeric result in the stem;
 *   - preserve established scientific terminology and the source language.
 *
 * Questions are generated from (a) definition/term names, (b) section headings and
 * (c) coarse paragraph topics.  There is no LLM call.
 */

const { formatQuestion, leakage } = require("./format");

const TEMPLATES = {
  en: {
    definition: ["What is {s}?"],
    term: ["What is {s}?"],
    lead_definition: ["What is {s}?"],
    lead_significance: ["What is the significance of {s}?", "Why is {s} important?"],
    lead_evidence: ["What evidence underpins current understanding of {s}?", "What does current evidence indicate about {s}?"],
    production_knowledge: [
      "What is the production status and current knowledge of the environmental effects of {s}?",
      "What is known about the production and environmental effects of {s}?",
    ],
    production_release: [
      "What are the production, use, and environmental release patterns of {s}?",
      "How is {s} produced, used, and released into the environment?",
    ],
    production_use: ["What are the production and use patterns of {s}?", "How is {s} produced and used?"],
    fate_bioaccum: [
      "What is the environmental fate, persistence, and bioaccumulation potential of {s}?",
      "How do the persistence and bioaccumulation properties of {s} affect its environmental behaviour?",
    ],
    fate: ["What is the environmental fate and persistence of {s}?", "How does {s} behave and persist in the environment?"],
    bioaccum_toxicity: [
      "What are the bioaccumulation and toxicity effects of {s}?",
      "How does {s} accumulate in organisms and cause toxicity?",
    ],
    toxicity: ["What are the toxic effects of {s}?", "At what concentrations does {s} cause harm to organisms?"],
    bioaccum: ["What is the bioaccumulation potential of {s}?"],
    risk: ["What is the environmental risk of {s}?", "What are the environmental exposure and risk characteristics of {s}?"],
    knowledge_gap: [
      "What is known about the environmental effects of {s}?",
      "What remains uncertain about the environmental effects of {s}?",
    ],
    regulation: [
      "What environmental standards and legislation apply to {s}?",
      "What legal or regulatory status does {s} have?",
      "In which regulatory frameworks is {s} listed?",
    ],
    occurrence: ["Where does {s} occur in the environment?", "What is the environmental distribution of {s}?"],
    general: ["What key facts are known about {s}?", "What are the main characteristics of {s}?"],
    assumptions: [
      "What assumptions characterized {h} in {s}?",
      "What theoretical assumptions shaped {h} in {s}?",
    ],
    development: [
      "How did {s} develop through successive phases?",
      "What phases have characterized the development of {s}?",
    ],
    design: [
      "What experimental approach characterized {h} in {s}?",
      "What experimental designs have been used to study {h} in {s}?",
    ],
    field: [
      "What field-based approaches have been used to study {h} in {s}?",
      "What do field experiments reveal about {h} in {s}?",
    ],
    criticism: [
      "What criticisms were raised about {h} in {s}?",
      "What limitations were identified for {h} in {s}?",
    ],
    limitations: [
      "What limitations remain in research on {h} in {s}?",
      "What unresolved limitations affect {h} in {s}?",
    ],
    evidence: [
      "What evidence emerged from {h} in {s}?",
      "What did syntheses of evidence show about {h} in {s}?",
    ],
    modeling: [
      "How were models used to examine {h} in {s}?",
      "What role do models play in studying {h} in {s}?",
    ],
    outlook: [
      "What is the current status and future outlook of {h} in {s}?",
      "What challenges remain for {h} in {s}?",
    ],
    provisions: ["What obligations does {s} establish?", "What conservation obligations does {s} establish?"],
    exception: [
      "Under what conditions may exceptions be granted under {s}?",
      "When may a party derogate from obligations under {s}?",
    ],
    fisheries: ["How do {s}'s measures apply to fisheries activities?", "What rules does {s} set for fisheries?"],
    precautionary: [
      "What precautionary principle applies under {s}?",
      "How must the precautionary principle be applied under {s}?",
    ],
    measures: [
      "What conservation and management measures does {s} prescribe?",
      "Which conservation and management measures are prescribed under {s}?",
    ],
    matters: [
      "Which matters do the conservation and management measures under {s} address?",
      "What matters are covered by the measures under {s}?",
    ],
    heading_general: ["What is the significance of {h} in {s}?", "What characterizes {h} in {s}?", "What key facts are known about {h} in {s}?"],
  },
  nl: {
    definition: ["Wat is {s}?"],
    term: ["Wat is {s}?"],
    lead_definition: ["Wat is {s}?"],
    lead_significance: ["Wat is de betekenis van {s}?"],
    lead_evidence: ["Welk bewijs ondersteunt de huidige kennis over {s}?"],
    production_knowledge: ["Wat is de productiestatus en de huidige kennis over de milieueffecten van {s}?"],
    production_release: ["Wat zijn de productie-, gebruik- en emissiepatronen van {s}?"],
    production_use: ["Wat zijn de productie- en gebruikspatronen van {s}?"],
    fate_bioaccum: ["Wat is het milieu- en persistentiegedrag en het bioaccumulatiepotentieel van {s}?"],
    fate: ["Wat is het milieu- en persistentiegedrag van {s}?"],
    bioaccum_toxicity: ["Wat zijn de bioaccumulatie- en toxiciteitseffecten van {s}?"],
    toxicity: ["Wat zijn de toxische effecten van {s}?"],
    bioaccum: ["Wat is het bioaccumulatiepotentieel van {s}?"],
    risk: ["Wat is het milieurisico van {s}?"],
    knowledge_gap: ["Wat is bekend over de milieueffecten van {s}?"],
    regulation: ["Welke milieunormen en wetgeving gelden voor {s}?"],
    occurrence: ["Waar komt {s} voor in het milieu?"],
    general: ["Welke kernfeiten zijn bekend over {s}?"],
    assumptions: ["Welke aannames kenmerkten {h} in {s}?"],
    development: ["Hoe heeft {s} zich in opeenvolgende fasen ontwikkeld?"],
    design: ["Welke experimentele aanpak kenmerkte {h} in {s}?"],
    field: ["Welke veldmethoden zijn gebruikt om {h} in {s} te bestuderen?"],
    criticism: ["Welke kritiek is geuit op {h} in {s}?"],
    limitations: ["Welke beperkingen blijven bestaan in onderzoek naar {h} in {s}?"],
    evidence: ["Welk bewijs is voortgekomen uit {h} in {s}?"],
    modeling: ["Hoe zijn modellen gebruikt om {h} in {s} te onderzoeken?"],
    outlook: ["Wat is de huidige status en toekomst van {h} in {s}?"],
    provisions: ["Welke verplichtingen legt {s} op?"],
    exception: ["Onder welke voorwaarden kunnen uitzonderingen worden toegestaan onder {s}?"],
    fisheries: ["Hoe gelden de maatregelen van {s} voor visserijactiviteiten?"],
    precautionary: ["Welk voorzorgsbeginsel geldt onder {s}?"],
    measures: ["Welke instandhoudings- en beheersmaatregelen schrijft {s} voor?"],
    matters: ["Welke aangelegenheden vallen onder de maatregelen van {s}?"],
    heading_general: ["Wat is de betekenis van {h} in {s}?", "Wat karakteriseert {h} in {s}?", "Welke kernfeiten zijn bekend over {h} in {s}?"],
  },
  fr: {
    definition: ["Qu'est-ce que {s} ?"],
    term: ["Qu'est-ce que {s} ?"],
    lead_definition: ["Qu'est-ce que {s} ?"],
    lead_significance: ["Quelle est l'importance de {s} ?"],
    lead_evidence: ["Quelles preuves étayent la compréhension actuelle de {s} ?"],
    production_knowledge: ["Quel est l'état de la production et des connaissances sur les effets environnementaux de {s} ?"],
    production_release: ["Quels sont les schémas de production, d'utilisation et de rejet environnemental de {s} ?"],
    production_use: ["Quels sont les schémas de production et d'utilisation de {s} ?"],
    fate_bioaccum: ["Quel est le devenir environnemental, la persistance et le potentiel de bioaccumulation de {s} ?"],
    fate: ["Quel est le devenir environnemental et la persistance de {s} ?"],
    bioaccum_toxicity: ["Quels sont les effets de bioaccumulation et de toxicité de {s} ?"],
    toxicity: ["Quels sont les effets toxiques de {s} ?"],
    bioaccum: ["Quel est le potentiel de bioaccumulation de {s} ?"],
    risk: ["Quel est le risque environnemental de {s} ?"],
    knowledge_gap: ["Que sait-on des effets environnementaux de {s} ?"],
    regulation: ["Quelles normes et réglementations environnementales s'appliquent à {s} ?"],
    occurrence: ["Où {s} est-il présent dans l'environnement ?"],
    general: ["Quels sont les faits clés connus sur {s} ?"],
    assumptions: ["Quelles hypothèses caractérisaient {h} dans {s} ?"],
    development: ["Comment {s} s'est-il développé en phases successives ?"],
    design: ["Quelle approche expérimentale caractérisait {h} dans {s} ?"],
    field: ["Quelles approches de terrain ont été utilisées pour étudier {h} dans {s} ?"],
    criticism: ["Quelles critiques ont été formulées à l'égard de {h} dans {s} ?"],
    limitations: ["Quelles limites demeurent dans la recherche sur {h} dans {s} ?"],
    evidence: ["Quelles preuves ont émergé de {h} dans {s} ?"],
    modeling: ["Comment les modèles ont-ils été utilisés pour examiner {h} dans {s} ?"],
    outlook: ["Quel est l'état actuel et les perspectives de {h} dans {s} ?"],
    provisions: ["Quelles obligations {s} établit-il ?"],
    exception: ["À quelles conditions des exceptions peuvent-elles être accordées dans le cadre de {s} ?"],
    fisheries: ["Comment les mesures de {s} s'appliquent-elles aux activités de pêche ?"],
    precautionary: ["Quel principe de précaution s'applique dans le cadre de {s} ?"],
    measures: ["Quelles mesures de conservation et de gestion {s} prescrit-il ?"],
    matters: ["Quelles questions les mesures de {s} couvrent-elles ?"],
    heading_general: ["Quelle est l'importance de {h} dans {s} ?", "Quelles sont les caractéristiques de {h} dans {s} ?", "Quels faits clés sont connus sur {h} dans {s} ?"],
  },
  zh: {
    definition: ["什么是{s}？"],
    term: ["什么是{s}？"],
    lead_definition: ["什么是{s}？"],
    lead_significance: ["{s}有什么重要意义？", "为什么{s}很重要？"],
    lead_evidence: ["现有证据如何解释{s}？", "关于{s}的现有证据说明了什么？"],
    production_knowledge: ["{s}的生产现状与环境效应研究进展如何？"],
    production_release: ["{s}的生产、使用和环境释放情况如何？"],
    production_use: ["{s}的生产和使用情况如何？"],
    fate_bioaccum: ["{s}的环境归趋、持久性和生物累积潜力如何？"],
    fate: ["{s}的环境归趋和持久性如何？"],
    bioaccum_toxicity: ["{s}的生物累积和毒性效应如何？"],
    toxicity: ["{s}有哪些毒性效应？"],
    bioaccum: ["{s}的生物累积潜力如何？"],
    risk: ["{s}的环境风险如何？"],
    knowledge_gap: ["关于{s}的环境效应目前已知什么？"],
    regulation: ["{s}适用哪些环境标准和法规？"],
    occurrence: ["{s}在环境中分布在哪里？"],
    general: ["关于{s}有哪些关键事实？", "{s}的主要特点是什么？"],
    assumptions: ["{s}中关于{h}有哪些假设？"],
    development: ["{s}经历了哪些发展阶段？"],
    design: ["{s}中研究{h}采用了什么实验设计？"],
    field: ["{s}中研究{h}采用了哪些野外方法？"],
    criticism: ["{s}中针对{h}有哪些批评或局限？"],
    limitations: ["{s}中关于{h}还有哪些未解决的问题？"],
    evidence: ["{s}中关于{h}的证据表明了什么？"],
    modeling: ["{s}中如何利用模型研究{h}？"],
    outlook: ["{s}中{h}的现状和未来展望如何？"],
    provisions: ["{s}规定了哪些义务？"],
    exception: ["在{s}下什么情况下可以授予例外？"],
    fisheries: ["{s}的措施如何适用于渔业活动？"],
    precautionary: ["{s}适用什么预防原则？"],
    measures: ["{s}规定了哪些养护和管理措施？"],
    matters: ["{s}的措施涵盖哪些事项？"],
    heading_general: ["{s}中的{h}有什么重要意义？", "{s}中的{h}有什么特点？", "关于{s}中的{h}有哪些关键事实？"],
  },
};

const FALLBACK = {
  en: ["What is the significance of {s}?", "What is {s}?"],
  nl: ["Wat is de betekenis van {s}?", "Wat is {s}?"],
  fr: ["Quelle est l'importance de {s} ?", "Qu'est-ce que {s} ?"],
  zh: ["{s}有什么重要意义？", "什么是{s}？"],
};

const LEAD_EVIDENCE_RE =
  /\b(?:evidence|synthes\w*|suggest\w*|observ\w*|stud(?:y|ies)|data|indicate\w*|confirm\w*|show\w*|demonstrat\w*|aanwijzing\w*|bewijs|synthese|suggest\w*|waarnem\w*|studie|onderzoek|data|wijst|toont|preuve\w*|synth[eè]se|sugg[eè]re|observ\w*|[eé]tude\w*|donn[eé]es|indique|montre)\b/i;
const LEAD_DEFINITION_RE =
  /\b(?:is|are|was|were|refers to|is een|is een|est un|est une|désigne|betekent)\b/i;

// Category regexes for chemical / environmental paragraphs.
const RE_CHEM_PRODUCTION = /\b(?:production|produced|manufactur\w*|productie|geproduceerd|product|produit|fabriqu\w*)\b/i;
const RE_CHEM_USE = /\b(?:used?|use|uses|application|toepassing\w*|gebruik|toegepast|utilisation|utilis[eé]|application|interm[eé]diaire|intermediate|tonnes|volumes)\b/i;
const RE_CHEM_RELEASE = /\b(?:released?|enter(?:s)? the environment|emission|discharge|entry pathway|vrijkom\w*|komt in het milieu|emissie|lozing|rejet\w*|entre dans l'environnement|[eé]mission)\b/i;
const RE_CHEM_FATE = /\b(?:evaporat\w*|degrad\w*|persist\w*|half-life|solubil\w*|volatil\w*|adsorb\w*|biodegrad\w*|photodegrad\w*|sediment\w*|verdampt|afbraak|persistent|halfwaardetijd|oplosbaar|vluchtig|adsorbeer\w*|biologisch afbreekbaar|sediment|s[eé]diment)\b/i;
const RE_CHEM_TOX = /\b(?:toxic\w*|lethal|mortality|acute|dose|toxisch|dodelijk|sterfte|acuut|dosis|toxique|l[eé]tal|mortalit[eé]|aigu|dose)\b/i;
const RE_CHEM_BIOACCUM = /\b(?:bioaccumul\w*|biomagnif\w*|bioaccumulatie|biomagnificatie|bioaccumulation|biomagnification)\b/i;
const RE_CHEM_RISK = /\b(?:risk|exposure|negligible|monitoring|attention|risico|blootstelling|verwaarloos\w*|monitoring|aandacht|risque|exposition|n[eé]gligeable|surveillance)\b/i;
const RE_CHEM_KNOWLEDGE = /\b(?:limited knowledge|little information|no data|unknown|beperkte kennis|weinig informatie|onbekend|onzeker|connaissances limit[eé]es|peu d'informations|inconnu|incertain)\b/i;
const RE_CHEM_REGULATION = /\b(?:standards?|legislation|regulation|normen|wetgeving|regelgeving|normes|l[eé]gislation|r[eé]glementation|OSPAR|water framework|kaderrichtlijn|directive-cadre|priority substances|prioritaire stoffen|substances prioritaires|included in the)\b/i;
const RE_CHEM_OCCURRENCE = /\b(?:found in|distribution|habitat|occurs? in|present in|komt voor|gevonden|verspreiding|aanwezig|pr[eé]sent|trouv[eé]|r[eé]partition)\b/i;

function classifyChemical(text) {
  const t = String(text || "");
  const prod = RE_CHEM_PRODUCTION.test(t);
  const use = RE_CHEM_USE.test(t);
  const release = RE_CHEM_RELEASE.test(t);
  const fate = RE_CHEM_FATE.test(t);
  const tox = RE_CHEM_TOX.test(t);
  const bio = RE_CHEM_BIOACCUM.test(t);
  const risk = RE_CHEM_RISK.test(t);
  const knowledge = RE_CHEM_KNOWLEDGE.test(t);
  const regulation = RE_CHEM_REGULATION.test(t);
  const occurrence = RE_CHEM_OCCURRENCE.test(t);
  if (risk) return "risk";
  if (regulation) return "regulation";
  if (prod && knowledge) return "production_knowledge";
  if (tox && bio) return "bioaccum_toxicity";
  if (tox) return "toxicity";
  if (prod && release) return "production_release";
  if (prod || use) return "production_use";
  if (fate && bio) return "fate_bioaccum";
  if (fate) return "fate";
  if (knowledge) return "knowledge_gap";
  if (bio) return "bioaccum";
  if (occurrence) return "occurrence";
  return "general";
}

const RE_REVIEW_ASSUMPTIONS = /\b(?:central thesis|assum\w*|view|paradigm|guided|thesis|centrale these|veronderstel\w*|visie|paradigma|th[eè]se centrale|hypoth[eè]se|vision|paradigme)\b/i;
const RE_REVIEW_CRITICISM = /\b(?:critics?|criticis\w*|lack of realism|questionable|criticized|criticised|kritiek|critici|gebrek aan realisme|discutabel|critique|critiques|manque de r[eé]alisme|contestable)\b/i;
const RE_REVIEW_OUTLOOK = /\b(?:currently in its infancy|current status|future outlook|future research|future challenge|challenges? remain|infancy|herald|momenteel in de kinderschoenen|toekomst|uitdaging|perspectief|actuellement \u00e0 ses d[eé]buts|avenir|d[eé]fi|perspective)\b/i;
const RE_REVIEW_DEVELOPMENT = /\b(?:phases?|developed|history|trend|evolution|first influential paper|since|fase\w*|ontwikkel\w*|geschiedenis|evolutie|phase\w*|d[eé]velopp\w*|augmentation|histoire|tendance|[eé]volution)\b/i;
const RE_REVIEW_STRONG_EVIDENCE = /\b(?:synthes(?:is|es)?\s+of\s+(?:the\s+)?(?:available\s+)?evidence|available\s+evidence|evidence\s+suggest\w*|evidence\s+show\w*|positive\s+effect\s+on\s+ecosystem|synthese\s+van\s+(?:de\s+)?(?:beschikbare\s+)?bewijs|synth[eè]se\s+des?\s+preuves)\b/i;
const RE_REVIEW_LIMITATIONS = /\b(?:still not clear|remains? unclear|not clear whether|insufficient|restricts?|alternative interpretation|not shown|uncertain|limitations?|nog niet duidelijk|onduidelijk|onvoldoende|beperkt|alternatieve interpretatie|onzeker|pas encore clair|incertain|insuffisant|interpr[eé]tation alternative)\b/i;
const RE_REVIEW_MODELING = /\b(?:model(?:l)?ing|models?|simulat\w*|scenario|predict|model|simul\w*|scenario|voorspel|mod[eè]le|simul\w*|sc[eé]nario|pr[eé]di)\b/i;
const RE_REVIEW_FIELD = /\b(?:in-situ|in situ|field experiment|field stud\w*|mesocosm\w*|mesh-bag|species addition|species removal|veldproef|veldstudie|veldonderzoek|soorttoevoeging|soortverwijdering|exp[eé]rience de terrain|[eé]tude de terrain|ajout d'esp[eè]ce|retrait d'esp[eè]ce)\b/i;
const RE_REVIEW_EVIDENCE = /\b(?:synthes\w*|evidence|suggest\w*|positive effect|data|found|show\w*|indicate\w*|bewijs|synthese|waarnem\w*|studie|onderzoek|data|wijst|toont|preuve\w*|synth[eè]se|sugg[eè]re|donn[eé]es|indique|montre)\b/i;
const RE_REVIEW_DESIGN = /\b(?:experiment\w*|laboratory|manipulat\w*|controlled condition|assemblage|diversity gradient|laboratorium|manipul\w*|gecontroleerde omstandigheden|assemblage|laboratoire|m[eé]socosme|manipul\w*|conditions contr[oô]l[eé]es)\b/i;

function classifyReview(text) {
  const t = String(text || "");
  if (RE_REVIEW_CRITICISM.test(t)) return "criticism";
  if (RE_REVIEW_ASSUMPTIONS.test(t)) return "assumptions";
  if (RE_REVIEW_OUTLOOK.test(t)) return "outlook";
  if (RE_REVIEW_DEVELOPMENT.test(t)) return "development";
  if (RE_REVIEW_STRONG_EVIDENCE.test(t)) return "evidence";
  if (RE_REVIEW_LIMITATIONS.test(t)) return "limitations";
  if (RE_REVIEW_FIELD.test(t)) return "field";
  if (RE_REVIEW_MODELING.test(t)) return "modeling";
  if (RE_REVIEW_EVIDENCE.test(t)) return "evidence";
  if (RE_REVIEW_DESIGN.test(t)) return "design";
  return "general";
}

const PROVISION_RULES = [
  ["precautionary", /\b(?:precautionary principle|voorzorgsbeginsel|principe de pr[eé]caution)\b/i],
  ["exception", /\b(?:exception|uitzondering|d[eé]rogation)\b/i],
  ["fisheries", /\b(?:fisher(?:y|ies)|fishing|visserij|p[eê]che)\b/i],
  ["measures", /\b(?:Annex\s*\d|measures prescribed|maatregelen|mesures)\b/i],
  ["matters", /\b(?:following matters|volgende aangelegenheden|questions suivantes|points suivants|adoption and enforcement)\b/i],
  ["provisions", /\b(?:Parties shall|shall take|shall prohibit|Party may|Partijen|les Parties|doivent)\b/i],
  ["general", /.*/],
];

function questionLanguageFor(docLang, questionLanguage) {
  if (questionLanguage === "en" || questionLanguage === "nl" || questionLanguage === "fr") return questionLanguage;
  return TEMPLATES[docLang] ? docLang : "en";
}

function normalizeTitleSubject(title) {
  let t = String(title || "").trim();
  t = t.replace(/^(?:a|an|the)\s+(?:review|overview|introduction|study|guide|summary|analysis)\s+of\s+/i, "");
  t = t.replace(/^(?:review|overview|introduction|study|guide|summary|analysis)\s+of\s+/i, "");
  t = t.replace(/^(?:definitions?|glossary|terminology)\s+of\s+/i, "");
  t = t.replace(/^definition of\s+/i, "");
  return t.trim() || String(title || "").trim();
}

function normalizeHeadingTopic(heading) {
  let t = String(heading || "").trim();
  t = t.replace(/^(?:phase|fase|stage)\s*\d+\s*[-–—:\s]+/i, "");
  t = t.replace(/\s+/g, " ").trim();
  if (/^[A-Z][a-z]/.test(t)) t = t[0].toLowerCase() + t.slice(1);
  if (/^(?:inclusion|incorporation|emergence|development|evolution|application|role|importance|effect|impact)\b/i.test(t)) {
    t = "the " + t;
  }
  return t;
}

function headingTypeOf(heading) {
  const h = String(heading || "").trim();
  if (/\?$/.test(h)) return "question";
  if (/^(?:provisions?|agreement|accord|overeenkomst)\b/i.test(h)) return "provisions";
  if (/\b(?:standards?|legislation|regulation|normen|wetgeving|regelgeving|normes|l[eé]gislation|r[eé]glementation)\b/i.test(h)) return "standards";
  if (/^(?:phase|fase|stage)\b/i.test(h)) return "phase";
  if (/^(?:introduction|introductie|inleiding|introduction g[eé]n[eé]rale)$/i.test(h)) return "introduction";
  if (/^(?:notes?|note|remarks?|comments?|additional information|further information|overview|summary|background|general|description|details|other information)$/i.test(h)) return "generic";
  return "topic";
}

const CHEM_TITLE_RE = /(?:^[0-9]|[0-9],[0-9]|\b(?:acid|ester|ether|phenol|oxide|amine|amide|chloro\w*|bromo\w*|fluoro\w*|nitrate|sulfate|hydroxide|carbonate|alkane|alkene|benzene|toluene|diphenyl|isocyanate|triazole|phosphat\w*|silane|glycol|butyl)\b)/i;
const CHEM_HEADING_RE = /(?:environmental standards|legislation|production and use|environmental fate|toxicity|bioaccumulation|risk assessment)/i;

function detectDomain(title, heading) {
  const h = String(heading || "").toLowerCase();
  const t = String(title || "").toLowerCase();
  if (/provision|agreement|accord|overeenkomst/.test(h)) return "provisions";
  if (/biodiversity|ecosystem|ecology|paradigm|evolution|phase/.test(t + " " + h)) return "review";
  if (CHEM_HEADING_RE.test(h) || CHEM_TITLE_RE.test(String(title || ""))) return "chemical";
  return "general";
}

function classifyLead(text) {
  const t = String(text || "");
  if (LEAD_EVIDENCE_RE.test(t)) return "lead_evidence";
  if (LEAD_DEFINITION_RE.test(t)) return "lead_definition";
  return "lead_significance";
}

function classifyByRules(text, rules) {
  for (const [name, re] of rules) if (re.test(text)) return name;
  return "general";
}

function classifyParagraph(text, { kind, title, heading, headingType, domain } = {}) {
  const t = String(text || "");
  if (kind === "lead" || headingType === "introduction") return classifyLead(t);
  if (headingType === "provisions") return classifyByRules(t, PROVISION_RULES);
  if (headingType === "standards") return "regulation";
  if (domain === "review" || headingType === "phase") return classifyReview(t);
  if (domain === "chemical") return classifyChemical(t);
  return "general";
}

function hasPredicate(text) {
  return /\b(?:is|are|was|were|has|have|had|can|may|must|shall|will|would|should|include|included|contain|contained|produce|produced|use|used|enter|enters|release|released|found|show|shows|indicate|suggest|provide|provides|cause|causes|occur|occurs|become|becomes|remain|remains|is een|bevat|bevatten|wordt|worden|kan|moet|zal|heeft|hebben|est|sont|contient|peut|doit|sera|inclut|pr[eé]sente)\b/i.test(
    String(text || "")
  );
}

function isTransitionParagraph(text) {
  const t = String(text || "").trim();
  if (!t) return true;
  return /^(?:this\s+(?:article|page|section|chapter|passage|review)|the\s+following|in\s+the\s+following|for\s+more\s+information|further\s+details|see\s+also|related\s+articles?|the\s+present\s+(?:article|study)|in\s+this\s+(?:article|section|chapter|review))\b/i.test(
    t
  );
}

function buildCandidates({ language, kind, category, subject, headingTopic, term, questionHeading }) {
  const lang = TEMPLATES[language] ? language : "en";
  const bags = TEMPLATES[lang] || TEMPLATES.en;
  let names = [];
  if (kind === "definition") names = bags.definition || bags.term;
  else if (kind === "term") names = bags.term || bags.definition;
  else if (kind === "question") names = [String(questionHeading || "")];
  else names = bags[category] || bags[category === "heading_general" ? "heading_general" : "general"] || [];
  const vals = [];
  for (const tpl of Array.isArray(names) ? names : [names]) {
    if (!tpl) continue;
    let s = String(tpl).replace(/\{s\}/g, subject || "").replace(/\{h\}/g, headingTopic || subject || "");
    s = s.replace(/\s+/g, " ").trim();
    if (s) vals.push(s);
  }
  return vals;
}

function normalizeQ(q) {
  return String(q || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[?.!]+$/g, "")
    .trim();
}

/**
 * Pick the first unused candidate that passes the format gate and question/answer
 * leakage gate.  If an entry has more paragraphs than variants, append a small
 * paragraph part marker so no paragraph is dropped.
 */
function pickQuestion(spec, used, answer) {
  const usedSet = used || new Set();
  const allowed = [spec.title, spec.subject, spec.heading, spec.headingTopic, spec.term].filter(Boolean);
  const candidates = buildCandidates(spec);
  const fallbacks = (FALLBACK[spec.language] || FALLBACK.en).map((tpl) =>
    String(tpl).replace(/\{s\}/g, spec.subject || "").replace(/\{h\}/g, spec.headingTopic || spec.subject || "")
  );
  const all = candidates.concat(fallbacks);
  for (const q of all) {
    if (!q) continue;
    if (usedSet.has(normalizeQ(q))) continue;
    const f = formatQuestion(q);
    const l = leakage(q, answer, allowed);
    if (f.ok && l.ok) {
      usedSet.add(normalizeQ(q));
      return q;
    }
  }
  // Last resort: preserve one QA per paragraph with a non-source part marker.
  for (const q of all) {
    if (!q) continue;
    const f = formatQuestion(q);
    if (!f.ok) continue;
    const base = normalizeQ(q);
    let n = 2;
    while (usedSet.has(normalizeQ(`${q} (part ${n})`))) n++;
    const candidate = `${q} (part ${n})`;
    if (leakage(candidate, answer, allowed).ok) {
      usedSet.add(normalizeQ(candidate));
      return candidate;
    }
  }
  return "";
}

module.exports = {
  TEMPLATES,
  questionLanguageFor,
  normalizeTitleSubject,
  normalizeHeadingTopic,
  headingTypeOf,
  detectDomain,
  classifyParagraph,
  classifyLead,
  classifyChemical,
  classifyReview,
  hasPredicate,
  isTransitionParagraph,
  buildCandidates,
  pickQuestion,
  normalizeQ,
};

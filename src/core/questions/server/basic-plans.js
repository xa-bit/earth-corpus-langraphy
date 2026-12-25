"use strict";

/**
 * 基础问题计划（Basic batch，外部验证方案的正式化）：
 * 对单个知识点按「概念槽」确定性判定基础问数量——
 *   1. 概念槽 = keyEntities ∪ keyProcesses 中，作为完整短语逐字出现在 accepted
 *      知识点 proposition 和 source context 中的锚点；只做大小写/空白/破折号归一，
 *      不允许用词级重合拼出原文没有的术语（例如 random turbulent fluctuations +
 *      single eddy ≠ turbulent eddies）；
 *   2. 配额 = clamp(槽数, 0, 3)：百科式基础问一问一概念，超过 3 个即开始
 *      侵入细节层，与"基础"定位冲突；没有可溯源概念时不出 Basic plan（绝不使用
 *      实际不存在的 "core claim" 伪概念兜底）；
 *   3. 生成侧仍有强制 grounding 校验，LLM 不得改写/新增概念。
 * 一个概念槽 = 一个 basic plan（planId: bas::<nodeId>#<i>），保持「一计划一问」架构。
 */

const { isConceptGrounded } = require("./grounding");

const MAX_BASIC_PER_POINT = 3;
const SLOT_WORD_HIT_RATIO = 0.6;
const GENERIC_WORDS = new Set([
  // 泛指普通词：不足以构成独立科学基础问（用户回归审查点名：wind/coast/ice 等）
  "ocean", "oceans", "earth", "fluid", "water", "sea", "parcel", "element",
  "wind", "winds", "coast", "coasts", "coastal", "ice", "current", "currents", "surface",
  "hemisphere", "northern hemisphere", "southern hemisphere", "latitude", "depth", "layer",
  "bottom", "top", "surface current", "sea surface", "flow", "flows", "motion", "movement",
]);
const STOPWORDS = new Set([
  "of", "the", "in", "on", "a", "an", "and", "or", "to", "for", "with", "by", "from", "per", "is", "are",
]);

/** 概念槽判定：只返回完整短语在 proposition 与原文中均有依据的锚点。 */
function conceptSlotsOf(node) {
  const anchors = [...((node && node.keyEntities) || []), ...((node && node.keyProcesses) || [])];
  const slots = [];
  const genericFallback = [];
  const seen = new Set();
  for (const aRaw of anchors) {
    const a = String(aRaw || "").trim();
    if (!a) continue;
    const key = a.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const words = key.split(/[\s-]+/).filter((w) => !STOPWORDS.has(w));
    if (!words.length) continue;
    if (words.length === 1 && GENERIC_WORDS.has(words[0])) {
      genericFallback.push(a);
      continue;
    }
    if (!isConceptGrounded(node, a)) continue;
    slots.push(a);
  }
  return { slots, genericFallback };
}

/**
 * 基础问计划构建：每个已溯源概念槽一个计划；没有可溯源概念时返回空数组。
 * @returns {Array<{slotIdx: number, concept: string}>}
 */
function buildBasicQuestionPlans(node) {
  const { slots } = conceptSlotsOf(node);
  return slots.slice(0, MAX_BASIC_PER_POINT).map((concept, i) => ({ slotIdx: i + 1, concept }));
}

module.exports = {
  MAX_BASIC_PER_POINT,
  SLOT_WORD_HIT_RATIO,
  GENERIC_WORDS,
  STOPWORDS,
  conceptSlotsOf,
  buildBasicQuestionPlans,
};

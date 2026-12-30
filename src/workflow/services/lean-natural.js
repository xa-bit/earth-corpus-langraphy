"use strict";

/**
 * Canonical identity for joining Lean natural-language reviews onto questions
 * and block small-chains in Local Stage Preview.
 *
 * questionId alone is NOT safe: regenerated rounds can reuse ids for different
 * text, and the isolated pilot has different ch15 text from main v5. The hash is
 * over the public math content, so a review only shows on the exact item it was
 * generated for.
 */
const crypto = require("crypto");

const str = (v) => String(v == null ? "" : v);
const sortObj = (v) => {
  if (Array.isArray(v)) return v.map(sortObj);
  if (v && typeof v === "object") return Object.keys(v).sort().reduce((o, k) => { o[k] = sortObj(v[k]); return o; }, {});
  return v;
};
const hash = (v) => crypto.createHash("sha1").update(JSON.stringify(sortObj(v))).digest("hex");

function questionKey(q) {
  return {
    kind: q.kind || q.assessmentKind || q.questionType || "",
    text: str(q.question || q.statement || q.stem || q.content || "").replace(/\s+/g, " ").trim(),
    options: (Array.isArray(q.options) ? q.options : []).map((o) => [str(o && o.label), str(o && o.text).replace(/\s+/g, " ").trim()]),
    key: q.correctOptions != null ? q.correctOptions : q.correctOption != null ? q.correctOption : q.expectedAnswer !== undefined ? q.expectedAnswer : null,
    rationale: str(q.rationale || "").replace(/\s+/g, " ").trim(),
  };
}
function questionHash(q) { return hash(questionKey(q)); }

function smallChainKey(small) {
  const s = small && typeof small === "object" ? small : {};
  return {
    chainTitle: str(s.chainTitle || "").trim(), problem: str(s.problem || "").trim(),
    steps: (Array.isArray(s.steps) ? s.steps : []).map((x) => str(x).trim()),
    result: str(s.result || "").trim(), conditions: (Array.isArray(s.conditions) ? s.conditions : []).map((x) => str(x).trim()),
  };
}
function smallChainHash(small) { return hash(smallChainKey(small)); }

const DEFECT_ZH = {
  missing_premise: "前提条件遗漏", overclaim_derivation: "推导/结论说过头", unsupported_claim: "缺少依据的断言",
  unverified_math: "仍使用未验证公式", key_not_unique: "答案不唯一", key_correction: "答案键需修正",
  inconsistent_option: "选项与答案键不一致", wrong_key: "答案键有误", wrong_expression: "表达式写错",
  unverified_equation: "引用未验证公式", other: "其他提示",
};
function defectTypeZh(t) { return DEFECT_ZH[t] || t || "提示"; }

function equationLabel(eq) { return `(${eq})`; }

/**
 * Build the Chinese natural-language "Lean verified" panel content for one
 * question, strictly from the gate record + natural-language equation cards.
 * No Lean source code, theorem names or tactic text is included.
 */
function composeQuestionNaturalLanguage({ gate, item, equationNl = {} }) {
  const status = gate.status || "error";
  const used = (gate.usedVerified || []).filter(Boolean);
  const unv = (gate.usedUnverified || []).filter(Boolean);
  const points = used.map((eq) => {
    const nl = equationNl[eq] || null;
    return {
      equation: eq,
      statement: nl?.statement_nl || `公式 ${equationLabel(eq)}（由 textbook-lean kernel 验证）`,
      preconditions: nl?.preconditions_nl || [],
      scope: nl?.scope_nl || "",
    };
  });
  const dtypes = [...new Set((gate.defects || []).map((d) => d.type || "other"))];
  const minorOnly = (gate.defects || []).every((d) => (d.severity || "material") === "minor");
  let headline = "Lean 数学核验";
  let nl = "";
  const usedShort = used.length > 4 ? `${used.slice(0, 4).map(equationLabel).join("、")} 等 ${used.length} 条` : used.map(equationLabel).join("、");
  if (status === "pass") {
    headline = "Lean 已验证本题数学组分";
    nl = `本题用到的 ${used.length || 0} 条数学结论已由 textbook-lean 的 Lean kernel 核验（逐条见下方）。` +
      (eqNlSentence(points) ? `关键结论：${eqNlSentence(points)}。` : "") +
      `核对结果：题目对公式的表述、前提条件与推导方向与已验证结果一致。` +
      (dtypes.length ? `另有非阻断提示：${dtypes.map(defectTypeZh).join("、")}；不影响本题主体数学结论，可人工过目。` : "");
  } else if (status === "pass_with_gaps") {
    headline = "Lean 已验证部分数学组分（仍有覆盖缺口）";
    nl = `本题已由 Lean 核验的部分：${usedShort || "无"}。` +
      (eqNlSentence(points) ? `关键结论：${eqNlSentence(points)}。` : "") +
      `但下列内容仍不在 kernel-verified 范围内：${unv.join("、") || "未指明的公式"}。` +
      `这些部分不能视为 Lean 已保证，需在 textbook-lean 补形式化，或改写题目只依赖已验公式。` +
      (dtypes.filter((t) => t !== "unverified_math").length ? `另有提示：${dtypes.filter((t) => t !== "unverified_math").map(defectTypeZh).join("、")}。` : "");
  } else if (status === "needs_lean_formalization") {
    headline = "Lean 尚未覆盖本题核心数学组分";
    nl = `本题的核心数学组分依赖尚未在 textbook-lean 中完成 kernel 验证的公式：${unv.join("、") || "未指明的公式"}。` +
      (used.length ? `虽然已验部分 ${usedShort} 与题目一致，但不足以覆盖本题的关键数学结论。` : "") +
      `因此本题目前不能视为 Lean 已验证；应先补形式化，或改写为只依赖已验证公式。`;
  } else if (status === "fail") {
    headline = "Lean 门禁发现数学问题";
    const reasons = (gate.defects || []).map((d) => `${defectTypeZh(d.type)}：${d.description || ""}`).join("；");
    nl = `Lean 数学门禁发现本题存在实质问题${used.length ? `（涉及 ${used.map(equationLabel).join("、")}）` : ""}：${reasons || gate.reason || "详见审核记录"}。` +
      (gate.suggested_fix ? `建议：${gate.suggested_fix}` : "");
  } else {
    headline = "Lean 核验未完成";
    nl = `本题的 Lean 核验调用未成功（${gate.error || "调用失败"}）；在重跑成功前不能视为已通过。`;
  }
  return {
    itemHash: questionHash(item), questionId: gate.questionId || item.questionId || "",
    status, headline, natural_language: nl,
    verified_points: points, not_verified: unv,
    audit_reason: gate.reason || "", defect_types: dtypes, defect_types_zh: dtypes.map(defectTypeZh),
    minor_only_defects: dtypes.length ? minorOnly : null,
    generatedAt: new Date().toISOString(),
  };
}

function eqNlSentence(points) {
  return points.slice(0, 3).map((p) => `${equationLabel(p.equation)} ${p.statement.replace(/[。.]$/, "")}`).join("；") + (points.length > 3 ? " 等" : "");
}

module.exports = { questionKey, questionHash, smallChainKey, smallChainHash, composeQuestionNaturalLanguage, defectTypeZh, equationLabel };

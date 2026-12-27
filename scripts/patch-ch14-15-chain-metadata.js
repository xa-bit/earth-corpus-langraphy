#!/usr/bin/env node
"use strict";
// One-off, auditable metadata patch for Chapter 14–15 section chains after the
// prior-round audit (docs/chapter15-prior-wrong-answer-audit.md).
// Only chain metadata is repaired; reasoning steps/results are left untouched.
const fs = require("fs");
const path = require("path");
const { readJsonl, writeJsonlAtomic, readJson, writeJson } = require("../src/workflow/services/store");

const ROOT = path.resolve(process.argv[2] || "/Users/xsc/d/try/book");
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const dir = path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN);
const file = path.join(dir, "section-logic.jsonl");
const rows = readJsonl(file);
const now = new Date().toISOString();
const addCond = (c, s) => { c.conditions = Array.isArray(c.conditions) ? c.conditions : []; if (!c.conditions.some((x) => String(x).includes(s.slice(0, 24)))) c.conditions.push(s); };

let patched = 0;
for (const row of rows) {
  const c = row.chain || {};
  if (row.sectionKey === "15.1") {
    addCond(c, "Boussinesq 近似：$\\rho=\\rho_0+\\rho'(x,z)$，$|\\rho'|\\ll\\rho_0$，参考密度 $\\rho_0$ 为常数且 $\\rho_0>0$；采用 $f$ 平面、$f>0$（北半球）。");
    row.chain = c; row.metadataPatchedAt = now; patched++;
  } else if (row.sectionKey === "15.2") {
    addCond(c, "$f$ 平面、$f>0$（北半球）；势涡关系 $(f+\\partial v/\\partial x)/h=f/H$ 仅在有流体的轻层区域 $h>0$（即 $x\\le d$）成立，$x>d$ 为干区 $h=0$；初始态 $u=v=0$、$x<0$ 时 $h=H$、$x>0$ 时 $h=0$。");
    row.chain = c; row.metadataPatchedAt = now; patched++;
  } else if (row.sectionKey === "15.3") {
    c.quickCheck = "量纲检查：$g'H^2R$ 的量纲为 $\\mathrm{m^4\\,s^{-2}}$；乘以 $\\rho_0$（$\\mathrm{kg\\,m^{-3}}$）得 $\\mathrm{kg\\,m\\,s^{-2}}=\\mathrm{N}=\\mathrm{J\\,m^{-1}}$，与单位长度能量一致。$E=\\frac{\\rho_0}{2}\\int[g'h^2+h(u^2+v^2)]\\,dx$ 的量纲同样为 $\\mathrm{kg\\,m\\,s^{-2}}$（单位长度能量）。且 $\\Delta KE/\\Delta PE=(1/12)/(1/4)=1/3$，与文中“三分之一”相符。";
    c.dimensionalChecks = [
      { quantity: "R", formula: "\\sqrt{g'H}/f", dimension: "m" },
      { quantity: "\\Delta PE", formula: "\\frac{1}{4}g'H^2R", dimension: "m^4\\,s^{-2}（乘以 \\rho_0 后为 kg\\,m\\,s^{-2} = J/m）" },
      { quantity: "\\rho_0\\Delta PE", formula: "\\frac{1}{4}\\rho_0 g'H^2R", dimension: "kg\\,m\\,s^{-2}（单位长度能量）" },
      { quantity: "E", formula: "\\frac{\\rho_0}{2}\\int [g'h^2+h(u^2+v^2)]\\,dx", dimension: "kg\\,m\\,s^{-2}（单位长度能量）" },
    ];
    addCond(c, "能量收支针对无耗散（理想）模型：初始态 $u=v=0$、$x<0$ 时 $h=H$、$x>0$ 时 $h=0$，调整后 $\\Delta PE=\\frac14g'H^2R$、$\\Delta KE=\\frac1{12}g'H^2R$；波动可向无穷远辐射能量。");
    row.chain = c; row.metadataPatchedAt = now; patched++;
  } else if (row.sectionKey === "15.4") {
    addCond(c, "有限振幅解析解要求初始静止（$u=v=0$）且风应力均匀作用于整个上层；$f$ 平面、$f>0$（北半球），约化重力/Boussinesq 近似与常数参考密度 $\\rho_0$。");
    row.chain = c; row.metadataPatchedAt = now; patched++;
  } else if (row.sectionKey === "15.6") {
    c.quickCheck = "量纲检查：$\\alpha=L/(TF)$，其中 $L/T$ 为速度、$F$ 为网格生成函数 $f$ 的典型变化幅度（量纲同 $f$），故 $[\\alpha]=\\mathrm{m\\,s^{-1}}\\,[f]^{-1}$。式 (15.58) 中 $\\Delta t\\,\\alpha\\,|f_{i+1}-f_i|$ 的量纲为 $\\mathrm{s}\\cdot(\\mathrm{m\\,s^{-1}}\\,[f]^{-1})\\cdot[f]=\\mathrm{m}$，与 $x$ 的长度量纲一致，式 (15.57) 与 (15.58) 自洽。";
    c.dimensionalChecks = [
      { quantity: "\\alpha", formula: "\\alpha=\\frac{L}{TF}", dimension: "m\\,s^{-1}\\,[f]^{-1} = L\\,T^{-1}[f]^{-1}" },
      { quantity: "\\Delta t\\,\\alpha\\,|f_{i+1}-f_i|", formula: "\\Delta t\\,\\alpha\\,|f_{i+1}-f_i|", dimension: "s\\cdot(m\\,s^{-1}[f]^{-1})\\cdot[f]=m（长度）" },
      { quantity: "u_d", formula: "u_d=\\frac{\\partial x}{\\partial t}", dimension: "m\\,s^{-1}" },
      { quantity: "\\partial x/\\partial\\xi", formula: "\\frac{\\partial x}{\\partial\\xi}", dimension: "m（当 \\Delta\\xi=1 时即网格间距）" },
      { quantity: "\\hat q", formula: "\\hat q=\\left(u-\\frac{\\partial x}{\\partial t}\\right)c-\\mathcal{A}\\frac{\\partial c}{\\partial x}", dimension: "[c]\\,m\\,s^{-1}" },
    ];
    row.chain = c; row.metadataPatchedAt = now; patched++;
  }
}
writeJsonlAtomic(file, rows);
// Keep per-chunk mirror files in sync where they exist.
for (const row of rows.filter((r) => r.metadataPatchedAt)) {
  const f = path.join(dir, "section-logic", `${String(row.chunkId).replace(/[^A-Za-z0-9._:-]/g, "_")}.json`);
  if (fs.existsSync(f)) { const obj = readJson(f, null); if (obj && obj.chain) { obj.chain = row.chain; obj.metadataPatchedAt = now; writeJson(f, obj); } }
}
console.log(`patched ${patched} chains; total ${rows.length}`);

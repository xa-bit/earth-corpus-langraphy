#!/usr/bin/env node
"use strict";

/**
 * Repair the public-contract gaps found in the ch4 block 02 review:
 *  - Base1 + its derived items: idempotence is not mean-field extraction, so
 *    public stems now state mean fields are fixed and may be pulled out:
 *    <u v'> = <u><v'> (and the v term).
 *  - Base2 + derived items: state idempotence/mean-field extraction, the
 *    general product-average rule for all velocity-component pairs,
 *    incompressibility, rho0 != 0, differentiability, and the physical names of
 *    f, f_*, rho0, nu in the public text.
 *  - Block logic 4.1#2: add incompressibility to small_chain.conditions and
 *    mention it (plus extraction and smoothness) in the steps; recompute
 *    deterministic leanCoverageWarnings.
 *
 * Updates section-questions.jsonl, mirror JSON, step07 answers, step08 thinking,
 * and block-logic.jsonl. No LLM call. Cache invalidation: block-logic/block-qa-set
 * prompts changed in the same change, so old generation caches are ignored.
 */
const fs = require("fs");
const path = require("path");
const { readJson, readJsonl, writeJson, writeJsonlAtomic, safeFilename } = require("../src/workflow/services/store");
const L = require("../src/workflow/services/lean-knowledge");

const RUN = "section-chunks-review-v1";
const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const shop = path.join(ROOT, BOOK, "earth corpus graphy-section-review");
const step4 = path.join(shop, "step 04-knowledge-questions", RUN);
const questionsFile = path.join(step4, "section-questions.jsonl");
const answersFile = path.join(shop, "step 07-answer", RUN, "answers.jsonl");
const thinkingFile = path.join(shop, "step 08-thinking", RUN, "thinking.jsonl");
const blockLogicFile = path.join(step4, "block-logic.jsonl");
const qid = (s) => `${BOOK}::c30::qb2::${s}`;

const BASE1_Q = String.raw`For a turbulent velocity field decomposed as $u=\langle u\rangle+u'$ and $v=\langle v\rangle+v'$, with the averaging operator linear, idempotent on mean fields ($\langle\langle u\rangle\rangle=\langle u\rangle$), leaving mean fields fixed and able to pull them out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$), and satisfying $\langle u'\rangle=\langle v'\rangle=0$, derive the identity for $\langle uv\rangle$ and explain why the average of a product is not generally the product of the averages.`;
const BASE1_OLD_MEAN = String.raw`mean fields invariant under averaging and pullable out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$)`;
const BASE1_MEAN_PULL = String.raw`mean fields invariant under averaging and pullable out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$)`;
const BASE2_Q = String.raw`Starting from the $x$-momentum equation in flux form for velocity components $u,v,w$ and pressure $p$, $\partial u/\partial t+\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z+f_*w-fv=-(1/\rho_0)\partial p/\partial x+\nu\nabla^2 u$, where $f$ is the Coriolis parameter, $f_*$ the reciprocal Coriolis parameter, $\rho_0\neq0$ the constant reference density, and $\nu$ the kinematic viscosity, assume the flow is incompressible, the velocity and pressure fields are sufficiently differentiable, and Reynolds averaging is linear, idempotent on mean fields ($\langle\langle u\rangle\rangle=\langle u\rangle$), commutes with time and space derivatives, and leaves mean fields fixed so they may be pulled out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$); assume also that the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ holds for every pair of velocity components and that $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$. The constants $f$, $f_*$, $\rho_0\neq0$, and $\nu$ are independent of the averaging variable. Derive the averaged equation (4.3) and then, using the product-average rule, obtain the expanded mean equation (4.4) with the three fluctuation-correlation terms on the right-hand side.`;
const BASE2_PREFIX = String.raw`For incompressible flow with linear, idempotent averaging ($\langle\langle u\rangle\rangle=\langle u\rangle$) that commutes with time and space derivatives and lets mean fields be pulled out of averages ($\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$, and $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$), constants $f$ (Coriolis parameter), $f_*$ (reciprocal Coriolis parameter), $\rho_0\neq0$ (constant reference density) and $\nu$ (kinematic viscosity) independent of the averaging variable, Reynolds decomposition with zero-mean fluctuations ($\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$), the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for all velocity-component pairs, and sufficiently differentiable fields,`;
const BASE2_PREV_PREFIX = String.raw`For incompressible flow with linear, idempotent averaging that commutes with time and space derivatives and lets mean fields be pulled out of averages, constants $f$ (Coriolis parameter), $f_*$ (reciprocal Coriolis parameter), $\rho_0\neq0$ (constant reference density) and $\nu$ (kinematic viscosity) independent of the averaging variable, Reynolds decomposition with zero-mean fluctuations ($\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$), the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for all velocity-component pairs, and sufficiently differentiable fields,`;
const BASE2_OLD_PREFIXES = [
  BASE2_PREV_PREFIX,
  String.raw`For incompressible flow with linear averaging that commutes with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$,`,
  String.raw`For incompressible flow with linear averaging commuting with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with zero-mean fluctuations,`,
  String.raw`For incompressible flow with linear averaging commuting with time and space derivatives, constant $f$, $f_*$, $\rho_0\neq0$ and $\nu$, and Reynolds decomposition with $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$,`,
];
const BASE1_ASSUMPTIONS = [
  String.raw`Reynolds decomposition $u=\langle u\rangle+u'$, $v=\langle v\rangle+v'$ with $\langle u'\rangle=\langle v'\rangle=0$.`,
  String.raw`The averaging operator is linear: $\langle af+bg\rangle=a\langle f\rangle+b\langle g\rangle$ for deterministic factors $a,b$.`,
  String.raw`Mean fields are fixed under averaging and may be pulled out of averages: $\langle\langle u\rangle\langle v\rangle\rangle=\langle u\rangle\langle v\rangle$, $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$, and $\langle\langle v\rangle u'\rangle=\langle v\rangle\langle u'\rangle$.`,
  String.raw`The average is taken over rapid turbulent fluctuations with an averaging interval long enough for statistical significance and short enough to retain the slow evolution of the mean flow.`,
];
const BASE2_ASSUMPTIONS = [
  String.raw`Incompressible flow, so $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$ and the advective terms can be written in flux-divergence form $\partial(uu)/\partial x+\partial(vu)/\partial y+\partial(wu)/\partial z$.`,
  String.raw`Reynolds decomposition for all three velocity components with $\langle u'\rangle=\langle v'\rangle=\langle w'\rangle=0$, and the product-average rule $\langle ab\rangle=\langle a\rangle\langle b\rangle+\langle a'b'\rangle$ for every pair of velocity components.`,
  String.raw`The averaging operator is linear, idempotent on mean fields, commutes with time and space derivatives, and leaves mean fields fixed so they may be pulled out of averages: $\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$.`,
  String.raw`The coefficients $f$ (Coriolis parameter), $f_*$ (reciprocal Coriolis parameter), $\rho_0\neq0$ (constant reference density), and $\nu$ (kinematic viscosity) are constants independent of the averaging variable.`,
  String.raw`The mean and fluctuating velocity fields are sufficiently differentiable for the displayed derivatives to exist.`,
  String.raw`Averaging is over rapid turbulent fluctuations with an interval long enough for statistical significance and short enough to retain slow mean evolution.`,
];

function setPublic(item, text) {
  if (item.kind === "trueFalse") {
    item.statement = text;
    item.question = `Determine whether the following statement is true or false: ${text}`;
    if (item.assessmentMeta) item.assessmentMeta.statement = text;
    return;
  }
  item.question = text;
  if ("stem" in item) item.stem = text;
  if (item.assessmentMeta && "stem" in item.assessmentMeta) item.assessmentMeta.stem = text;
  if (item.assessmentMeta && "statement" in item.assessmentMeta) item.assessmentMeta.statement = text;
}

function main() {
  const questions = readJsonl(questionsFile);
  const byId = new Map(questions.map((q) => [q.questionId, q]));
  const must = (s) => { const q = byId.get(qid(s)); if (!q) throw new Error(`missing ${qid(s)}`); return q; };
  const base1 = must("base1");
  setPublic(base1, BASE1_Q);
  base1.assumptions = BASE1_ASSUMPTIONS.slice();
  for (const s of ["base1::trap", "base1::tf", "base1::sc", "base1::mc"]) {
    const q = must(s);
    const old = String(q.kind === "trueFalse" ? q.statement : q.question);
    let next = old;
    if (old.includes(BASE1_OLD_MEAN)) next = old.replace(BASE1_OLD_MEAN, BASE1_MEAN_PULL);
    else if (old.includes("mean fields invariant under averaging")) next = old.replace("mean fields invariant under averaging", BASE1_MEAN_PULL);
    else if (!old.includes("pullable out of averages")) throw new Error(`${s}: base1 mean phrase not found`);
    setPublic(q, next);
    q.assumptions = BASE1_ASSUMPTIONS.slice();
  }
  const base2 = must("base2");
  setPublic(base2, BASE2_Q);
  base2.assumptions = BASE2_ASSUMPTIONS.slice();
  for (const s of ["base2::trap", "base2::tf", "base2::sc", "base2::mc"]) {
    const q = must(s);
    const old = String(q.kind === "trueFalse" ? q.statement : q.question);
    let next = old;
    if (!old.startsWith(BASE2_PREFIX)) {
      for (const pre of BASE2_OLD_PREFIXES) {
        if (next.startsWith(pre)) { next = BASE2_PREFIX + next.slice(pre.length); break; }
      }
      if (next === old) throw new Error(`${s}: base2 prefix not replaced (${old.slice(0, 100)})`);
    }
    setPublic(q, next);
    q.assumptions = BASE2_ASSUMPTIONS.slice();
  }
  writeJsonlAtomic(questionsFile, questions);
  // Mirror the c30 chunk JSON.
  const chunkId = base1.chunkId;
  const mirrorFile = path.join(step4, "section-questions", `${safeFilename(chunkId)}.json`);
  const mirror = readJson(mirrorFile, null);
  if (mirror && Array.isArray(mirror.items)) {
    mirror.items = mirror.items.map((q) => byId.get(q.questionId) || q);
    writeJson(mirrorFile, mirror);
  }
  // Mirror trap public text into answers/thinking rows.
  for (const [file, fields] of [[answersFile, ["question"]], [thinkingFile, ["question"]]]) {
    const rows = readJsonl(file);
    let changed = 0;
    for (const r of rows) {
      const q = byId.get(r.questionId);
      if (!q || !r.questionId.includes("::c30::qb2::") || !r.questionId.endsWith("::trap")) continue;
      r.question = q.question;
      changed++;
    }
    writeJsonlAtomic(file, rows);
    console.log(`${path.basename(file)}: ${changed} trap row(s) updated`);
  }

  // Block logic: add incompressibility and make extraction/smoothness explicit in steps.
  const blockRows = readJsonl(blockLogicFile);
  const b = blockRows.find((r) => r.sectionKey === "4.1" && r.blockIndex === 2);
  if (!b) throw new Error("block logic 4.1#2 missing");
  const sc = b.smallChain;
  const incompressibility = String.raw`流场不可压缩：$\partial\langle u\rangle/\partial x+\partial\langle v\rangle/\partial y+\partial\langle w\rangle/\partial z=0$（等价于 $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$，且平均与空间导数可交换），使 $x$ 动量方程的对流项可写成通量散度形式。`;
  if (!sc.conditions.some((c) => /不可压|incompress/i.test(c))) {
    sc.conditions.splice(3, 0, incompressibility);
  }
  if (!sc.steps[0].includes("提出")) {
    sc.steps[0] += String.raw` 其中均值的平均不变性还用于把平均场从与脉动量的乘积中提出：$\langle\langle u\rangle v'\rangle=\langle u\rangle\langle v'\rangle$（以及 $v$ 的对应项）。`;
  }
  if (!sc.steps[1].includes("不可压缩")) {
    sc.steps[1] = sc.steps[1].replace("对 $x$ 动量方程逐项取平均，利用", "在流场不可压缩、相关场足够光滑且平均与时间/空间导数可交换的前提下，对 $x$ 动量方程逐项取平均，利用");
  }
  if (!sc.steps[1].includes("不可压缩")) throw new Error("could not mention incompressibility in step 1");
  b.leanCoverageWarnings = L.leanCoverageWarnings(sc, b.leanRequirements);
  writeJsonlAtomic(blockLogicFile, blockRows);
  console.log("block 4.1#2 leanCoverageWarnings:", JSON.stringify(b.leanCoverageWarnings));
  console.log("conditions:", b.smallChain.conditions.length, "steps:", b.smallChain.steps.length);
  console.log("updated questions:", questions.filter((q) => q.sectionKey === "4.1" && q.blockIndex === 2 && q.generationType === "chapter14-15-block-qa-round").length);
}

main();

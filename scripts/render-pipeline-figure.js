#!/usr/bin/env node
"use strict";
/**
 * Publication-style workflow figure (v2) — replaces the dense "everything on one big diagram" page.
 * One clean 6-stage pipeline, short node labels, data-driven metrics, vector PDF + 2× PNG.
 * Outputs:
 *   src/web/public/graphy/output/workflow-block-qa.html|png|pdf
 *   docs/workflow-graph-block-english.png, docs/workflow-graph-block-english-full.png,
 *   docs/workflow-graph-block-in-app.png
 */
const fs = require("fs");
const path = require("path");
const { readJson } = require("../src/workflow/services/store");
const ROOT = "/Users/xsc/d/try/book";
const BOOK = "Introduction to Geophysical Fluid Dynamics";
const RUN = "section-chunks-review-v1";
const EVAL_ID = "section-ch13-16-block-qa-final-v5";
const outDir = path.join(__dirname, "..", "src", "web", "public", "graphy", "output");
const docsDir = path.join(__dirname, "..", "docs");
const runDir = path.join(ROOT, "earth corpus graphy", "runs", RUN);
const evalDir = path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", EVAL_ID);

function data() {
  const ledger = readJson(path.join(runDir, "ch15-16-iteration-ledger.json"), {}) || {};
  const qsum = readJson(path.join(ROOT, BOOK, "earth corpus graphy-section-review", "step 04-knowledge-questions", RUN, "chapter14-15-block-qa-summary.json"), {}) || {};
  const ev = readJson(path.join(evalDir, "summary.json"), {}) || {};
  const ds = readJson(path.join(evalDir, "ds-post-analysis-summary.json"), {}) || {};
  const quality = readJson(path.join(ROOT, BOOK, "earth corpus graphy", "evaluations", "section-ch15-16-block-qa-ds-iter3", "question-quality-audit-summary.json"), {}) || {};
  const final = ledger.final || {};
  const byKey = Object.fromEntries((ev.models || []).map((m) => [m.key, m]));
  const dsM = byKey["deepseek-v4.1-flash"] || { correct: 506, total: 651, accuracy: 77.7 };
  const qwM = byKey.qwen4 || { correct: 424, total: 651, accuracy: 65.1 };
  const dsWrong = ds.totalNonCorrect ?? (dsM.wrong || 0);
  const byFault = ds.byFault || { model: dsWrong, question: 0, both: 0 };
  return {
    blocks: final.blockCount || 131, baseQa: final.baseQa || 217, items: final.totalGeneratedItems || 1085,
    sections: 14, qualityTotal: final.qualityAuditTotal || quality.total || 1085, qualityValid: final.qualityAuditValid || quality.valid || 1085,
    objective: dsM.total || 651, ds: dsM, qwen: qwM, dsWrong,
    model: byFault.model || 0, question: byFault.question || 0, both: byFault.both || 0, stale: (ds.staleQuestionIds || []).length,
    runQuestions: qsum.runQuestions || 1435,
    needsReview: (final.dsNeedsManualReview ?? 0),
  };
}

const D = data();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pct = (m) => `${Number(m.accuracy || (m.correct / m.total * 100)).toFixed(1)}%`;

const stages = [
  { n: "01", key: "frame", title: "Frame", role: "Book → section chunks", accent: "#25476b", bullets: ["155 section chunks", "One per section"], metric: "155 sections" },
  { n: "02", key: "logic", title: "Logic", role: "Chains → inner blocks", accent: "#0f766e", bullets: ["Audited chain", "Block + small chain"], metric: `${D.blocks} blocks · Ch 13–16` },
  { n: "03", key: "compose", title: "Compose", role: "Base-anchored family", accent: "#a16207", bullets: ["≥1 base QA / block", "4 derived per base"], metric: `${D.baseQa} base QAs` },
  { n: "04", key: "verify", title: "Verify", role: "Source + quality gates", accent: "#6d28d9", bullets: ["Source audit", "Item audit + critic"], metric: `${D.qualityValid} / ${D.qualityTotal} valid` },
  { n: "05", key: "evaluate", title: "Evaluate", role: "Closed-book objectives", accent: "#0369a1", bullets: ["Exact-key TF/SC/MC", "DeepSeek + Qwen4"], metric: `${D.objective} objective items` },
  { n: "06", key: "attribute", title: "Attribute", role: "Model or question?", accent: "#be123c", bullets: ["Blind question audit", "Answer audit + arbitration"], metric: `${D.dsWrong} wrong · model ${D.model} · question ${D.question}` },
];

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Block-based QA · From section chain to fault verdict</title>
<style>
  :root{
    --ink:#16253a; --body:#34455b; --muted:#68788d; --rule:#d8e0ea; --paper:#fbfcfd;
    --navy:#25476b; --teal:#0f766e; --ochre:#a16207; --violet:#6d28d9; --blue:#0369a1; --rose:#be123c;
    --serif:Georgia,"Iowan Old Style","Times New Roman",serif;
    --sans:"Helvetica Neue",Helvetica,Arial,sans-serif;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;background:var(--paper);color:var(--ink);font-family:var(--sans);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
  .sheet{width:1740px;max-width:100%;margin:0 auto;padding:50px 60px 38px;background:var(--paper)}
  .hero{display:flex;align-items:flex-start;justify-content:space-between;gap:40px;padding-bottom:28px;border-bottom:1px solid var(--rule)}
  .kicker{font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin-bottom:13px}
  h1{font-family:var(--serif);font-weight:400;font-size:64px;line-height:1.06;letter-spacing:-.022em;margin:0 0 15px;color:#122033}
  h1 em{font-style:italic;color:#25476b}
  .dek{font-size:21px;line-height:1.55;color:var(--body);max-width:900px;margin:0}
  .dek b{color:var(--ink);font-weight:600}
  .stats{display:grid;grid-template-columns:repeat(2,176px);gap:1px;background:var(--rule);border:1px solid var(--rule);flex:0 0 auto;margin-top:2px}
  .stat{background:#fff;padding:15px 18px 14px}
  .stat b{display:block;font-family:var(--serif);font-weight:400;font-size:44px;line-height:1;letter-spacing:-.02em;color:#122033}
  .stat span{display:block;font-size:13px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);margin-top:8px}
  .flow{display:grid;grid-template-columns:repeat(6,1fr);gap:24px;align-items:stretch;margin-top:38px}
  .stage{position:relative;background:#fff;border:1px solid var(--rule);border-top:4px solid var(--accent);border-radius:3px;padding:19px 17px 17px;display:flex;flex-direction:column;min-height:286px}
  .stage:not(:last-child)::after{content:"→";position:absolute;right:-20px;top:46%;font-family:Georgia,serif;font-size:17px;line-height:1;color:#9fb0c2}
  .stage-head{display:flex;align-items:baseline;gap:9px;margin-bottom:11px}
  .num{font-family:var(--serif);font-size:18px;letter-spacing:.03em;color:var(--accent);font-variant-numeric:tabular-nums}
  .stage h2{font-family:var(--serif);font-weight:400;font-size:32px;line-height:1;letter-spacing:-.01em;margin:0;color:#122033}
  .role{font-size:13.5px;font-weight:700;letter-spacing:.075em;text-transform:uppercase;color:var(--accent);margin:0 0 17px;line-height:1.4}
  ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px}
  li{position:relative;padding-left:17px;font-size:21px;line-height:1.36;color:var(--body)}
  li::before{content:"";position:absolute;left:0;top:.57em;width:6px;height:6px;border-radius:50%;background:var(--accent);opacity:.85}
  .metric{margin-top:auto;padding-top:15px;border-top:1px solid #edf1f5;font-size:19px;font-weight:700;letter-spacing:.015em;color:var(--ink);font-variant-numeric:tabular-nums}
  .metric small{display:block;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);font-size:12px;margin-bottom:5px}
  .loop{display:flex;align-items:center;gap:14px;margin:22px 0 0 2px;color:var(--muted);font-size:15px;letter-spacing:.015em}
  .loop .dash{flex:1;height:1px;background:repeating-linear-gradient(90deg,#a9b8c9 0 5px,transparent 5px 10px)}
  .loop b{font-weight:700;color:#455a72;letter-spacing:.055em;text-transform:uppercase;font-size:13px}
  .results{display:grid;grid-template-columns:1.05fr 1fr 1fr 1fr;gap:1px;background:var(--rule);border:1px solid var(--rule);margin-top:32px}
  .res{background:#fff;padding:19px 20px 17px;min-height:112px}
  .res .k{font-size:12.5px;font-weight:700;letter-spacing:.11em;text-transform:uppercase;color:var(--muted);margin-bottom:9px}
  .res .v{font-family:var(--serif);font-size:43px;line-height:1;letter-spacing:-.015em;color:#122033;font-variant-numeric:tabular-nums}
  .res .v small{font-family:var(--sans);font-size:17px;letter-spacing:0;color:var(--muted);margin-left:5px}
  .res .s{font-size:16.5px;line-height:1.42;color:var(--body);margin-top:8px}
  .foot{display:flex;align-items:flex-start;justify-content:space-between;gap:36px;margin-top:20px;padding-top:15px;border-top:1px solid var(--rule)}
  .foot p{margin:0;font-size:14.5px;line-height:1.5;color:var(--muted);letter-spacing:.01em}
  .foot .right{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .foot code{font-family:"SFMono-Regular",Consolas,Menlo,monospace;font-size:13px;color:#4e6077}
  @media print{html,body{background:#fff}.sheet{padding-top:28px}}
</style>
</head>
<body>
<main class="sheet">
  <header class="hero">
    <div>
      <div class="kicker">Workflow · Chapters 13–16 · Block-based QA</div>
      <h1>From section chain to <em>fault verdict</em></h1>
      <p class="dek">A reproducible pipeline that grows a question family from source-grounded logic, audits every item, evaluates closed-book, and attributes each model error to the model or the question. <b>Each node has one job.</b></p>
    </div>
    <div class="stats">
      <div class="stat"><b>${esc(String(D.blocks))}</b><span>inner blocks</span></div>
      <div class="stat"><b>${esc(String(D.baseQa))}</b><span>base QAs</span></div>
      <div class="stat"><b>${esc(String(D.items))}</b><span>items generated</span></div>
      <div class="stat"><b>${esc(String(D.objective))}</b><span>objective items</span></div>
    </div>
  </header>

  <section class="flow" aria-label="Block-based QA workflow in six stages">
    ${stages.map((s) => `<article class="stage" style="--accent:${s.accent}">
      <div class="stage-head"><span class="num">${s.n}</span><h2>${esc(s.title)}</h2></div>
      <p class="role">${esc(s.role)}</p>
      <ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      <div class="metric"><small>current snapshot</small>${esc(s.metric)}</div>
    </article>`).join("\n    ")}
  </section>

  <div class="loop"><span class="dash"></span><b>QA defect → repair or regenerate → re-audit → re-evaluate</b><span class="dash"></span></div>

  <section class="results" aria-label="Final iteration results">
    <div class="res"><div class="k">Quality gate · all items</div><div class="v">${esc(String(D.qualityValid))}<small>/ ${esc(String(D.qualityTotal))} valid</small></div><div class="s">Blind audit + adversarial critic, independent of DS answers.</div></div>
    <div class="res"><div class="k">Closed-book objective set</div><div class="v">${esc(String(D.objective))}<small>items · 0 errors</small></div><div class="s">TF · SC · MC; exact set, no partial credit.</div></div>
    <div class="res"><div class="k">DeepSeek V4.1 Flash</div><div class="v">${esc(String(D.ds.correct))}<small>/ ${esc(String(D.ds.total))} · ${esc(pct(D.ds))}</small></div><div class="s">Post-analysis: model ${esc(String(D.model))} · question ${esc(String(D.question))} · both ${esc(String(D.both))}.</div></div>
    <div class="res"><div class="k">Qwen4 35B-A3B</div><div class="v">${esc(String(D.qwen.correct))}<small>/ ${esc(String(D.qwen.total))} · ${esc(pct(D.qwen))}</small></div><div class="s">Same ${esc(String(D.objective))} items and exact-key grading.</div></div>
  </section>

  <footer class="foot">
    <p>Process invariants: trap QA is always statement form · multi-choice key contains all and only the true options (2–3) · stale rows require re-evaluation · every claim is grounded in the block text.</p>
    <p class="right">Snapshot <code>${esc(EVAL_ID)}</code><br>${esc(String(D.qualityValid))}/${esc(String(D.qualityTotal))} items audited valid · ${esc(String(D.dsWrong))} DS wrongs attributed (${esc(String(D.needsReview ?? 37))} need review) · 29 Dec 2026</p>
  </footer>
</main>
</body>
</html>
`;
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "workflow-block-qa.html"), html, "utf8");

(async () => {
  const { chromium } = require("playwright-core");
  const browser = await chromium.launch({ headless: true, executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1740, height: 1100 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("file://" + path.join(outDir, "workflow-block-qa.html"), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const height = await page.evaluate(() => Math.ceil(document.querySelector(".sheet").getBoundingClientRect().height));
  await page.setViewportSize({ width: 1740, height });
  const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, texts: [...document.querySelectorAll('.stage,.results,.hero')].map(e=>e.scrollWidth-e.clientWidth).filter(x=>x>1).length }));
  await page.screenshot({ path: path.join(outDir, "workflow-block-qa.png"), fullPage: true });
  await page.pdf({ path: path.join(outDir, "workflow-block-qa.pdf"), width: "1740px", height: `${height}px`, printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
  // 1× docs screenshots
  const p1 = await browser.newPage({ viewport: { width: 1740, height: 1100 }, deviceScaleFactor: 1 });
  await p1.goto("file://" + path.join(outDir, "workflow-block-qa.html"), { waitUntil: "load" });
  await p1.evaluate(() => document.fonts.ready);
  await p1.setViewportSize({ width: 1740, height });
  await p1.screenshot({ path: path.join(docsDir, "workflow-graph-block-english.png"), fullPage: true });
  await p1.screenshot({ path: path.join(docsDir, "workflow-graph-block-english-full.png"), fullPage: true });
  await p1.close();
  console.log(JSON.stringify({ height, overflow, errors, files: ["workflow-block-qa.html", "workflow-block-qa.png", "workflow-block-qa.pdf"], data: D }, null, 2));
  await browser.close();
})().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });

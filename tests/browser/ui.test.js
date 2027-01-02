"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { startMockLlmServer } = require("../workflow/helpers/mock-llm-server");
const { createWebServer } = require("../../src/web/server/index");
const { createWorkflowService } = require("../../src/workflow/service/workflow-service");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const CHROME =
  process.env.CHROME_PATH ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].find((file) => fs.existsSync(file));

function createOneBookWorkspace(root) {
  const inputDir = path.join(root, "inputs");
  const outputRoot = path.join(root, "try");
  fs.mkdirSync(inputDir, { recursive: true });
  fs.mkdirSync(path.join(outputRoot, "One Book"), { recursive: true });
  const input = path.join(inputDir, "One Book.md");
  fs.writeFileSync(
    input,
    "# One Book\n\n## Chapter 1: Ocean Heat\n\nSolar radiation heats the ocean surface. Longwave radiation, sensible heat flux and latent heat flux cool the surface. Wind-driven mixing redistributes heat in the upper ocean. A representative relation is $T_s = T_0 e^{-z/H}$.\n",
    "utf8"
  );
  return { inputFiles: [input], outputRoot };
}

async function api(base, url, opts = {}) {
  const res = await fetch(base + url, {
    method: opts.method || "GET",
    headers: { "content-type": "application/json" },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) throw new Error(`${url} -> ${res.status}: ${JSON.stringify(body)}`);
  return body;
}

test("browser: dashboard, config save, graph, preview, run monitor, overview and statistics", async (t) => {
  if (!CHROME) {
    t.skip("Chrome/Chromium is not available for browser tests");
    return;
  }
  let chromium;
  try {
    chromium = require("playwright-core").chromium;
  } catch {
    t.skip("playwright-core is not installed");
    return;
  }
  const mock = await startMockLlmServer();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-browser-"));
  const dataDir = path.join(root, "data");
  fs.mkdirSync(dataDir, { recursive: true });
  const ws = createOneBookWorkspace(root);
  const envBefore = process.env.ECL_DATA_DIR;
  const promptSyncBefore = process.env.LANGSMITH_PROMPT_SYNC;
  process.env.LANGSMITH_PROMPT_SYNC = "off";
  const service = createWorkflowService({ dataDir });
  const { server } = createWebServer({
    webSettings: {
      host: "127.0.0.1",
      port: 0,
      token: "",
      maxBodyBytes: 1048576,
      allowedRoots: [root],
      repoRoot: PIPELINE_ROOT,
      loopback: true,
      help: false,
    },
    service,
    dataDir,
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  t.after(async () => {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
    await mock.close();
    fs.rmSync(root, { recursive: true, force: true });
    if (envBefore === undefined) delete process.env.ECL_DATA_DIR;
    else process.env.ECL_DATA_DIR = envBefore;
    if (promptSyncBefore === undefined) delete process.env.LANGSMITH_PROMPT_SYNC;
    else process.env.LANGSMITH_PROMPT_SYNC = promptSyncBefore;
  });

  await api(base, "/api/models", {
    method: "POST",
    body: {
      key: "mock",
      name: "Mock model",
      endpoint: mock.url,
      modelId: "mock-model",
      apiKey: "mock",
      contextWindow: 128000,
      maxOutputTokens: 4096,
      default: true,
    },
  });
  const roles = await api(base, "/api/model-assignments");
  await api(base, "/api/model-assignments", {
    method: "PUT",
    body: { assignments: Object.fromEntries(roles.roles.map((role) => [role, "mock"])) },
  });
  await api(base, "/api/config", {
    method: "PUT",
    body: { input: ws.inputFiles, outputRoot: ws.outputRoot, logicFirst: { enabled: false }, run: { maxConcurrency: 4 } },
  });

  browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".sidebar");
  await page.waitForFunction(() => document.querySelector("#content") && document.querySelector("#content").innerText.includes("Dashboard"));

  assert.ok((await page.locator(".nav a").count()) >= 20);
  const expandedSidebar = await page.locator(".sidebar").boundingBox();
  await page.click("#sidebarToggle");
  assert.ok(await page.locator(".shell").evaluate((el) => el.classList.contains("sidebar-collapsed")));
  const collapsedSidebar = await page.locator(".sidebar").boundingBox();
  assert.ok(expandedSidebar.width - collapsedSidebar.width > 100);
  await page.click("#sidebarToggle");
  assert.ok(!(await page.locator(".shell").evaluate((el) => el.classList.contains("sidebar-collapsed"))));

  // Navigating away while a slow async page action is pending must not write
  // into detached DOM or show "Cannot set properties of null" as an error.
  await page.route("**/api/inputs/scan", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await page.click('a[href="#/config/input"]');
  await page.waitForSelector("#scanInputs");
  const scanRequest = page.waitForRequest((request) => request.url().endsWith("/api/inputs/scan"));
  await page.click("#scanInputs");
  await scanRequest;
  await page.click('a[href="#/dashboard"]');
  await page.waitForTimeout(800);
  assert.equal(await page.locator(".toast.error").count(), 0);
  await page.unroute("**/api/inputs/scan");

  await page.click('a[href="#/config/chunk"]');
  await page.waitForSelector("#chunkTarget");
  await page.fill("#chunkTarget", "3100");
  await page.click("#saveChunk");
  await page.waitForTimeout(300);
  const saved = await api(base, "/api/config");
  assert.equal(saved.settings.chunk.targetChunkSize, 3100);

  await page.click('a[href="#/workflow/graph"]');
  await page.waitForSelector('iframe[title="Workflow Graph (graphy view)"]');
  await page.waitForFunction(() => {
    const frame = document.querySelector('iframe[title="Workflow Graph (graphy view)"]');
    return frame && frame.contentDocument && frame.contentDocument.body && frame.contentDocument.body.textContent.includes("Compact · Detailed Steps");
  }, null, { timeout: 30000 });
  const graphParts = await page.evaluate(() => {
    const root = document.querySelector('iframe[title="Workflow Graph (graphy view)"]')?.contentDocument;
    const compact = root?.querySelector('iframe[title="Compact workflow · detailed steps and arrows"]')?.contentDocument;
    const logic = root?.querySelector('iframe[title="Logic-chain-first single-question-family workflow"]')?.contentDocument || root?.querySelector('iframe[title*="Logic"]')?.contentDocument;
    return { root: root?.body?.innerText || "", compact: compact?.body?.innerText || "", logic: logic?.body?.innerText || "" };
  });
  assert.equal(/[\u4e00-\u9fff]/.test(graphParts.root), false, "Workflow Graph graphy selector page stays pure English");
  assert.equal(/[\u4e00-\u9fff]/.test(graphParts.compact), false, "default compact tab is English-only");
  assert.match(graphParts.compact, /Workflow Steps · Detailed Compact View/, "default compact tab shows the detailed steps diagram");
  assert.match(graphParts.logic, /Logic-chain-first single-question-family workflow/);
  await page.click('a[href="#/workflow/nodes"]');
  await page.waitForSelector("#nodeInfoList [data-node-info]");
  assert.equal(await page.locator("#nodeInfoList [data-node-info]").count(), 21);
  await page.click('[data-node-info="logicChunk"]');
  await page.waitForFunction(() => {
    const text = document.querySelector("#nodeInfoDetail")?.innerText || "";
    return text.includes("Source-grounded chunk narrative logic") && text.includes("chunk-logic-map") && text.includes("chunkLogic");
  });
  await page.click('a[href="#/workflow/logic-preview"]');
  await page.waitForSelector("#logicPreviewOutputRoot");
  await page.waitForFunction(() => document.querySelector("#content")?.innerText.includes("Logic Understanding"));
  await page.click('a[href="#/workflow/nodes"]');
  await page.waitForSelector('[data-node-info="logicChunk"]');
  await page.click('a[href="#/workflow/runtime-graph"]');
  await page.waitForSelector("#graphCanvas svg");
  assert.ok((await page.locator("g.graph-node").count()) >= 15);
  await page.click('[data-node-id="pairRelation"]');
  await page.waitForFunction(() => document.querySelector("#graphNodeDetail")?.innerText.includes("Relation and variable analysis"));

  await page.click('a[href="#/config/prompts"]');
  await page.waitForSelector("#syncPrompts");
  assert.equal(await page.locator("#syncPrompts").isDisabled(), true);
  assert.match(await page.locator("#content").innerText(), /LangSmith sync/);

  await page.click('a[href="#/config/models"]');
  await page.waitForSelector("[data-model-test]");
  assert.match(await page.locator("body").innerText(), /mock/);

  await page.click('a[href="#/workflow/preview"]');
  await page.waitForSelector("#startRun:not([disabled])", { timeout: 30000 });
  await page.click("#startRun");
  await page.waitForFunction(() => location.hash.startsWith("#/runs/"), null, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector("#content")?.innerText.includes("completed"), null, { timeout: 60000 });
  assert.ok((await page.locator("#logView").count()) === 1);
  assert.match(await page.locator("#content").innerText(), /Run Monitor|Run /);

  await page.click('a[href="#/workflow/graph"]');
  await page.waitForSelector('iframe[title="Workflow Graph (graphy view)"]');
  await page.click('a[href="#/workflow/runtime-graph"]');
  await page.waitForSelector("#graphModeInstance");
  await page.click("#graphModeInstance");
  await page.waitForSelector("g.instance-node", { timeout: 30000 });
  assert.ok((await page.locator("g.instance-node").count()) > 0);
  await page.locator("g.instance-node").first().click();
  await page.waitForFunction(() => {
    const text = document.querySelector("#graphNodeDetail")?.innerText || "";
    return text.includes("Incoming dependencies") && text.includes("Task payload");
  });

  await page.click('a[href="#/artifacts/overview"]');
  await page.waitForSelector("iframe.overview-frame", { timeout: 30000 });
  const hasMath = await page.$eval("iframe.overview-frame", (el) => el.srcdoc.includes("<math"));
  assert.equal(hasMath, true, "overview iframe should preserve rendered math");

  // /artifacts/questions is a legacy redirect to Model Eval's benchmark view;
  // the old nav link is gone, so navigate to the canonical route and assert the
  // benchmark view still renders in this (empty-eval) workspace.
  await page.evaluate(() => { location.hash = "#/workflow/eval/benchmark"; });
  await page.waitForSelector(".eval-benchmark", { timeout: 30000 });
  assert.match(await page.locator("#content").innerText(), /Question benchmark/);

  await page.click('a[href="#/workflow/local-preview"]');
  await page.waitForSelector("#localChunkPreviewFrame", { timeout: 30000 });
  const chunkFrame = page.frameLocator("#localChunkPreviewFrame");
  await chunkFrame.locator('[data-tab="within"]').waitFor({ timeout: 30000 });
  const stacked = chunkFrame.locator('[data-preview-layout="stacked"][data-preview-mode="within"]');
  await stacked.waitFor({ timeout: 30000 });
  assert.equal(await chunkFrame.locator('table.alignment-table').count(), 0, "preview uses vertical sections instead of left/right table columns");
  const sections = stacked.locator(".preview-section");
  const sectionCount = await sections.count();
  assert.ok(sectionCount > 0, "preview renders one section per knowledge/question group");
  const firstSection = sections.first();
  const firstState = await firstSection.evaluate((section) => {
    const source = section.querySelector(".source-piece");
    const panel = section.querySelector("[data-generated-panel]");
    const button = section.querySelector("[data-toggle-section]");
    const card = panel.querySelector(".knowledge-card, .question-card, .math-target-card");
    const sr = source.getBoundingClientRect();
    const br = button.getBoundingClientRect();
    const rr = section.getBoundingClientRect();
    return {
      rowKind: section.dataset.rowKind,
      sourceWidth: sr.width,
      sectionWidth: rr.width,
      sourceTop: sr.top,
      sourceBottom: sr.bottom,
      buttonTop: br.top,
      buttonLeft: br.left,
      buttonRight: br.right,
      sectionRight: rr.right,
      panelHidden: panel.hidden,
      panelDisplay: getComputedStyle(panel).display,
      ariaExpanded: button.getAttribute("aria-expanded"),
      buttonLabel: button.innerText.replace(/\s+/g, " ").trim(),
      sourceBg: getComputedStyle(source).backgroundColor,
      cardBg: card ? getComputedStyle(card).backgroundColor : null,
      sourceOverflowY: getComputedStyle(source.closest(".section-source-wrap")).overflowY,
    };
  });
  assert.ok(firstState.sourceWidth > firstState.sectionWidth * 0.75, "source spans the full section width, stacked above generated content");
  assert.equal(firstState.sourceOverflowY, "visible", "source does not scroll in its own column");
  assert.equal(firstState.panelHidden, true, "generated content is collapsed by default");
  assert.equal(firstState.panelDisplay, "none", "collapsed generated panel is not displayed");
  assert.equal(firstState.ariaExpanded, "false");
  assert.match(firstState.buttonLabel, /展开生成内容/);
  assert.ok(firstState.buttonTop >= firstState.sourceBottom - 2, "expand button sits below the source at the lower right of each section");
  assert.ok(firstState.buttonLeft > firstState.sectionWidth * 0.5, "expand button is anchored on the right side");
  const firstBg = firstState.sourceBg;
  const firstCardBg = firstState.cardBg;
  assert.match(firstBg, /^rgb\(/, "source keeps the alternating pastel highlight");
  if (firstCardBg) assert.equal(firstCardBg, firstBg, "source and its generated cards share the same highlight color");

  // Expanding one section reveals only that section's generated content.
  const toggle = firstSection.locator("[data-toggle-section]");
  await toggle.click();
  await chunkFrame.locator('[data-preview-mode="within"] .section-generated:not([hidden])').first().waitFor({ timeout: 5000 });
  const expandedState = await firstSection.evaluate((section) => {
    const source = section.querySelector(".source-piece");
    const panel = section.querySelector("[data-generated-panel]");
    const button = section.querySelector("[data-toggle-section]");
    const card = panel.querySelector(".knowledge-card, .question-card, .math-target-card");
    const sr = source.getBoundingClientRect();
    const cr = card ? card.getBoundingClientRect() : null;
    return {
      open: section.classList.contains("is-open"),
      panelHidden: panel.hidden,
      panelDisplay: getComputedStyle(panel).display,
      ariaExpanded: button.getAttribute("aria-expanded"),
      buttonLabel: button.innerText.replace(/\s+/g, " ").trim(),
      cardBelowSource: cr ? cr.top >= sr.bottom - 2 : true,
      cardLeft: cr ? cr.left : null,
      sourceLeft: sr.left,
    };
  });
  assert.equal(expandedState.open, true);
  assert.equal(expandedState.panelHidden, false);
  assert.notEqual(expandedState.panelDisplay, "none");
  assert.equal(expandedState.ariaExpanded, "true");
  assert.match(expandedState.buttonLabel, /收起生成内容/);
  assert.equal(expandedState.cardBelowSource, true, "expanded generated cards render below the source text");
  assert.equal(
    await chunkFrame.locator('[data-preview-mode="within"] .section-generated:not([hidden])').count(),
    1,
    "expanding one section leaves the other sections collapsed"
  );
  await toggle.click();
  await page.waitForTimeout(120);
  assert.equal(await firstSection.locator("[data-generated-panel]").isHidden(), true, "second click collapses the section again");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.match(await toggle.innerText(), /展开生成内容/);

  // Expand-all / collapse-all and alternating highlights.
  const expandAll = stacked.locator('[data-toggle-all="expand"]');
  await expandAll.click();
  await page.waitForTimeout(150);
  assert.equal(await stacked.locator(".section-generated:not([hidden])").count(), sectionCount, "expand all opens every section");
  assert.equal(await stacked.locator(".preview-section.is-open").count(), sectionCount);
  await stacked.locator('[data-toggle-all="collapse"]').click();
  await page.waitForTimeout(150);
  assert.equal(await stacked.locator(".section-generated:not([hidden])").count(), 0, "collapse all hides every generated panel");
  const sectionColors = await sections.evaluateAll((els) => els.slice(0, 3).map((el) => el.dataset.color).filter(Boolean));
  if (sectionColors.length >= 2) assert.notEqual(sectionColors[0], sectionColors[1], "adjacent highlighted sections alternate colors");

  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.waitForTimeout(180);
  const narrowLayout = await sections.first().evaluate((section) => {
    const source = section.querySelector(".source-piece").getBoundingClientRect();
    const button = section.querySelector("[data-toggle-section]").getBoundingClientRect();
    return { sourceWidth: source.width, buttonBottom: button.bottom, sectionWidth: section.getBoundingClientRect().width };
  });
  assert.ok(narrowLayout.sourceWidth > narrowLayout.sectionWidth * 0.72, "section stays readable as a single vertical column at 1280px");
  await page.setViewportSize({ width: 1500, height: 1000 });
  await page.waitForTimeout(150);
  assert.ok((await chunkFrame.locator("math").count()) > 0, "chunk source formulas should be compiled to MathML");
  const previewHref = await page.locator("#localPreviewChunkFile").getAttribute("href");
  assert.match(previewHref, /\/api\/local-preview\/chunk-preview/);
  const previewResponse = await fetch(base + previewHref);
  assert.equal(previewResponse.status, 200);
  const previewHtml = await previewResponse.text();
  assert.match(previewHtml, /Chunk 内问题/);
  assert.match(previewHtml, /跨 chunk 问题/);
  assert.match(previewHtml, /data-preview-layout="stacked"/);
  assert.match(previewHtml, /data-toggle-section aria-expanded="false"/);
  assert.match(previewHtml, /data-generated-panel hidden/);
  assert.match(previewHtml, /data-toggle-all="expand"/);

  await page.click('a[href="#/workflow/chunk-review"]');
  await page.waitForSelector(".cr-row", { timeout: 30000 });
  await page.waitForTimeout(300);
  assert.ok((await page.locator(".cr-row").count()) >= 1, "Chunk Review lists every chunk of the latest run");
  assert.match(await page.locator(".cr-banner-title").innerText(), /Awaiting human preview/);
  assert.ok((await page.locator(".cr-kpi").count()) === 4);
  const reviewFrame = page.frameLocator("#crFrame");
  await reviewFrame.locator("body").waitFor({ timeout: 20000 });

  await page.click('a[href="#/workflow/artifact-preview"]');
  await page.waitForSelector("#reviewBook");
  await page.waitForSelector('[data-review-view="review"]');
  assert.match(await page.locator("#content").innerText(), /Artifact Preview|review\.md/);
  const overviewHref = await page.locator('[data-review-view="overview"]').getAttribute("href");
  const overviewView = await fetch(base + overviewHref);
  assert.equal(overviewView.status, 200);
  const overviewPage = await overviewView.text();
  assert.match(overviewPage, /<math/);
  assert.equal(overviewPage.includes("Open in VS Code"), false);

  await page.click('a[href="#/workflow/eval"]');
  await page.waitForSelector("#evalStart", { timeout: 30000 });
  const evalText = await page.locator("#content").innerText();
  assert.match(evalText, /Results Console/i);
  assert.match(evalText, /Evaluation Console/i);
  assert.match(evalText, /Latest evaluation results/i);
  assert.ok(await page.locator(".eval-console").count());
  assert.ok(await page.locator("#evalBoardRefresh").count(), "Results board has its own Refresh button");
  assert.match(evalText, /wrong answers only/i);
  assert.match(evalText, /all-wrong questions first/i);
  assert.ok(await page.locator(".eval-wrong-card").count() === 0, "correct-only mock board is empty (wrong-answer cards only)");
  assert.ok(await page.locator("#evalSearch").count());
  assert.ok(await page.locator("#evalAnswerMode").count());
  assert.ok(await page.locator("#evalTemperature").count());

  await page.click('a[href="#/statistics"]');
  await page.waitForSelector(".chart-grid img", { timeout: 30000 });
  assert.ok((await page.locator(".chart-grid img").count()) >= 1);
  assert.match(await page.locator("#content").innerText(), /Final QA/i);
  assert.deepEqual(pageErrors, []);
});

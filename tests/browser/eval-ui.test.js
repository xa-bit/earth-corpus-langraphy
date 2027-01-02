"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const http = require("http");
const path = require("path");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..");
const PUBLIC_DIR = path.join(PIPELINE_ROOT, "src", "web", "public");
const STORAGE_KEY = "eclModelEvalConsoleV2";
const CHROME =
  process.env.CHROME_PATH ||
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].find((file) => fs.existsSync(file));
const OBJECTIVE_KINDS = ["trueFalse", "singleChoice", "multiChoice"];
const ALL_KINDS = ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"];
const CJK = /[\u3400-\u9fff]/;

// Minimal in-memory Model Eval dashboard: three objective wrong-answer cards
// (all models wrong, two models wrong, one model wrong) plus QA/counterexample
// rows that are opt-in. Reasons deliberately use the Chinese templates emitted
// by older evaluation artifacts so the display-layer localization is exercised.
const MODELS = {
  models: [
    { key: "alpha", name: "Alpha Model", modelId: "alpha-model" },
    { key: "beta", name: "Beta Model", modelId: "beta-model" },
    { key: "gamma", name: "Gamma Model", modelId: "gamma-model" },
    { key: "delta", name: "Delta Model", modelId: "delta-model" },
  ],
  defaultModel: "alpha",
};

const QUESTIONS = [
  { questionId: "q-tf-all", sectionKey: "1.1", bookId: "book-a", kind: "trueFalse", chunkOrder: 1, chunkTitle: "Chunk One", segmentId: "s1", question: "All wrong true/false question" },
  { questionId: "q-tf-two", sectionKey: "1.1", bookId: "book-a", kind: "trueFalse", chunkOrder: 2, chunkTitle: "Chunk Two", segmentId: "s2", question: "Two wrong true/false question" },
  { questionId: "q-sc-one", sectionKey: "1.1", bookId: "book-a", kind: "singleChoice", chunkOrder: 3, chunkTitle: "Chunk Three", segmentId: "s3", question: "Which option is correct?", referenceAnswer: "B" },
  { questionId: "q-mc-correct", sectionKey: "1.1", bookId: "book-a", kind: "multiChoice", chunkOrder: 4, chunkTitle: "Chunk Four", segmentId: "s4", question: "Correct-only multi choice question", notationHtml: "<p>Variables: x is the coordinate; t is time.</p>" },
  { questionId: "q-qa-one", sectionKey: "1.1", bookId: "book-a", kind: "qa", chunkOrder: 5, chunkTitle: "Chunk Five", segmentId: "s5", question: "Open QA question", referenceAnswer: "Reference QA answer" },
  { questionId: "q-ce-one", sectionKey: "1.1", bookId: "book-a", kind: "counterexample", chunkOrder: 6, chunkTitle: "Chunk Six", segmentId: "s6", question: "Counterexample question", referenceAnswer: "Reference trap answer" },
];

function row(questionId, extra) {
  const question = QUESTIONS.find((q) => q.questionId === questionId);
  return {
    questionId,
    kind: question.kind,
    question: question.question,
    referenceAnswer: question.referenceAnswer || "True",
    modelAnswer: "Model answer",
    score: 0,
    verdict: "wrong",
    gradingMethod: "deterministic-key",
    judgeModelKey: "alpha",
    wrongReason: "Wrong-answer reason summary generated in the eval stage.",
    createdAt: "2026-12-01T00:00:00.000Z",
    ...extra,
  };
}

const optionHtml = [
  { label: "A", html: "<p>Wrong option text</p>", correct: false },
  { label: "B", html: "<p>Right option text</p>", correct: true },
];
const LATEST = {
  "q-tf-all": {
    alpha: row("q-tf-all", {
      reason: "客观键精确比对：模型 false；参考 true。",
      modelAnswer: "False",
      stemHtml: "<p>All wrong true/false question</p>",
      referenceAnswerHtml: "<p>True</p>",
      modelAnswerHtml: "<p>False</p>",
    }),
    beta: row("q-tf-all", {
      reason: "客观键精确比对：模型 true；参考 false。",
      modelAnswer: "True",
      stemHtml: "<p>All wrong true/false question</p>",
      referenceAnswerHtml: "<p>False</p>",
      modelAnswerHtml: "<p>True</p>",
    }),
    gamma: row("q-tf-all", {
      reason: "客观键精确比对：模型 false；参考 true。",
      modelAnswer: "False",
      stemHtml: "<p>All wrong true/false question</p>",
      referenceAnswerHtml: "<p>True</p>",
      modelAnswerHtml: "<p>False</p>",
    }),
  },
  "q-tf-two": {
    alpha: row("q-tf-two", {
      reason: "客观键精确比对：模型 false；参考 true。",
      modelAnswer: "False",
      stemHtml: "<p>Two wrong true/false question</p>",
      referenceAnswerHtml: "<p>True</p>",
      modelAnswerHtml: "<p>False</p>",
    }),
    beta: row("q-tf-two", {
      reason: "客观键精确比对：模型 false；参考 true。",
      modelAnswer: "False",
      stemHtml: "<p>Two wrong true/false question</p>",
      referenceAnswerHtml: "<p>True</p>",
      modelAnswerHtml: "<p>False</p>",
    }),
  },
  "q-sc-one": {
    alpha: row("q-sc-one", {
      reason: "客观键精确比对：模型 \"A\"；参考 \"B\"。",
      modelAnswer: "A",
      modelAnswerHtml: "<p>A</p>",
      referenceAnswerHtml: "<p>B</p>",
      stemHtml: "<p>Which option is correct?</p>",
      optionHtml,
    }),
  },
  "q-mc-correct": {
    alpha: row("q-mc-correct", { score: 1, verdict: "correct", modelAnswer: "A, B", modelAnswerHtml: "<p>A, B</p>" }),
    beta: row("q-mc-correct", { score: 1, verdict: "correct", modelAnswer: "A, B", modelAnswerHtml: "<p>A, B</p>" }),
    gamma: row("q-mc-correct", { score: 1, verdict: "correct", modelAnswer: "A, B", modelAnswerHtml: "<p>A, B</p>" }),
  },
  "q-qa-one": {
    alpha: row("q-qa-one", {
      // A literal Chinese model answer must pass through untouched.
      modelAnswer: "模型的中文回答：无法确定。",
      modelAnswerHtml: "<p>模型的中文回答：无法确定。</p>",
      reason: "评判失败：evaluation judge returned invalid score: undefined",
      error: "评判失败：evaluation judge returned invalid score: undefined",
      gradingMethod: "judge-error",
      judgeModelKey: "beta",
    }),
  },
  "q-ce-one": {
    alpha: row("q-ce-one", {
      modelAnswer: "",
      modelAnswerHtml: "<p></p>",
      reason: "作答连接／生成失败：LLM 调用失败 (mock-provider): 空响应: upstream",
      error: "作答连接／生成失败：LLM 调用失败 (mock-provider): 空响应: upstream",
      gradingMethod: "not-run",
      judgeModelKey: null,
    }),
  },
};

function buildDashboard(kinds) {
  const selectedKinds = kinds && kinds.length ? kinds : ALL_KINDS;
  return {
    outputRoot: "/fixture/output",
    generatedAt: "2026-12-01T00:00:00.000Z",
    kinds: ALL_KINDS,
    books: [
      {
        bookId: "book-a",
        sourceRun: "run-1",
        total: QUESTIONS.length,
        counts: { qa: 1, counterexample: 1, trueFalse: 2, singleChoice: 1, multiChoice: 1 },
        evalRuns: [],
      },
    ],
    selectedBooks: ["book-a"],
    selectedKinds,
    questions: QUESTIONS.filter((q) => selectedKinds.includes(q.kind)),
    latest: LATEST,
    modelsWithResults: ["alpha", "beta", "gamma"],
    evaluationRunCount: 2,
  };
}

function createStaticServer() {
  const files = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/index.html": ["index.html", "text/html; charset=utf-8"],
    "/assets/app.js": ["app.js", "text/javascript; charset=utf-8"],
    "/assets/styles.css": ["styles.css", "text/css; charset=utf-8"],
  };
  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://127.0.0.1");
    const entry = files[pathname];
    if (!entry) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const [file, contentType] = entry;
    res.writeHead(200, { "content-type": contentType, "cache-control": "no-cache" });
    fs.createReadStream(path.join(PUBLIC_DIR, file)).pipe(res);
  });
}

function json(route, payload, status = 200) {
  return route.fulfill({
    status,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify(payload),
  });
}

async function openEvalFixture(t, chromium) {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  t.after(async () => {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  });

  browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  const dashboardRequests = [];

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/config") {
      return json(route, { pipelineRoot: "/fixture/repo", settings: { outputRoot: "/fixture/output" } });
    }
    if (url.pathname === "/api/models") return json(route, MODELS);
    if (url.pathname === "/api/eval/dashboard") {
      const kinds = (url.searchParams.get("kinds") || "").split(",").filter(Boolean);
      dashboardRequests.push({ kinds, bookIds: url.searchParams.get("bookIds") || "" });
      return json(route, buildDashboard(kinds));
    }
    return json(route, { error: `unhandled fixture request: ${url.pathname}` }, 404);
  });

  await page.goto(`${base}/#/workflow/eval`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  return { base, page, pageErrors, dashboardRequests };
}

async function activeKinds(page) {
  return page.$$eval(".eval-console [data-eval-kind].active", (els) => els.map((el) => el.dataset.evalKind));
}
async function cardIds(page) {
  return page.$$eval(".eval-wrong-card", (els) => els.map((el) => el.dataset.evalWrongQuestion));
}
async function cardKinds(page) {
  return page.$$eval(".eval-wrong-card .eval-kind-pill", (els) => [...new Set(els.map((el) => el.className.replace(/^.*kind-/, "")))]);
}
async function cardBadges(page) {
  return page.$$eval(".eval-wrong-card .eval-wrong-count", (els) => els.map((el) => el.textContent.trim()));
}
async function waitForStoredKinds(page, expectedKinds) {
  await page.waitForFunction(
    ([key, expected]) => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        return Boolean(
          saved &&
            saved.version === 6 &&
            Array.isArray(saved.view?.kinds) &&
            JSON.stringify([...saved.view.kinds].sort()) === JSON.stringify([...expected].sort())
        );
      } catch {
        return false;
      }
    },
    [STORAGE_KEY, expectedKinds],
    { timeout: 15000 }
  );
}

test("browser: Model Eval defaults to objective questions, scopes to common tested sets, and localizes labels", async (t) => {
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

  const { base, page, pageErrors, dashboardRequests } = await openEvalFixture(t, chromium);

  // 0. Fresh profile: objective-only; default columns are the models with data
  // (delta has no results and is not selected); with alpha+beta+gamma checked,
  // only the question tested by ALL three (q-tf-all) counts and is shown.
  assert.deepEqual(await activeKinds(page), OBJECTIVE_KINDS, "fresh Model Eval selects true/false, single choice and multi choice by default");
  assert.deepEqual(await activeModels(page), ["alpha", "beta", "gamma"], "default columns are models with results in the current scoped dashboard; a 0-result model is not auto-selected");
  assert.deepEqual(await cardIds(page), ["q-tf-all"], "default board shows only questions tested by every selected model");
  assert.equal((await page.locator("#evalCommonCount").innerText()).trim(), "2", "common-tested question counter is 2 for alpha+beta+gamma (q-tf-all + correct-only q-mc-correct)");
  assert.deepEqual(await cardBadges(page), ["All evaluated models wrong · 3 wrong answers"]);
  assert.equal(await page.locator("#evalConsoleRefresh").isVisible(), true, "console exposes its Refresh button");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), false, "fresh render has no unapplied console changes");
  assert.deepEqual(dashboardRequests[0].kinds, OBJECTIVE_KINDS, "first dashboard request asks only for objective question kinds");
  assert.equal((await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY)).view.kinds.join(","), OBJECTIVE_KINDS.join(","));

  const chips = await page.$$eval(".eval-console [data-eval-model-col]", (els) => Object.fromEntries(els.map((el) => [el.dataset.evalModelCol, el.innerText.replace(/\s+/g, " ").trim()])));
  assert.match(chips.alpha, /^Alpha Model 4$/, "model column count is its tested count in the scoped question set");
  assert.match(chips.beta, /^Beta Model 3$/);
  assert.match(chips.gamma, /^Gamma Model 2$/);
  assert.match(chips.delta, /^Delta Model 0$/);

  let evalText = await page.locator("#content").innerText();
  assert.equal(CJK.test(evalText), false, "fresh default Model Eval page contains no Chinese characters");
  for (const expected of [
    "Results Console",
    "Evaluation Console",
    "Latest evaluation results",
    "wrong answers only",
    "Non-correct answers under the current filters",
    "Multi-select · judgement & choice by default",
    "tested by all selected models",
    "All evaluated models wrong",
    "models wrong",
    "wrong answers",
    "evaluated",
  ]) {
    assert.ok(evalText.toLowerCase().includes(expected.toLowerCase()), `Model Eval page shows "${expected}"`);
  }

  // 1. Intersection, not union: drop gamma -> alpha+beta must show their two
  // common questions (not alpha's unique q-sc-one); drop beta -> alpha alone
  // shows all four objective questions and the rich wrong-answer cards.
  await page.click('.eval-console [data-eval-model-col="gamma"]');
  await refreshConsole(page);
  await waitForCommon(page, "3");
  assert.deepEqual(await activeModels(page), ["alpha", "beta"]);
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two"], "alpha+beta counts only their common tested questions; alpha-only q-sc-one is excluded from the union");
  assert.deepEqual(await cardBadges(page), [
    "All evaluated models wrong · 2 wrong answers",
    "All evaluated models wrong · 2 wrong answers",
  ], "badges only consider the selected two models");

  await page.click('.eval-console [data-eval-model-col="beta"]');
  await refreshConsole(page);
  await waitForCommon(page, "4");
  assert.deepEqual(await activeModels(page), ["alpha"]);
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one"], "alpha alone shows all wrong objective questions tested by alpha");
  assert.deepEqual(await cardBadges(page), [
    "All evaluated models wrong · 1 wrong answers",
    "All evaluated models wrong · 1 wrong answers",
    "All evaluated models wrong · 1 wrong answers",
  ], "single-model badges use the selected model count");

  evalText = await page.locator("#content").innerText();
  assert.ok(!CJK.test(evalText), "default board remains English");
  const scCard = page.locator('.eval-wrong-card[data-eval-wrong-question="q-sc-one"]');
  const scText = await scCard.innerText();
  for (const label of ["Question", "Options", "Correct", "Incorrect", "Correct answer", "Model answer (wrong)", "Reason"]) {
    assert.ok(scText.toLowerCase().includes(label.toLowerCase()), `wrong-answer card shows the "${label}" label`);
  }
  assert.ok(scText.includes("Wrong-answer reason summary generated in the eval stage."), "wrong-answer card shows the eval-stage Reason summary");
  assert.ok(!scText.includes("Judgment"), "backend objective-key judgment is not displayed on the card");
  assert.ok(!scText.includes("Objective key comparison"), "raw key-comparison diagnostics stay in the backend");
  assert.ok(!scText.includes("Model reasoning"), "model reasoning is not concatenated into a displayed judgment");
  assert.equal(await scCard.locator(".eval-wrong-option.correct").count(), 1, "correct option keeps its green state");
  assert.equal(await scCard.locator(".eval-wrong-option.incorrect").count(), 1, "incorrect option keeps its red state");
  assert.match(scText, /Correct\s+Incorrect/i, "option legend renders in English next to red/green options");

  // 2. A 0-result model can be checked explicitly, but then the common set is
  // empty: nothing may be counted/displayed (no fallback to union).
  await page.click('.eval-console [data-eval-model-col="delta"]');
  await refreshConsole(page);
  await waitForCommon(page, "0");
  assert.deepEqual(await activeModels(page).then((a) => a.sort()), ["alpha", "delta"]);
  assert.equal(await page.locator(".eval-wrong-card").count(), 0, "with a 0-result model selected, intersection is empty");
  evalText = await page.locator("#content").innerText();
  assert.ok(evalText.includes("No common tested questions"), "empty analytics explain the common-tested scope");
  assert.ok(!evalText.includes("q-sc-one"), "no union fallback leaks questions while a 0-result model is selected");
  await page.click('.eval-console [data-eval-model-col="delta"]');
  await refreshConsole(page);
  await waitForCommon(page, "4");
  assert.deepEqual(await activeModels(page), ["alpha"]);

  // 3. A legacy, unversioned saved view with all five kinds and old model
  // columns must migrate: objective kinds only + default data models
  // (alpha+beta+gamma), so the intersection is again the one common question.
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  assert.equal(saved.version, 6);
  const legacy = {
    root: saved.root,
    savedAt: "2026-12-01T00:00:00.000Z",
    view: { ...saved.view, kinds: ALL_KINDS, models: ["alpha", "beta", "gamma", "delta"], display: "combined", groupBy: "book", focus: "all", search: "", cell: null },
  };
  await page.evaluate(([key, payload]) => localStorage.setItem(key, JSON.stringify(payload)), [STORAGE_KEY, legacy]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  await waitForStoredKinds(page, OBJECTIVE_KINDS);
  assert.deepEqual(await activeKinds(page), OBJECTIVE_KINDS, "legacy all-kinds saved view migrates to the objective default");
  assert.deepEqual(await activeModels(page), ["alpha", "beta", "gamma"], "pre-v4 saved model columns are dropped and replaced by models with results");
  assert.deepEqual(await cardIds(page), ["q-tf-all"], "legacy saved view cannot bypass the common-tested intersection");
  assert.deepEqual(dashboardRequests.at(-1).kinds, OBJECTIVE_KINDS);
  assert.equal(CJK.test(await page.locator("#content").innerText()), false);

  // 3b. Regression: a version-4 saved view from the previous evaluation round
  // may still subscribe to models that have 0 results in the new scope (the
  // exact Ch14–15 → Ch15–16 situation). Version 5 must drop those stale model
  // subscriptions so the completed results become visible instead of the
  // console showing "No common tested questions".
  const staleV4 = {
    version: 4,
    root: saved.root,
    savedAt: "2026-12-28T21:00:00.000Z",
    view: { ...saved.view, kinds: [...OBJECTIVE_KINDS], models: ["alpha", "beta", "gamma", "delta"], display: "combined", groupBy: "book", focus: "all", search: "", cell: null },
  };
  await page.evaluate(([key, payload]) => localStorage.setItem(key, JSON.stringify(payload)), [STORAGE_KEY, staleV4]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  await waitForStoredKinds(page, OBJECTIVE_KINDS);
  assert.deepEqual(await activeModels(page), ["alpha", "beta", "gamma"], "v4 saved 0-result model subscriptions are dropped on migration");
  assert.deepEqual(await cardIds(page), ["q-tf-all"], "completed results are visible after stale v4 columns are reset");
  assert.equal((await page.locator("#evalCommonCount").innerText()).trim(), "2");

  // 4. QA/counterexample remain explicit opt-ins with alpha only; localized
  // system text, literal model-written Chinese answers preserved.
  await page.click('.eval-console [data-eval-model-col="beta"]');
  await page.click('.eval-console [data-eval-model-col="gamma"]');
  assert.deepEqual(await activeModels(page), ["alpha"], "console model chips update immediately");
  await refreshConsole(page);
  await waitForCommon(page, "4");
  assert.deepEqual(await activeModels(page), ["alpha"]);
  await page.click('.eval-console [data-eval-kind="qa"]');
  assert.deepEqual((await activeKinds(page)).sort(), ["multiChoice", "qa", "singleChoice", "trueFalse"], "QA chip activates immediately");
  assert.ok(!(await cardIds(page)).includes("q-qa-one"), "QA card waits for console Refresh");
  await refreshConsole(page);
  await page.waitForSelector('.eval-wrong-card[data-eval-wrong-question="q-qa-one"]', { timeout: 20000 });
  assert.deepEqual((await activeKinds(page)).sort(), ["multiChoice", "qa", "singleChoice", "trueFalse"], "QA joins the selection when clicked");
  assert.ok(dashboardRequests.at(-1).kinds.includes("qa"), "enabling QA requests QA questions from the dashboard");
  const qaText = await page.locator('.eval-wrong-card[data-eval-wrong-question="q-qa-one"]').innerText();
  assert.ok(/reason/i.test(qaText) && qaText.includes("Wrong-answer reason summary generated in the eval stage."), "QA card shows the eval-stage Reason summary");
  assert.ok(!qaText.includes("Judging failed") && !qaText.includes("评判失败"), "backend judge-failure rationale is not displayed");
  assert.ok(!qaText.includes("Objective key comparison") && !qaText.includes("Judgment"), "grading diagnostics are not displayed");
  assert.ok(qaText.includes("模型的中文回答：无法确定。"), "literal model-written Chinese answer is passed through unchanged");
  assert.equal(await page.locator(".eval-wrong-card .kind-qa").count(), 1, "QA wrong-answer card appears after opt-in");

  await page.click('.eval-console [data-eval-kind="counterexample"]');
  await refreshConsole(page);
  await page.waitForSelector('.eval-wrong-card[data-eval-wrong-question="q-ce-one"]', { timeout: 20000 });
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one", "q-qa-one", "q-ce-one"], "all wrong answers tested by the single selected model stay sorted by wrong-model count");
  const ceText = await page.locator('.eval-wrong-card[data-eval-wrong-question="q-ce-one"]').innerText();
  assert.ok(ceText.includes("Wrong-answer reason summary generated in the eval stage."), "counterexample card shows its eval-stage Reason summary");
  assert.ok(!ceText.includes("Answer connection/generation failed"), "backend generation-failure rationale is not displayed");
  assert.ok(!CJK.test(ceText), "counterexample card shows no remaining Chinese system text");

  // Explicit opt-ins and the chosen single model are saved with version 5.
  await waitForStoredKinds(page, ALL_KINDS);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  assert.deepEqual((await activeKinds(page)).sort(), [...ALL_KINDS].sort(), "explicitly enabled QA/counterexample selection persists across reloads");
  assert.deepEqual(await activeModels(page), ["alpha"], "explicit single-model display choice persists");
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one", "q-qa-one", "q-ce-one"], "persisted opt-in board stays on the single-model common set");
  assert.deepEqual(await pageEvaluate(page), { version: 6 });

  // 5. Benchmark view is inside Model Eval: it shows correct-only questions
  // too (not only wrong answers), has chapter filters and Right/Wrong chips,
  // and is reachable directly from #/workflow/eval/benchmark.
  await page.goto(`${base}/#/workflow/eval/benchmark`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-bench-card", { timeout: 30000 });
  assert.equal(await page.locator(".eval-mode-tab.active").innerText(), "Benchmark · all questions");
  assert.equal(await page.locator("[data-eval-verdict]").count(), 2, "Benchmark console has Right and Wrong chips");
  assert.ok((await page.locator("[data-eval-chapter]").count()) >= 1, "Benchmark console has chapter chips");
  assert.equal(await page.locator('[data-eval-bench-question="q-mc-correct"]').count(), 1, "Benchmark shows correct-only questions when Right + Wrong are both selected");
  assert.ok((await page.locator("#content").innerText()).includes("Correct:"), "Benchmark card shows the correct key");
  const notation = page.locator('.eval-bench-card[data-eval-bench-question="q-mc-correct"] .eval-bench-notation');
  assert.equal(await notation.count(), 1, "benchmark card renders the Variables & assumptions notation block");
  assert.equal(await notation.evaluate((el) => el.open), false, "notation details is collapsed by default");
  assert.equal(await notation.locator(".eval-rich-text").isVisible(), false, "notation content is hidden until expanded");
  await notation.locator("summary").click();
  assert.equal(await notation.evaluate((el) => el.open), true, "clicking the notation summary expands it");
  assert.equal(await notation.locator(".eval-rich-text").isVisible(), true, "notation content is visible after expanding");
  assert.ok((await notation.locator(".eval-rich-text").innerText()).includes("Variables"), "expanded notation shows its content");
  await page.goto(`${base}/#/artifacts/questions`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => location.hash === "#/workflow/eval/benchmark", null, { timeout: 15000 });
  assert.equal(await page.locator(".eval-mode-tab.active").innerText(), "Benchmark · all questions", "legacy Artifacts → Questions route redirects to Benchmark");

  assert.deepEqual(pageErrors, [], "no browser page errors");
});

test("browser: Model Eval console edits stay staged until console Refresh", async (t) => {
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
  const { page, pageErrors, dashboardRequests } = await openEvalFixture(t, chromium);
  const snapshot = async () => page.evaluate(() => ({
    cards: [...document.querySelectorAll(".eval-wrong-card")].map((el) => el.dataset.evalWrongQuestion),
    boardHtml: document.querySelector("#evalBoard")?.innerHTML || "",
    analyticsHtml: document.querySelector("#evalAnalytics")?.innerHTML || "",
  }));

  assert.equal(await page.locator("#evalConsoleRefresh").isVisible(), true, "console Refresh button is visible");
  const initial = await snapshot();
  assert.deepEqual(initial.cards, ["q-tf-all"]);
  assert.equal((await page.locator("#evalCommonCount").innerText()).trim(), "2");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), false, "fresh render has no pending changes");

  // A console model chip changes its active state immediately, but nothing is
  // fetched or re-rendered before the user clicks the console Refresh button.
  const requestsBeforeChip = dashboardRequests.length;
  await page.click('.eval-console [data-eval-model-col="gamma"]');
  assert.deepEqual(await activeModels(page), ["alpha", "beta"], "chip active state updates immediately");
  assert.equal(await page.locator('.eval-console [data-eval-model-col="gamma"]').getAttribute("aria-pressed"), "false");
  const afterChip = await snapshot();
  assert.deepEqual(afterChip.cards, initial.cards, "board cards remain unchanged before Refresh");
  assert.equal(afterChip.boardHtml, initial.boardHtml, "board is not re-rendered before Refresh");
  assert.equal(afterChip.analyticsHtml, initial.analyticsHtml, "analytics is not re-rendered before Refresh");
  assert.equal(dashboardRequests.length, requestsBeforeChip, "console filter change does not fetch the dashboard");
  assert.equal((await page.locator("#evalCommonCount").innerText()).trim(), "2", "rendered question count waits for Refresh");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), true, "pending indicator appears for staged changes");
  const stagedStore = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  assert.deepEqual(stagedStore.view.models, ["alpha", "beta"], "staged selection is persisted before Refresh");
  assert.deepEqual(stagedStore.view.books, ["book-a"]);
  assert.deepEqual(stagedStore.view.kinds, OBJECTIVE_KINDS);

  // Refresh fetches and re-renders the board/analytics from the staged view.
  const requestsBeforeRefresh = dashboardRequests.length;
  await refreshConsole(page);
  await waitForCommon(page, "3");
  assert.ok(dashboardRequests.length > requestsBeforeRefresh, "console Refresh fetches the dashboard");
  assert.deepEqual(dashboardRequests.at(-1).kinds, OBJECTIVE_KINDS);
  assert.deepEqual(await activeModels(page), ["alpha", "beta"]);
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two"], "board updates after Refresh");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), false, "pending indicator clears after Refresh");

  // Search edits are staged immediately and persisted, without touching the board.
  const beforeSearch = await snapshot();
  const requestsBeforeSearch = dashboardRequests.length;
  await page.fill("#evalSearch", "Two wrong");
  assert.equal(await page.inputValue("#evalSearch"), "Two wrong");
  const afterSearch = await snapshot();
  assert.deepEqual(afterSearch.cards, beforeSearch.cards, "search does not change the board before Refresh");
  assert.equal(afterSearch.boardHtml, beforeSearch.boardHtml, "search does not re-render the board");
  assert.equal(dashboardRequests.length, requestsBeforeSearch, "search does not fetch before Refresh");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), true, "search marks staged changes as pending");
  const storedSearch = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  assert.equal(storedSearch.view.search, "Two wrong", "search query persists before Refresh");
  await refreshConsole(page);
  await waitForCommon(page, "1");
  assert.deepEqual(await cardIds(page), ["q-tf-two"], "search applies only after Refresh");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), false);

  // Display edits are staged the same way: the active segment changes
  // immediately, separated groups appear only after Refresh.
  const beforeDisplay = await snapshot();
  const requestsBeforeDisplay = dashboardRequests.length;
  await page.click('.eval-console [data-eval-display="separated"]');
  assert.equal(await page.locator('.eval-console [data-eval-display="separated"].active').count(), 1, "display segment updates immediately");
  const afterDisplay = await snapshot();
  assert.deepEqual(afterDisplay.cards, beforeDisplay.cards);
  assert.equal(afterDisplay.boardHtml, beforeDisplay.boardHtml, "display change does not re-render the board before Refresh");
  assert.equal(dashboardRequests.length, requestsBeforeDisplay, "display change does not fetch before Refresh");
  assert.equal(await page.locator("#evalConsolePending").isVisible(), true);
  await refreshConsole(page);
  await page.waitForSelector(".eval-result-group-head", { timeout: 20000 });
  assert.match(await page.locator(".eval-result-group-head").first().innerText(), /book-a/, "separated groups render after Refresh");

  // Existing Analytics and board Refresh buttons still fetch and apply the staged view.
  await page.fill("#evalSearch", "");
  await refreshConsole(page);
  await waitForCommon(page, "3");
  await page.click('.eval-console [data-eval-model-col="beta"]');
  assert.deepEqual(await activeModels(page), ["alpha"], "model chip stage updates immediately");
  await page.click("#evalReloadButton");
  await waitForCommon(page, "4");
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one"], "analytics Refresh applies the staged view");
  await page.click('.eval-console [data-eval-model-col="beta"]');
  await page.click("#evalBoardRefresh");
  await waitForCommon(page, "3");
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two"], "board Refresh applies the staged view");

  assert.deepEqual(pageErrors, [], "no browser page errors");
});

test("browser: benchmark notation details is collapsed until its summary is clicked", async (t) => {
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
  const { base, page, pageErrors } = await openEvalFixture(t, chromium);
  await page.goto(`${base}/#/workflow/eval/benchmark`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('.eval-bench-card[data-eval-bench-question="q-mc-correct"]', { timeout: 30000 });
  const details = page.locator('.eval-bench-card[data-eval-bench-question="q-mc-correct"] .eval-bench-notation');
  assert.equal(await details.count(), 1, "benchmark card has a notation details block");
  assert.equal(await details.evaluate((el) => el.open), false, "notation details is collapsed by default");
  assert.equal(await details.locator("summary").innerText(), "Variables & assumptions / 变量与假设说明");
  assert.equal(await details.locator(".eval-rich-text").isVisible(), false, "notation content is hidden while collapsed");
  await details.locator("summary").click();
  assert.equal(await details.evaluate((el) => el.open), true, "clicking the summary expands notation details");
  assert.equal(await details.locator(".eval-rich-text").isVisible(), true, "notation content is visible after expanding");
  assert.match(await details.locator(".eval-rich-text").innerText(), /Variables: x is the coordinate; t is time\./);
  assert.deepEqual(pageErrors, [], "no browser page errors");
});

async function activeModels(page) {
  return page.$$eval(".eval-console [data-eval-model-col].active", (els) => els.map((el) => el.dataset.evalModelCol));
}
async function refreshConsole(page) {
  await page.click("#evalConsoleRefresh");
}
async function waitForCommon(page, expected) {
  await page.waitForFunction((n) => {
    const el = document.querySelector("#evalCommonCount");
    return el && el.textContent.trim() === String(n);
  }, expected, { timeout: 20000 });
}
async function pageEvaluate(page) {
  return page.evaluate((key) => {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return { version: saved && saved.version };
  }, STORAGE_KEY);
}

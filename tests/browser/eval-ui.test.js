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
  ],
  defaultModel: "alpha",
};

const QUESTIONS = [
  { questionId: "q-tf-all", bookId: "book-a", kind: "trueFalse", chunkOrder: 1, chunkTitle: "Chunk One", segmentId: "s1", question: "All wrong true/false question" },
  { questionId: "q-tf-two", bookId: "book-a", kind: "trueFalse", chunkOrder: 2, chunkTitle: "Chunk Two", segmentId: "s2", question: "Two wrong true/false question" },
  { questionId: "q-sc-one", bookId: "book-a", kind: "singleChoice", chunkOrder: 3, chunkTitle: "Chunk Three", segmentId: "s3", question: "Which option is correct?", referenceAnswer: "B" },
  { questionId: "q-mc-correct", bookId: "book-a", kind: "multiChoice", chunkOrder: 4, chunkTitle: "Chunk Four", segmentId: "s4", question: "Correct-only multi choice question" },
  { questionId: "q-qa-one", bookId: "book-a", kind: "qa", chunkOrder: 5, chunkTitle: "Chunk Five", segmentId: "s5", question: "Open QA question", referenceAnswer: "Reference QA answer" },
  { questionId: "q-ce-one", bookId: "book-a", kind: "counterexample", chunkOrder: 6, chunkTitle: "Chunk Six", segmentId: "s6", question: "Counterexample question", referenceAnswer: "Reference trap answer" },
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
            saved.version === 3 &&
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

test("browser: Model Eval defaults to objective questions, English labels and localized reasons", async (t) => {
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

  // 1. Fresh profile: judgement + choice questions only, all English.
  assert.deepEqual(await activeKinds(page), OBJECTIVE_KINDS, "fresh Model Eval selects true/false, single choice and multi choice by default");
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one"], "default board shows only objective wrong answers, sorted by wrong-model count");
  assert.deepEqual((await cardKinds(page)).sort(), ["singleChoice", "trueFalse"], "QA and counterexample questions stay out of the default board");
  assert.deepEqual(dashboardRequests[0].kinds, OBJECTIVE_KINDS, "first dashboard request asks only for objective question kinds");
  assert.deepEqual((await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY)).view.kinds, OBJECTIVE_KINDS);

  const evalText = await page.locator("#content").innerText();
  assert.equal(CJK.test(evalText), false, "fresh default Model Eval page contains no Chinese characters");
  for (const expected of [
    "Results Console",
    "Evaluation Console",
    "Latest evaluation results",
    "wrong answers only",
    "ordered by the number of wrong models",
    "judgement and choice questions only",
    "Multi-select · judgement & choice by default",
    "All evaluated models wrong",
    "models wrong",
    "wrong answers",
    "evaluated",
  ]) {
    assert.ok(evalText.toLowerCase().includes(expected.toLowerCase()), `Model Eval page shows "${expected}"`);
  }

  assert.deepEqual(await cardBadges(page), [
    "All evaluated models wrong · 3 wrong answers",
    "2/3 models wrong · 2 wrong answers · 2 evaluated",
    "1/3 models wrong · 1 wrong answers · 1 evaluated",
  ], "wrong-answer badges use the English all-wrong / X-of-Y wording");

  const scCard = page.locator('.eval-wrong-card[data-eval-wrong-question="q-sc-one"]');
  const scText = await scCard.innerText();
  for (const label of ["Question", "Options", "Correct", "Incorrect", "Correct answer", "Model answer (wrong)", "Judgment"]) {
    assert.ok(scText.toLowerCase().includes(label.toLowerCase()), `wrong-answer card shows the "${label}" label`);
  }
  assert.ok(scText.includes('Objective key comparison: model "A"; reference "B".'), "legacy deterministic rationale is localized for display");
  assert.equal(CJK.test(await page.locator("#content").innerText()), false, "legacy Chinese deterministic rationales no longer appear on the default board");
  assert.equal(await scCard.locator(".eval-wrong-option.correct").count(), 1, "correct option keeps its green state");
  assert.equal(await scCard.locator(".eval-wrong-option.incorrect").count(), 1, "incorrect option keeps its red state");
  assert.match(scText, /Correct\s+Incorrect/i, "option legend renders in English next to red/green options");

  // 2. A legacy, unversioned saved view with all five kinds must not override
  // the new objective default; other saved preferences survive.
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  assert.equal(saved.version, 3);
  const legacy = {
    root: saved.root,
    savedAt: "2026-12-01T00:00:00.000Z",
    view: { ...saved.view, kinds: ALL_KINDS, display: "combined", groupBy: "book", focus: "all", search: "", cell: null },
  };
  await page.evaluate(([key, payload]) => localStorage.setItem(key, JSON.stringify(payload)), [STORAGE_KEY, legacy]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  await waitForStoredKinds(page, OBJECTIVE_KINDS);
  assert.deepEqual(await activeKinds(page), OBJECTIVE_KINDS, "legacy all-kinds saved view migrates to the objective default");
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one"], "legacy saved view no longer brings QA/counterexample questions back by default");
  assert.deepEqual(dashboardRequests.at(-1).kinds, OBJECTIVE_KINDS);
  assert.equal(CJK.test(await page.locator("#content").innerText()), false);

  // 3. QA/counterexample stay available as explicit opt-ins, and their legacy
  // Chinese system rationales/errors are localized while model-written Chinese
  // answers are left exactly as produced.
  await page.click('.eval-console [data-eval-kind="qa"]');
  await page.waitForSelector('.eval-wrong-card[data-eval-wrong-question="q-qa-one"]', { timeout: 20000 });
  assert.deepEqual((await activeKinds(page)).sort(), ["multiChoice", "qa", "singleChoice", "trueFalse"], "QA joins the selection when clicked");
  assert.ok(dashboardRequests.at(-1).kinds.includes("qa"), "enabling QA requests QA questions from the dashboard");
  const qaText = await page.locator('.eval-wrong-card[data-eval-wrong-question="q-qa-one"]').innerText();
  assert.ok(qaText.includes("Judging failed: evaluation judge returned invalid score: undefined"), "legacy judge-failure rationale prefix is localized");
  assert.ok(!qaText.includes("评判失败"), "legacy Chinese judge-failure prefix is gone");
  assert.ok(qaText.includes("模型的中文回答：无法确定。"), "literal model-written Chinese answer is passed through unchanged");
  assert.equal(await page.locator(".eval-wrong-card .kind-qa").count(), 1, "QA wrong-answer card appears after opt-in");

  await page.click('.eval-console [data-eval-kind="counterexample"]');
  await page.waitForSelector('.eval-wrong-card[data-eval-wrong-question="q-ce-one"]', { timeout: 20000 });
  assert.deepEqual(await cardIds(page), ["q-tf-all", "q-tf-two", "q-sc-one", "q-qa-one", "q-ce-one"], "all wrong answers stay sorted by wrong-model count");
  const ceText = await page.locator('.eval-wrong-card[data-eval-wrong-question="q-ce-one"]').innerText();
  assert.ok(ceText.includes("Answer connection/generation failed: LLM call failed (mock-provider): Empty response: upstream"), "legacy connection/generation failure prefix and nested LLM error phrases are localized");
  assert.ok(!CJK.test(ceText), "counterexample card shows no remaining Chinese system text");

  // Explicit opt-ins are saved with the new view version and survive a reload.
  await waitForStoredKinds(page, ALL_KINDS);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".eval-wrong-card", { timeout: 30000 });
  assert.deepEqual((await activeKinds(page)).sort(), [...ALL_KINDS].sort(), "explicitly enabled QA/counterexample selection persists across reloads");
  assert.deepEqual((await cardKinds(page)).sort(), ["counterexample", "qa", "singleChoice", "trueFalse"], "persisted opt-in board still shows the chosen question types");

  assert.deepEqual(pageErrors, [], "no browser page errors");
});

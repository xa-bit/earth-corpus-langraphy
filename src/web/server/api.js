"use strict";

const fs = require("fs");
const path = require("path");
const { json, error, parseQuery } = require("./http");
const { publicConfig, updatePublicSettings, listTaxonomyFiles, validatePathFields } = require("./config-view");
const {
  getModels,
  getRawModel,
  getAssignments,
  getDefaultModel,
  saveModel,
  deleteModel,
  setDefaultModel,
  setModelStatus,
  updateAssignments,
  writeLocalPrompt,
  deleteLocalPrompt,
  loadLocalSettings,
  getDataDir,
} = require("../../workflow/services/config-store");
const { listPrompts, getPrompt } = require("../../workflow/services/prompt-registry");
const {
  autoSyncPrompt,
  syncAllPrompts,
  getLangSmithPromptStatus,
  getLangSmithPromptInfo,
} = require("../../workflow/services/langsmith-prompts");
const { getWorkflowGraph, getWorkflowNode } = require("../../workflow/engine/workflow-graph");
const { TASK_TYPES } = require("../../workflow/engine/task-types");
const { expandInputSpec } = require("../../workflow/config");
const {
  artifactSummary,
  getArtifactRows,
  getStatistics,
  getChartFile,
  getOverview,
  loadManifest,
} = require("./artifacts");
const { renderOverviewHtml, renderMarkdownWithMath } = require("./markdown");
const te = require("../../workflow/services/textbook-errors");
const safeFilename = (s) => String(s).replace(/[^a-zA-Z0-9._-]+/g, "_");
const { attachRunEvents } = require("./sse");
const { testModel } = require("../../core/answers/server/llm.js");
const { validateTaxonomy, validateContentTypes } = require("../../core/classification/server/taxonomy.js");
const { REQUIRED_ROLES } = require("../../workflow/service/workflow-service");
const { bookOutputDir } = require("../../workflow/workspace");
const { getLocalPreview, getCleanPreviewFile } = require("../../workflow/services/local-preview");
const { getChunkReview } = require("../../workflow/services/chunk-review");
const { getLogicFirstPreview } = require("../../workflow/services/logic-preview");
const { getLocalReview } = require("../../workflow/services/book-review");
const { writeChunkPreviews, chunkPreviewFile } = require("../../workflow/services/chunk-preview");
const {
  collectEvaluationQuestions,
  runEvaluation,
  getEvaluationRun,
  listEvaluationRuns,
  getEvaluationDashboard,
  cancelEvaluation,
} = require("../../workflow/services/evaluation");
const { runDsErrorAnalysis, getDsAnalysis } = require("../../workflow/services/ds-error-analysis");
const { runQwenWrongAnswerReview, getQwenWrongAnswerReview } = require("../../workflow/services/qwen-wrong-answer-review");
const { getLeanDashboard } = require("../../workflow/services/lean-report");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");
const pkg = require("../../../package.json");

function redactText(text) {
  return String(text || "")
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "sk-***")
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1***")
    .replace(/((?:api[_-]?key|token|secret)\s*[=:]\s*)[^\s,;]+/gi, "$1***");
}

function outputRootFromRequest(query, body, settings) {
  const local = settings || loadLocalSettings();
  return String((body && body.outputRoot) || query.outputRoot || local.outputRoot || "");
}

function requireOutputRoot(query, body, settings) {
  const outputRoot = outputRootFromRequest(query, body, settings);
  if (!outputRoot) throw new Error("outputRoot is not configured.");
  return path.resolve(outputRoot);
}

function statSafe(file) {
  try {
    return fs.statSync(file);
  } catch {
    return null;
  }
}

function scanInputs(paths, outputRoot, security) {
  const inputs = Array.isArray(paths) ? paths : paths ? [paths] : [];
  if (!inputs.length) throw new Error("At least one input path is required.");
  for (const input of inputs) security.assertAllowed(input, "input path");
  const output = path.resolve(String(outputRoot || ""));
  if (!outputRoot) throw new Error("outputRoot is required.");
  security.assertAllowed(output, "outputRoot");
  const files = expandInputSpec(inputs);
  const seen = new Map();
  const books = [];
  const duplicates = [];
  for (const file of files) {
    const stem = path.basename(file).replace(/\.md$/i, "");
    if (seen.has(stem)) {
      duplicates.push({ bookId: stem, first: seen.get(stem), second: file });
      continue;
    }
    seen.set(stem, file);
    const bookDir = path.join(output, stem);
    const stat = statSafe(file);
    books.push({
      bookId: stem,
      inputPath: file,
      fileName: path.basename(file),
      size: stat ? stat.size : null,
      outputDir: bookOutputDir(bookDir),
      bookDir,
      bookDirExists: fs.existsSync(bookDir),
    });
  }
  return {
    files: books,
    books,
    duplicates,
    outputRoot: output,
    missingBookDirs: books.filter((b) => !b.bookDirExists).map((b) => b.bookDir),
  };
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function rewriteMarkdownLinks(html, { book, file, outputRoot, token }) {
  const base = path.resolve(book.outputDir);
  const currentDir = path.dirname(path.resolve(file));
  const viewUrl = (relativeFile) => {
    const params = new URLSearchParams({ outputRoot, book: book.bookId, file: relativeFile });
    if (token) params.set("token", token);
    return `/api/local-review/view?${params.toString()}`;
  };
  return html.replace(/href="([^"]+)"/g, (whole, value) => {
    const decodedHtml = value.replace(/&amp;/g, "&");
    if (!decodedHtml || decodedHtml.startsWith("#") || decodedHtml.startsWith("/") || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(decodedHtml)) return whole;
    let target;
    try {
      target = decodeURIComponent(decodedHtml);
    } catch {
      return whole;
    }
    const hashIndex = target.indexOf("#");
    const hash = hashIndex >= 0 ? target.slice(hashIndex) : "";
    const pathPart = hashIndex >= 0 ? target.slice(0, hashIndex) : target;
    if (!/\.md$/i.test(pathPart)) return whole;
    const resolved = path.resolve(currentDir, pathPart);
    const relativeFile = path.relative(base, resolved);
    if (!relativeFile || relativeFile.startsWith("..") || path.isAbsolute(relativeFile)) return whole;
    return `href="${escapeHtml(viewUrl(relativeFile.split(path.sep).join("/")) + hash)}"`;
  });
}

function markdownViewerPage({ book, file, html }) {
  const relativeFile = path.relative(book.outputDir, file).split(path.sep).join("/");
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(book.bookId)} — ${escapeHtml(path.basename(file))}</title>
<style>
:root { --ink:#132033; --muted:#667085; --line:#dce5ee; --bg:#f4f7fb; --accent:#2563eb; }
* { box-sizing:border-box; } body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.65 Inter,"PingFang SC","Microsoft YaHei",Arial,sans-serif; }
header { position:sticky; top:0; z-index:2; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:14px 24px; background:#fff; border-bottom:1px solid var(--line); }
.eyebrow { color:var(--accent); font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; } header h1 { margin:2px 0; font-size:18px; } .meta { color:var(--muted); font-size:12px; overflow-wrap:anywhere; }
.doc { max-width:1280px; margin:24px auto 48px; padding:28px 40px; background:#fff; border:1px solid var(--line); border-radius:14px; overflow-wrap:anywhere; }
.doc h1,.doc h2,.doc h3,.doc h4 { line-height:1.3; } .doc h1 { font-size:28px; } .doc h2 { margin-top:30px; padding-bottom:6px; border-bottom:1px solid var(--line); } .doc h3 { margin-top:24px; }
.doc a { color:var(--accent); } .doc table { display:block; max-width:100%; overflow-x:auto; border-collapse:collapse; margin:14px 0; } .doc th,.doc td { border:1px solid var(--line); padding:7px 10px; text-align:left; vertical-align:top; } .doc th { background:#f8fafc; }
.doc pre { overflow:auto; background:#f8fafc; border:1px solid var(--line); border-radius:10px; padding:12px; white-space:pre-wrap; } .doc code { background:#f2f4f7; border-radius:4px; padding:1px 4px; } .doc pre code { background:transparent; padding:0; }
.doc img { max-width:100%; height:auto; } .doc blockquote { margin:12px 0; padding:4px 14px; border-left:3px solid var(--line); color:var(--muted); } math[display="block"] { display:block; overflow-x:auto; overflow-y:hidden; margin:14px 0; } math { font-size:1.03em; }
.back { display:inline-block; white-space:nowrap; color:var(--accent); text-decoration:none; font-weight:600; } @media(max-width:800px){ .doc { margin:12px; padding:18px; } header { align-items:flex-start; flex-direction:column; } }
</style></head><body>
<header><div><div class="eyebrow">Artifact Preview · Markdown</div><h1>${escapeHtml(path.basename(file))}</h1><div class="meta">${escapeHtml(book.bookId)} · ${escapeHtml(relativeFile)} · rendered locally with MathML</div></div><a class="back" href="/#/workflow/artifact-preview">← Back to Artifact Preview</a></header>
<main class="doc">${html}</main>
</body></html>`;
}

function registerApi(router, { service, security, settings }) {
  function asyncRoute(fn) {
    return async (ctx) => {
      try {
        await fn(ctx);
      } catch (err) {
        if (!ctx.res.headersSent) error(ctx.res, err.statusCode || 400, redactText(err.message));
        else ctx.res.end();
      }
    };
  }

  function assertRequestPaths(body) {
    validatePathFields(loadLocalSettings(), security);
    if (body && (body.input !== undefined || body.outputRoot !== undefined || body.taxonomy || body.promptsDir)) {
      validatePathFields(body, security);
    }
  }

  // ---------------------------------------------------------------------------
  // System
  // ---------------------------------------------------------------------------
  router.get(
    "/api/system/status",
    asyncRoute(async ({ res }) => {
      const local = loadLocalSettings();
      json(res, 200, {
        ok: true,
        version: pkg.version,
        node: process.version,
        web: { host: settings.host, port: settings.port, authRequired: !!settings.token },
        allowedRoots: security.allowedRoots,
        dataDir: getDataDir(),
        activeRuns: service.getActiveRuns(),
        outputRoot: local.outputRoot || null,
      });
    })
  );
  router.get(
    "/api/system/version",
    asyncRoute(async ({ res }) => {
      let langgraph = null;
      try {
        langgraph = require("@langchain/langgraph/package.json").version;
      } catch {
        /* optional */
      }
      json(res, 200, { name: pkg.name, version: pkg.version, node: process.version, langgraph });
    })
  );
  router.get(
    "/api/system/config",
    asyncRoute(async ({ res }) => {
      json(res, 200, publicConfig(security));
    })
  );
  router.get(
    "/api/system/environment",
    asyncRoute(async ({ res }) => {
      json(res, 200, {
        repoRoot: PIPELINE_ROOT,
        cwd: process.cwd(),
        node: process.version,
        platform: process.platform,
        allowedRoots: security.allowedRoots,
        dataDir: getDataDir(),
        taxonomyFiles: listTaxonomyFiles(),
        modelCount: getModels().length,
        outputRoot: loadLocalSettings().outputRoot || null,
      });
    })
  );
  router.get(
    "/api/system/logs",
    asyncRoute(async ({ res, query }) => {
      const file = path.join(getDataDir(), "logs", "web.log");
      if (!fs.existsSync(file)) {
        json(res, 200, { lines: [] });
        return;
      }
      const lines = fs
        .readFileSync(file, "utf8")
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(-Math.max(1, Math.min(2000, Number(query.tail) || 200)))
        .map(redactText);
      json(res, 200, { lines });
    })
  );

  // ---------------------------------------------------------------------------
  // Local all-stage preview (reads try/book without a sibling runtime)
  // ---------------------------------------------------------------------------
  router.get(
    "/api/chunk-review",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, getChunkReview({
        outputRoot,
        runId: query.runId || query.run || "",
        bookId: query.book || query.bookId || "",
      }));
    })
  );
  router.get(
    "/api/local-preview",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, getLocalPreview({
        outputRoot,
        bookId: query.book || query.bookId || "",
        runId: query.runId || query.run || "",
        chunkId: query.chunk || query.chunkId || "",
      }));
    })
  );
  router.get(
    "/api/textbook-errors",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const requestedBook = String(query.book || query.bookId || "");
      const runId = String(query.runId || query.run || "");
      const bookDirs = [];
      if (requestedBook) bookDirs.push(path.join(outputRoot, requestedBook));
      else {
        for (const d of fs.readdirSync(outputRoot, { withFileTypes: true })) {
          if (!d.isDirectory()) continue;
          const candidate = path.join(outputRoot, d.name);
          if (fs.existsSync(te.registryFile(candidate))) bookDirs.push(candidate);
        }
      }
      const books = bookDirs.map((dir) => ({ bookId: path.basename(dir), count: te.loadTextbookErrors(dir).length }));
      const targetDirs = requestedBook ? bookDirs : (books.length ? bookDirs : [path.join(outputRoot, "Introduction to Geophysical Fluid Dynamics")]);
      const rows = [];
      const bookDirOf = new Map();
      for (const dir of targetDirs) for (const r of te.loadTextbookErrors(dir)) { rows.push(r); bookDirOf.set(r, dir); }
      const out = [];
      for (const r of rows) {
        const bookDir = bookDirOf.get(r) || targetDirs[0];
        // attach segment text for highlighting (from inner-segments cache when present)
        let segmentText = "", segmentFile = null;
        try {
          const suffix = String(r.chunkId || "").split("::").pop();
          const runDir = runId || "section-chunks-review-v1";
          const cacheFile = path.join(bookDir, "earth corpus graphy-section-review", "previews", "inner-segments", runDir, `${safeFilename(`${path.basename(bookDir).replace(/\s+/g, "_")}_${suffix}`)}.json`);
          if (fs.existsSync(cacheFile)) {
            segmentFile = cacheFile;
            const j = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
            const seg = (j.segments || []).find((x) => r.blockIndex == null || Number(x.index) === Number(r.blockIndex))
              || (j.segments || []).find((x) => te.locateSpan(String(x.text || ""), r.wrongQuote));
            segmentText = seg ? String(seg.text || "") : "";
          }
        } catch { /* registry-only entry */ }
        const span = segmentText ? te.locateSpan(segmentText, r.wrongQuote) : (r.span || null);
        out.push({
          ...r,
          span,
          segmentText,
          segmentFile,
          affectedItems: (r.affectedItemIds || []).map((qid) => {
            try {
              const qFile = path.join(bookDir, "earth corpus graphy-section-review", "step 04-knowledge-questions", runId || "section-chunks-review-v1", "section-questions.jsonl");
              const q = fs.readFileSync(qFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.questionId === qid);
              return q ? { questionId: qid, kind: q.kind, statement: q.statement || q.question || "", key: q.expectedAnswer ?? q.correctOption ?? q.correctOptions ?? null, fixed: Boolean(q.sourceErrorFix) } : { questionId: qid, missing: true };
            } catch { return { questionId: qid, missing: true }; }
          }),
        });
      }
      json(res, 200, { books, count: out.length, errors: out });
    })
  );
  router.post(
    "/api/textbook-errors/status",
    asyncRoute(async ({ res, body }) => {
      const outputRoot = requireOutputRoot(body, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const bookDir = path.join(outputRoot, String(body.book || ""));
      const row = te.updateStatus(bookDir, String(body.errorId || ""), String(body.status || ""));
      json(res, 200, { ok: true, error: row });
    })
  );
  router.get(
    "/api/local-preview/chunk-preview",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const preview = getLocalPreview({
        outputRoot,
        bookId: query.book || query.bookId || "",
        runId: query.runId || query.run || "",
        chunkId: query.chunk || query.chunkId || "",
      });
      if (!preview.book || !preview.chunk || !preview.book.runId) throw new Error("No run/chunk is available for a preview yet.");
      const manifest = loadManifest(outputRoot, preview.book.runId);
      const book = (manifest.books || []).find((item) => String(item.bookId) === String(preview.book.bookId));
      if (!book) throw new Error(`Book not found in run manifest: ${preview.book.bookId}`);
      writeChunkPreviews({ book, runId: preview.book.runId, chunkId: preview.chunk.chunkId });
      const file = chunkPreviewFile(book, preview.chunk.chunkId);
      security.assertAllowed(file, "chunk preview");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(fs.readFileSync(file));
    })
  );
  router.get(
    "/api/local-preview/clean-preview",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const file = getCleanPreviewFile({ outputRoot, bookId: query.book || query.bookId || "" });
      if (!file) throw new Error("The local md-clean preview is not available yet for this book.");
      security.assertAllowed(file, "clean preview");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(fs.readFileSync(file));
    })
  );

  router.get(
    "/api/logic-preview",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, getLogicFirstPreview({
        outputRoot,
        bookId: query.book || query.bookId || "",
        runId: query.runId || "",
        chunkId: query.chunk || query.chunkId || "",
      }));
    })
  );

  router.get(
    "/api/local-review",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, getLocalReview({ outputRoot, bookId: query.book || query.bookId || "" }));
    })
  );
  router.get(
    "/api/local-review/view",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const state = getLocalReview({ outputRoot, bookId: query.book || query.bookId || "" });
      if (!state.book || !state.book.outputDir) throw new Error("No run is available for this book yet.");
      const doc = (state.docs || []).find((entry) => entry.id === query.id || entry.file === query.file);
      const relativeFile = query.file || (doc && doc.file) || "";
      if (!relativeFile) throw new Error("Unknown review document.");
      const base = path.resolve(state.book.outputDir);
      const file = path.resolve(base, String(relativeFile));
      if (file === base || !file.startsWith(base + path.sep)) throw new Error("Review document is outside the book output directory.");
      if (!/\.md$/i.test(file)) throw new Error("Only Markdown review documents can be viewed.");
      security.assertAllowed(file, "review document");
      const html = renderMarkdownWithMath(fs.readFileSync(file, "utf8"));
      const linked = rewriteMarkdownLinks(html, {
        book: state.book,
        file,
        outputRoot,
        token: query.token || "",
      });
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(markdownViewerPage({ book: state.book, file, html: linked }));
    })
  );

  // ---------------------------------------------------------------------------
  // Inputs and configuration
  // ---------------------------------------------------------------------------
  router.get(
    "/api/inputs",
    asyncRoute(async ({ res, query }) => {
      const local = loadLocalSettings();
      const paths = Array.isArray(local.input) ? local.input : local.input ? [local.input] : [];
      let scan = null;
      let scanError = null;
      if (paths.length && local.outputRoot) {
        try {
          scan = scanInputs(paths, query.outputRoot || local.outputRoot, security);
        } catch (err) {
          scanError = err.message;
        }
      }
      json(res, 200, { input: paths, outputRoot: local.outputRoot || null, scan, scanError });
    })
  );
  router.post(
    "/api/inputs/scan",
    asyncRoute(async ({ res, body }) => {
      const local = loadLocalSettings();
      const paths = body.paths || body.input || local.input;
      const outputRoot = body.outputRoot || local.outputRoot;
      json(res, 200, scanInputs(paths, outputRoot, security));
    })
  );
  router.post(
    "/api/inputs/validate",
    asyncRoute(async ({ res, body }) => {
      const local = loadLocalSettings();
      const paths = body.paths || body.input || local.input;
      const outputRoot = body.outputRoot || local.outputRoot;
      const scan = scanInputs(paths, outputRoot, security);
      const validation = await service.validateConfig({
        userConfig: { input: paths, outputRoot, ...(body.settings || {}) },
      });
      json(res, 200, { scan, validation: { ok: validation.ok, errors: validation.errors, warnings: validation.warnings } });
    })
  );
  router.get(
    "/api/config",
    asyncRoute(async ({ res }) => {
      json(res, 200, publicConfig(security));
    })
  );
  router.get(
    "/api/config/defaults",
    asyncRoute(async ({ res }) => {
      const file = path.join(PIPELINE_ROOT, "config", "workflow-defaults.json");
      json(res, 200, JSON.parse(fs.readFileSync(file, "utf8")));
    })
  );
  router.put(
    "/api/config",
    asyncRoute(async ({ res, body }) => {
      json(res, 200, updatePublicSettings(body, security));
    })
  );
  router.post(
    "/api/config/validate",
    asyncRoute(async ({ res, body }) => {
      assertRequestPaths(body);
      const validation = await service.validateConfig({ userConfig: body });
      json(res, 200, {
        ok: validation.ok,
        errors: validation.errors,
        warnings: validation.warnings,
        runId: validation.runId,
        outputRoot: validation.outputRoot,
        books: validation.books,
        modelAssignments: validation.modelAssignments,
        models: validation.models,
        taxonomy: validation.taxonomy,
      });
    })
  );

  // ---------------------------------------------------------------------------
  // Models and assignments
  // ---------------------------------------------------------------------------
  router.get(
    "/api/models",
    asyncRoute(async ({ res }) => {
      json(res, 200, { models: getModels(), defaultModel: getDefaultModel(), assignments: getAssignments() });
    })
  );
  router.post(
    "/api/models",
    asyncRoute(async ({ res, body }) => {
      json(res, 201, saveModel(body));
    })
  );
  router.put(
    "/api/models/:id",
    asyncRoute(async ({ res, params, body }) => {
      json(res, 200, saveModel({ ...body, key: params.id }));
    })
  );
  router.delete(
    "/api/models/:id",
    asyncRoute(async ({ res, params }) => {
      deleteModel(params.id);
      json(res, 200, { ok: true });
    })
  );
  router.post(
    "/api/models/:id/default",
    asyncRoute(async ({ res, params }) => {
      json(res, 200, { ok: true, defaultModel: setDefaultModel(params.id) });
    })
  );
  router.post(
    "/api/models/:id/test",
    asyncRoute(async ({ res, params }) => {
      const model = getRawModel(params.id);
      if (!model) throw new Error(`Model not found: ${params.id}`);
      const cfg = {
        endpoint: model.endpoint,
        apiKey: model.apiKey,
        modelId: model.modelId || model.modelName,
        modelName: model.modelName || model.modelId,
        provider: model.provider,
        transport: model.transport,
        cliModel: model.cliModel,
        cliPath: model.cliPath,
        cliStandalone: model.cliStandalone,
        temperature: model.temperature,
        maxTokens: model.maxOutputTokens || model.maxTokens,
        reasoningId: model.reasoningId || "",
      };
      const result = await testModel(cfg);
      const status = setModelStatus(params.id, {
        status: result.ok ? "available" : "failed",
        detail: result.detail,
      });
      json(res, 200, { ok: result.ok, status: status.status, detail: redactText(result.detail), lastTestedAt: status.lastTestedAt });
    })
  );
  router.get(
    "/api/model-assignments",
    asyncRoute(async ({ res }) => {
      json(res, 200, { roles: REQUIRED_ROLES, assignments: getAssignments(), models: getModels() });
    })
  );
  router.put(
    "/api/model-assignments",
    asyncRoute(async ({ res, body }) => {
      const assignments = body.assignments || body;
      const known = new Set(Object.keys(TASK_TYPES));
      const models = new Set(Object.keys(getRawModelMap()));
      for (const [role, value] of Object.entries(assignments)) {
        if (!REQUIRED_ROLES.includes(role)) throw new Error(`Unknown role: ${role}`);
        if (value !== "auto" && !models.has(value)) throw new Error(`Unknown model for ${role}: ${value}`);
      }
      json(res, 200, { ok: true, assignments: updateAssignments(assignments, { replace: true }) });
    })
  );

  // ---------------------------------------------------------------------------
  // Prompts
  // ---------------------------------------------------------------------------
  router.get(
    "/api/prompts",
    asyncRoute(async ({ res }) => {
      const out = listPrompts();
      json(res, 200, {
        langsmith: getLangSmithPromptStatus(),
        prompts: out.all.map((p) => ({
          id: p.id,
          name: p.name,
          step: p.step,
          role: p.role,
          editable: p.editable,
          version: p.version,
          defaultVersion: p.defaultVersion,
          isOverridden: p.isOverridden,
          modifiedAt: p.modifiedAt,
        })),
      });
    })
  );
  router.get(
    "/api/prompts/:id",
    asyncRoute(async ({ res, params }) => {
      const prompt = getPrompt(params.id);
      if (!prompt) throw new Error(`Prompt not found: ${params.id}`);
      json(res, 200, {
        ...prompt,
        langsmith: getLangSmithPromptInfo(params.id, { prompt }),
      });
    })
  );
  router.put(
    "/api/prompts/:id",
    asyncRoute(async ({ res, params, body }) => {
      const prompt = getPrompt(params.id);
      if (!prompt) throw new Error(`Prompt not found: ${params.id}`);
      if (!prompt.editable) throw new Error(`Prompt ${params.id} is read-only.`);
      if (typeof body.content !== "string") throw new Error("content must be a string.");
      writeLocalPrompt(params.id, body.content);
      const updated = getPrompt(params.id);
      json(res, 200, {
        ...updated,
        langsmithSync: await autoSyncPrompt(updated),
      });
    })
  );
  router.post(
    "/api/prompts/:id/reset",
    asyncRoute(async ({ res, params }) => {
      const prompt = getPrompt(params.id);
      if (!prompt) throw new Error(`Prompt not found: ${params.id}`);
      if (!prompt.editable) throw new Error(`Prompt ${params.id} is read-only.`);
      deleteLocalPrompt(params.id);
      const updated = getPrompt(params.id);
      json(res, 200, {
        ...updated,
        langsmithSync: await autoSyncPrompt(updated),
      });
    })
  );
  router.get(
    "/api/prompts/:id/export",
    asyncRoute(async ({ res, params }) => {
      const prompt = getPrompt(params.id);
      if (!prompt) throw new Error(`Prompt not found: ${params.id}`);
      res.writeHead(200, {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `attachment; filename="${params.id}.md"`,
      });
      res.end(prompt.currentText);
    })
  );
  router.post(
    "/api/prompts/import",
    asyncRoute(async ({ res, body }) => {
      if (!body.id || typeof body.content !== "string") throw new Error("id and content are required.");
      const prompt = getPrompt(body.id);
      if (!prompt) throw new Error(`Prompt not found: ${body.id}`);
      if (!prompt.editable) throw new Error(`Prompt ${body.id} is read-only.`);
      writeLocalPrompt(body.id, body.content);
      const updated = getPrompt(body.id);
      json(res, 200, {
        ...updated,
        langsmithSync: await autoSyncPrompt(updated),
      });
    })
  );
  router.post(
    "/api/prompts/sync",
    asyncRoute(async ({ res, body }) => {
      const payload = body || {};
      const result = await syncAllPrompts({
        force: payload.force === true,
        only: Array.isArray(payload.only) ? payload.only : payload.only ? [payload.only] : undefined,
      });
      json(res, 200, result);
    })
  );

  // ---------------------------------------------------------------------------
  // Taxonomy and validation
  // ---------------------------------------------------------------------------
  router.get(
    "/api/taxonomies",
    asyncRoute(async ({ res }) => {
      json(res, 200, { files: listTaxonomyFiles(), settings: loadLocalSettings().taxonomy || null });
    })
  );
  router.get(
    "/api/taxonomies/:file",
    asyncRoute(async ({ res, params }) => {
      if (!/^[A-Za-z0-9._-]+\.json$/i.test(params.file)) throw new Error("Invalid taxonomy file.");
      const file = path.join(PIPELINE_ROOT, "data", "taxonomy", params.file);
      if (!fs.existsSync(file)) throw new Error("Taxonomy file not found.");
      json(res, 200, JSON.parse(fs.readFileSync(file, "utf8")));
    })
  );
  router.post(
    "/api/taxonomies",
    asyncRoute(async ({ res, body }) => {
      if (!body.file || !/^[A-Za-z0-9._-]+\.json$/i.test(body.file)) throw new Error("A valid .json file name is required.");
      if (!body.content || typeof body.content !== "object") throw new Error("content must be a JSON object.");
      const file = body.file;
      if (Array.isArray(body.content.tree)) {
        const v = validateTaxonomy(body.content);
        if (!v.ok) throw new Error(`Invalid taxonomy: ${v.errors.join("; ")}`);
      } else if (Array.isArray(body.content.types)) {
        const v = validateContentTypes(body.content);
        if (!v.ok) throw new Error(`Invalid content types: ${v.errors.join("; ")}`);
      }
      const target = path.join(PIPELINE_ROOT, "data", "taxonomy", file);
      fs.writeFileSync(target, JSON.stringify(body.content, null, 2) + "\n", "utf8");
      json(res, 200, { ok: true, file, files: listTaxonomyFiles() });
    })
  );
  router.post(
    "/api/workflow/validate",
    asyncRoute(async ({ res, body }) => {
      assertRequestPaths(body);
      const validation = await service.validateConfig({ userConfig: body });
      json(res, 200, {
        ok: validation.ok,
        errors: validation.errors,
        warnings: validation.warnings,
        runId: validation.runId,
        outputRoot: validation.outputRoot,
        books: validation.books,
        modelAssignments: validation.modelAssignments,
        models: validation.models,
        taxonomy: validation.taxonomy,
      });
    })
  );

  // ---------------------------------------------------------------------------
  // Workflow graph and preview
  // ---------------------------------------------------------------------------
  router.get(
    "/api/workflow/graph",
    asyncRoute(async ({ res }) => {
      json(res, 200, service.getWorkflowGraph());
    })
  );
  router.get(
    "/api/workflow/nodes",
    asyncRoute(async ({ res }) => {
      json(res, 200, { nodes: service.getWorkflowGraph().nodes });
    })
  );
  router.get(
    "/api/workflow/nodes/:id",
    asyncRoute(async ({ res, params }) => {
      const nodes = service.getWorkflowGraph().nodes;
      const needle = String(params.id || "");
      const node =
        nodes.find((n) => n.id === needle) ||
        nodes.find((n) => (n.modelRoles || []).some((r) => r.role === needle)) ||
        nodes.find((n) => (n.promptIds || []).includes(needle)) ||
        nodes.find((n) => String(n.label || "").toLowerCase() === needle.toLowerCase());
      if (!node) throw new Error(`Unknown node: ${params.id}`);
      json(res, 200, node);
    })
  );
  const previewHandler = asyncRoute(async ({ res, body }) => {
    assertRequestPaths(body);
    const result = await service.previewRun({ userConfig: body || {} });
    json(res, 200, result);
  });
  router.get("/api/workflow/preview", asyncRoute(async ({ res }) => {
    assertRequestPaths({});
    const result = await service.previewRun({ userConfig: {} });
    json(res, 200, result);
  }));
  router.post("/api/workflow/preview", previewHandler);

  // ---------------------------------------------------------------------------
  // Runs
  // ---------------------------------------------------------------------------
  router.get(
    "/api/runs",
    asyncRoute(async ({ res, query, security: _security }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, { runs: service.listRuns({ outputRoot }), outputRoot });
    })
  );
  router.post(
    "/api/runs",
    asyncRoute(async ({ res, body }) => {
      const userConfig = body.userConfig || body.config || body.settings || body;
      const pathsToCheck = [];
      if (userConfig.input) pathsToCheck.push(...(Array.isArray(userConfig.input) ? userConfig.input : [userConfig.input]));
      if (userConfig.outputRoot) pathsToCheck.push(userConfig.outputRoot);
      if (pathsToCheck.length) security.assertAllowedAll(pathsToCheck, "run path");
      assertRequestPaths(userConfig);
      const mode = body.mode || userConfig.mode || "full";
      const result = await service.startRun({
        cliOptions: {
          mode,
          runId: body.runId || userConfig.runId,
          outputRoot: body.outputRoot || userConfig.outputRoot,
          input: body.input || userConfig.input,
        },
        userConfig,
        wait: false,
        quiet: true,
      });
      json(res, 202, { ok: true, ...result });
    })
  );
  router.get(
    "/api/runs/:runId",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const status = service.getRunStatus({ runId: params.runId, outputRoot });
      const manifest = loadManifest(outputRoot, params.runId);
      json(res, 200, {
        ...status,
        manifest: {
          runId: manifest.runId,
          books: manifest.books,
          crossBook: manifest.crossBook,
          modelAssignments: manifest.modelAssignments,
          promptVersions: manifest.promptVersions,
          taxonomy: manifest.taxonomy,
        },
      });
    })
  );
  for (const action of ["pause", "stop"]) {
    router.post(
      `/api/runs/:runId/${action}`,
      asyncRoute(async ({ res, params, query }) => {
        const outputRoot = requireOutputRoot(query, null, null);
        security.assertAllowed(outputRoot, "outputRoot");
        const result = action === "pause"
          ? await service.pauseRun({ runId: params.runId, outputRoot })
          : await service.stopRun({ runId: params.runId, outputRoot });
        json(res, 202, result);
      })
    );
  }
  router.post(
    "/api/runs/:runId/resume",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 202, await service.resumeRun({ runId: params.runId, outputRoot, wait: false }));
    })
  );
  router.post(
    "/api/runs/:runId/retry",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 202, await service.retryTasks({ runId: params.runId, outputRoot, wait: false }));
    })
  );
  router.post(
    "/api/runs/:runId/tasks/run",
    asyncRoute(async ({ res, params, query, body }) => {
      const outputRoot = requireOutputRoot(query, body, null);
      security.assertAllowed(outputRoot, "outputRoot");
      if (!body.node && !(body.taskIds && body.taskIds.length)) throw new Error("node or taskIds is required.");
      json(res, 202, await service.runSelectedTasks({
        runId: params.runId,
        outputRoot,
        node: body.node,
        taskIds: body.taskIds || [],
        wait: false,
      }));
    })
  );
  router.get(
    "/api/runs/:runId/tasks",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, service.getTaskDetails({
        runId: params.runId,
        outputRoot,
        status: query.status,
        type: query.type,
        bookId: query.bookId,
        step: query.step,
      }));
    })
  );
  router.get(
    "/api/runs/:runId/dependency-graph",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, service.getDependencyGraph({
        runId: params.runId,
        outputRoot,
        spaceId: query.spaceId,
        bookId: query.bookId,
        step: query.step,
        type: query.type,
        status: query.status,
        includeContext: query.includeContext !== "false",
      }));
    })
  );
  router.get(
    "/api/runs/:runId/logs",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const logs = service.getRunLogs({ runId: params.runId, outputRoot, tail: query.tail });
      json(res, 200, {
        files: logs.files,
        lines: logs.lines.map((l) => ({ ...l, line: redactText(l.line) })),
      });
    })
  );
  router.get(
    "/api/runs/:runId/events",
    asyncRoute(async ({ req, res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const paths = service.paths(outputRoot, params.runId);
      attachRunEvents(req, res, { eventsFile: paths.eventsFile, runStateFile: paths.runStateFile });
    })
  );

  // ---------------------------------------------------------------------------
  // Artifacts, overview and statistics
  // ---------------------------------------------------------------------------
  router.get(
    "/api/runs/:runId/artifacts",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const summary = artifactSummary(manifest, params.runId, security);
      json(res, 200, summary);
    })
  );
  router.get(
    "/api/runs/:runId/artifacts/:artifactId",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const rows = getArtifactRows(manifest, params.runId, params.artifactId, query, security);
      json(res, 200, rows);
    })
  );
  router.get(
    "/api/runs/:runId/books/:bookId/overview",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const overview = getOverview(manifest, params.runId, params.bookId, false, security);
      json(res, 200, { ...overview, html: renderOverviewHtml(overview.markdown) });
    })
  );
  router.get(
    "/api/runs/:runId/books/:bookId/overview-cross",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const overview = getOverview(manifest, params.runId, params.bookId, true, security);
      json(res, 200, { ...overview, html: renderOverviewHtml(overview.markdown) });
    })
  );
  router.get(
    "/api/runs/:runId/statistics",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const stats = getStatistics(manifest, params.runId, security);
      json(res, 200, {
        ...stats,
        charts: {
          books: Object.fromEntries(
            (manifest.books || []).map((b) => [
              b.bookId,
              ["question-classification.svg", "question-length.svg", "answer-length.svg", "thinking-length.svg"].map(
                (name) => `/api/runs/${params.runId}/books/${encodeURIComponent(b.bookId)}/charts/${name}?outputRoot=${encodeURIComponent(outputRoot)}`
              ),
            ])
          ),
        },
      });
    })
  );
  router.get(
    "/api/runs/:runId/books/:bookId/charts/:name",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const manifest = loadManifest(outputRoot, params.runId);
      const file = getChartFile(manifest, params.runId, params.bookId, params.name, security);
      res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-cache" });
      fs.createReadStream(file).pipe(res);
    })
  );

  // ---------------------------------------------------------------------------
  // Model evaluation / scoring
  // ---------------------------------------------------------------------------
  router.get(
    "/api/eval/questions",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const { _complete, ...payload } = collectEvaluationQuestions({
        outputRoot,
        bookId: query.book || query.bookId || "",
        runId: query.runId || "",
        chunkIds: query.chunkIds ? String(query.chunkIds).split(",") : [],
        kinds: query.kinds ? String(query.kinds).split(",") : [],
        limit: Number(query.limit) || 0,
      });
      json(res, 200, payload);
    })
  );
  router.get(
    "/api/eval/dashboard",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const split = (value) => String(value || "").split(",").map((v) => v.trim()).filter(Boolean);
      json(res, 200, getEvaluationDashboard({
        outputRoot,
        bookIds: split(query.bookIds || query.books || ""),
        kinds: split(query.kinds || ""),
      }));
    })
  );
  router.get(
    "/api/eval/runs",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const bookId = query.book || query.bookId || "";
      json(res, 200, { runs: listEvaluationRuns({ outputRoot, bookId }), outputRoot, bookId });
    })
  );
  router.post(
    "/api/eval/runs",
    asyncRoute(async ({ res, body }) => {
      const outputRoot = requireOutputRoot(null, body, null);
      security.assertAllowed(outputRoot, "outputRoot");
      if (!body.bookId) throw new Error("bookId is required.");
      const result = await runEvaluation({
        outputRoot,
        bookId: body.bookId,
        runId: body.runId || "",
        questionIds: body.questionIds || [],
        chunkIds: body.chunkIds || [],
        kinds: body.kinds || [],
        limit: Number(body.limit) || 0,
        models: body.models || [],
        judgeModel: body.judgeModel || "",
        temperature: body.temperature,
        judgeTemperature: body.judgeTemperature,
        answerMode: body.answerMode || "source",
        answerMaxTokens: body.answerMaxTokens,
        wait: false,
      });
      json(res, 202, { ok: true, ...result });
    })
  );
  // ---------------------------------------------------------------------------
  // Lean math verification (textbook-lean gate artifacts published per gate id)
  // ---------------------------------------------------------------------------
  router.get(
    "/api/lean/dashboard",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const payload = getLeanDashboard({ outputRoot, bookId: query.book || query.bookId || "", gateId: query.gateId || "" });
      json(res, 200, payload);
    })
  );
  router.get(
    "/api/eval/ds-analysis",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const bookId = query.book || query.bookId || "";
      const evalId = query.evalId || "";
      if (!bookId || !evalId) throw new Error("bookId and evalId are required.");
      const analysis = getDsAnalysis({ outputRoot, bookId, evalId });
      const qwenReview = getQwenWrongAnswerReview({ outputRoot, bookId, evalId });
      json(res, 200, { analysis, qwenReview, outputRoot, bookId, evalId });
    })
  );
  router.post(
    "/api/eval/ds-analysis",
    asyncRoute(async ({ res, body }) => {
      const outputRoot = requireOutputRoot(null, body, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const bookId = body.bookId || "";
      const evalId = body.evalId || "";
      if (!bookId || !evalId) throw new Error("bookId and evalId are required.");
      if (body.stage === "qwen") {
        // Stage 2 is gated: it will refuse unless the DS wrong-answer pass has no
        // question/both/stale/unclassified defects left.
        void runQwenWrongAnswerReview({ outputRoot, bookId, evalId, modelKey: body.model || "qwen4", concurrency: Number(body.concurrency) || 4, force: Boolean(body.force) })
          .catch((e) => console.error("Qwen wrong-answer review failed:", e.code || "", e.message || e));
        json(res, 202, { ok: true, started: true, stage: "qwen", evalId });
        return;
      }
      void runDsErrorAnalysis({ outputRoot, bookId, evalId, modelKey: body.model || "deepseek-v4.1-flash", concurrency: Number(body.concurrency) || 4, force: Boolean(body.force) })
        .catch((e) => console.error("DS post-analysis failed:", e.message || e));
      json(res, 202, { ok: true, started: true, stage: "ds", evalId });
    })
  );

  router.get(
    "/api/eval/runs/:evalId",
    asyncRoute(async ({ res, params, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      json(res, 200, getEvaluationRun({
        outputRoot,
        bookId: query.book || query.bookId,
        evalId: params.evalId,
        model: query.model || "",
        verdict: query.verdict || "",
        kind: query.kind || "",
        chunkId: query.chunkId || "",
        wrongOnly: query.wrongOnly === "true" || query.wrongOnly === "1",
        query: query.query || "",
      }));
    })
  );
  router.post(
    "/api/eval/runs/:evalId/cancel",
    asyncRoute(async ({ res, params, body }) => {
      const outputRoot = requireOutputRoot(null, body, null);
      security.assertAllowed(outputRoot, "outputRoot");
      if (!cancelEvaluation(params.evalId)) throw new Error("Evaluation is not active in this Web process.");
      json(res, 202, { ok: true, evalId: params.evalId, status: "cancelling" });
    })
  );

  // ---------------------------------------------------------------------------
  // Dashboard summary
  // ---------------------------------------------------------------------------
  router.get(
    "/api/dashboard",
    asyncRoute(async ({ res, query }) => {
      const outputRoot = requireOutputRoot(query, null, null);
      security.assertAllowed(outputRoot, "outputRoot");
      const runs = service.listRuns({ outputRoot });
      const latest = runs.find((r) => r.status === "completed") || runs[0] || null;
      let summary = null;
      let failedTasks = [];
      let latestBooks = null;
      if (latest) {
        const manifest = loadManifest(outputRoot, latest.runId);
        latestBooks = (manifest.books || []).length;
        const stats = getStatistics(manifest, latest.runId, security);
        summary = stats.overall || Object.values(stats.books)[0] || null;
        const state = latest.state || (latest.runId ? service.getRunStatus({ runId: latest.runId, outputRoot }).state : null);
        failedTasks = (state && Array.isArray(state.errors) ? state.errors : []).slice(0, 20);
      }
      json(res, 200, {
        outputRoot,
        activeRuns: service.getActiveRuns(),
        recentRuns: runs.slice(0, 12),
        latestCompletedRun: latest,
        summary,
        failedTasks,
        totals: summary
          ? {
              books: latestBooks,
              chunks: summary.dataGeneration?.chunks ?? null,
              knowledge: summary.dataGeneration?.knowledgePoints ?? null,
              questions: summary.dataGeneration?.questionsAccepted ?? null,
              answers: summary.dataGeneration?.answers ?? null,
              thinking: summary.dataGeneration?.thinking ?? null,
              finalQA: summary.dataGeneration?.finalQA ?? null,
            }
          : null,
      });
    })
  );
}

function getRawModelMap() {
  return Object.fromEntries(getModels().map((m) => [m.key, m]));
}

module.exports = { registerApi, redactText };

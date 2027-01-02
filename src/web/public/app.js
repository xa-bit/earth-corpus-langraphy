/* Earth Corpus LangGraphy — Web Control Center (plain JS, no build step). */
(() => {
  "use strict";

  const state = {
    config: null,
    token: localStorage.getItem("eclWebToken") || "",
    route: "/dashboard",
    runs: [],
    graph: null,
    graphMode: "",
    graphModeChosen: false,
    sidebarCollapsed: false,
    graphInstance: null,
    graphRunId: null,
    graphSelected: "knowledgeChunk",
    graphInstanceSelected: null,
    graphInstanceSpace: "",
    graphInstanceStep: "",
    graphInstanceStatus: "",
    graphTasks: [],
    promptId: null,
    promptDetail: null,
    editingModel: null,
    inputScan: null,
    inputValidation: null,
    runMonitor: null,
    eventSource: null,
    artifactRunId: null,
    artifactType: "knowledge",
    artifactRows: [],
    artifactChunkId: null,
    artifactRuns: [],
    artifactQuery: "",
    localPreviewBook: "",
    localPreviewRun: "",
    localPreviewChunk: "",
    localPreviewOutputRoot: "",
    texErrOutputRoot: "",
    texErrStatus: "all",
    chunkReviewOutputRoot: "",
    chunkReview: null,
    chunkReviewFilter: "all",
    chunkReviewSearch: "",
    chunkReviewSelected: "",
    chunkReviewReviewed: {},
    chunkReviewSelectedByRun: {},
    logicPreviewBook: "",
    logicPreviewRun: "",
    logicPreviewOutputRoot: "",
    evalOutputRoot: "",
    evalBook: "",
    evalRun: "",
    evalChunkIds: "",
    evalLimit: 0,
    evalQuestions: [],
    evalSelected: new Set(),
    evalRuns: [],
    evalCurrentId: "",
    evalPoll: null,
    evalFilters: { model: "", kind: "", verdict: "", wrongOnly: false, query: "" },
    evalRegistry: [],
    evalDefaultModel: "",
    evalView: null,
    evalDashboard: null,
    evalRenderedView: null,
    evalDsPost: null,
    evalQwenReview: null,
    evalSavedScopeKey: null,
    evalSelection: new Set(),
    evalSelectionSig: "",
    evalRunModels: null,
    evalRunSettings: null,
    evalLastRenderedAt: 0,
    nodeInfoSelected: "",
    statsRunId: null,
    statsBookId: null,
    stats: null,
  };

  try {
    state.sidebarCollapsed = localStorage.getItem("eclSidebarCollapsed") === "1";
    state.chunkReviewReviewed = JSON.parse(localStorage.getItem("eclChunkReviewReviewedV1") || "{}") || {};
    state.chunkReviewSelectedByRun = JSON.parse(localStorage.getItem("eclChunkReviewSelectedV1") || "{}") || {};
  } catch {
    /* storage unavailable: collapse still works for this page session */
  }

  let activeViewEpoch = 0;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function isActiveView(content) {
    return !!content && content === $("#content") && content.dataset.viewEpoch === String(activeViewEpoch);
  }

  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (v) => {
    if (!v) return "—";
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
  };
  const fmtNum = (v) => (v == null || v === "" ? "—" : Number(v).toLocaleString());
  const statusClass = (status) => {
    const s = String(status || "").toLowerCase();
    if (["completed", "succeeded", "available", "ok", "ready", "valid", "correct"].includes(s)) return "green";
    if (["failed", "blocked", "error", "unavailable", "wrong"].includes(s)) return "red";
    if (["running", "active"].includes(s)) return "blue";
    if (["paused", "partial", "pending", "retrying", "cancelling"].includes(s)) return "amber";
    if (["stopped", "cancelled"].includes(s)) return "gray";
    return "gray";
  };
  const badge = (status) => `<span class="badge ${statusClass(status)}">${esc(status || "unknown")}</span>`;
  const qs = (params) =>
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

  function toast(message, kind = "") {
    let stack = $(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  async function api(path, opts = {}, retried = false) {
    const headers = { ...(opts.headers || {}) };
    if (state.token) headers["X-Web-Token"] = state.token;
    if (opts.body !== undefined && !headers["content-type"]) headers["content-type"] = "application/json";
    const res = await fetch(path, {
      method: opts.method || "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    if (res.status === 401 && !retried) {
      const token = window.prompt("This Web Control Center requires a token. Enter ECL_WEB_TOKEN:");
      if (token) {
        state.token = token.trim();
        localStorage.setItem("eclWebToken", state.token);
        return api(path, opts, true);
      }
    }
    const contentType = res.headers.get("content-type") || "";
    const payload = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const message = payload && typeof payload === "object" ? payload.error || payload.message : String(payload);
      throw new Error(message || `HTTP ${res.status}`);
    }
    return payload;
  }

  function downloadText(filename, text, mime = "text/plain") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function loadConfig() {
    state.config = await api("/api/config");
  }

  async function saveConfigPatch(patch, message = "Configuration saved.") {
    state.config = await api("/api/config", { method: "PUT", body: patch });
    toast(message, "ok");
    updateTopbar();
  }

  function getOutputRoot() {
    return (state.config && state.config.settings && state.config.settings.outputRoot) || "";
  }

  function settings() {
    return (state.config && state.config.settings) || {};
  }

  function updateTopbar() {
    const meta = $("#topbarMeta");
    if (!meta) return;
    const root = getOutputRoot();
    meta.innerHTML = `<span>${esc(state.config ? state.config.pipelineRoot : "")}</span><span>Output: <span class="mono">${esc(root || "not set")}</span></span>`;
  }

  const NAV = [
    {
      label: "Main",
      items: [{ href: "#/dashboard", label: "Dashboard" }],
    },
    {
      label: "Workflow",
      items: [
        { href: "#/workflow/preview", label: "Run Plan Preview" },
        { href: "#/workflow/graph", label: "Workflow Graph" },
        { href: "#/workflow/nodes", label: "Node Info" },
        { href: "#/workflow/logic-preview", label: "Logic Understanding" },
        { href: "#/workflow/local-preview", label: "Local Stage Preview" },
        { href: "#/workflow/chunk-review", label: "Chunk Review" },
        { href: "#/workflow/artifact-preview", label: "Artifact Preview" },
        { href: "#/workflow/textbook-errors", label: "Textbook Errors" },
      ],
    },
    {
      label: "Configuration",
      items: [
        { href: "#/config/input", label: "Input & Books" },
        { href: "#/config/chunk", label: "Chunk Settings" },
        { href: "#/config/knowledge", label: "Knowledge Settings" },
        { href: "#/config/question", label: "Question Settings" },
        { href: "#/config/cross", label: "Cross-chunk Settings" },
        { href: "#/config/models", label: "LLM Models" },
        { href: "#/config/assignments", label: "Model Assignments" },
        { href: "#/config/prompts", label: "Prompts" },
        { href: "#/config/taxonomy", label: "Taxonomy" },
      ],
    },
    {
      label: "Runs",
      items: [
        { href: "#/runs/active", label: "Active Runs" },
        { href: "#/runs/history", label: "Run History" },
      ],
    },
    {
      label: "Run Artifacts",
      items: [
        { href: "#/artifacts/chunks", label: "Chunks" },
        { href: "#/artifacts/knowledge", label: "Knowledge Points" },
        { href: "#/artifacts/answers", label: "Answers" },
        { href: "#/artifacts/thinking", label: "Thinking" },
        { href: "#/artifacts/overview", label: "Overview" },
      ],
    },
    {
      label: "Analytics",
      items: [{ href: "#/statistics", label: "Statistics" }, { href: "#/workflow/eval", label: "Model Eval" }, { href: "#/workflow/eval/benchmark", label: "Benchmark" }],
    },
    {
      label: "System",
      items: [
        { href: "#/system/environment", label: "Environment" },
        { href: "#/system/logs", label: "Logs" },
        { href: "#/system/about", label: "About" },
      ],
    },
  ];

  function renderShell() {
    const collapsed = state.sidebarCollapsed === true;
    const nav = NAV.map(
      (group) => `
      <div class="nav-group">
        <div class="nav-label">${esc(group.label)}</div>
        <div class="nav">
          ${group.items.map((item) => `<a href="${item.href}" data-href="${item.href.slice(1)}" title="${esc(item.label)}" aria-label="${esc(item.label)}"><span class="dot"></span><span class="nav-text">${esc(item.label)}</span></a>`).join("")}
        </div>
      </div>`
    ).join("");
    $("#app").innerHTML = `
      <div class="shell${collapsed ? " sidebar-collapsed" : ""}">
        <aside class="sidebar">
          <div class="brand">
            <button type="button" class="sidebar-toggle" id="sidebarToggle" title="${collapsed ? "Expand sidebar" : "Collapse sidebar"}" aria-label="${collapsed ? "Expand sidebar" : "Collapse sidebar"}" aria-expanded="${collapsed ? "false" : "true"}">${collapsed ? "»" : "«"}</button>
            <div class="brand-copy">
              <div class="brand-kicker">Earth Corpus LangGraphy</div>
              <div class="brand-title">Workflow Control Center</div>
              <div class="brand-sub">Standalone scientific corpus pipeline</div>
            </div>
          </div>
          ${nav}
          <div class="sidebar-footer">
            <div><strong>${esc(state.config ? state.config.defaultModel || "no default model" : "loading")}</strong></div>
            <div>Standalone runtime · CLI + Web</div>
          </div>
        </aside>
        <div class="main-wrap">
          <header class="topbar">
            <div class="topbar-title" id="topbarTitle">Dashboard</div>
            <div class="topbar-meta" id="topbarMeta"></div>
          </header>
          <main class="content" id="content"><div class="empty">Loading…</div></main>
        </div>
      </div>`;
    $("#sidebarToggle").addEventListener("click", () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try {
        localStorage.setItem("eclSidebarCollapsed", state.sidebarCollapsed ? "1" : "0");
      } catch {
        /* storage unavailable: still toggle this session */
      }
      $(".shell").classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
      const button = $("#sidebarToggle");
      button.textContent = state.sidebarCollapsed ? "»" : "«";
      const label = state.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar";
      button.title = label;
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-expanded", state.sidebarCollapsed ? "false" : "true");
      window.dispatchEvent(new Event("resize"));
    });
    window.addEventListener("hashchange", renderRoute);
  }

  function markActiveNav(route) {
    $$(".nav a").forEach((a) => {
      const target = a.dataset.href;
      const active =
        route === target ||
        (target === "/config/input" && route === "/dashboard" && false) ||
        (route.startsWith("/runs/") && target === "/runs/history") ||
        (target === "/workflow/graph" && (route.startsWith("/workflow/graph") || route.startsWith("/workflow/runtime-graph"))) ||
        (route.startsWith("/artifacts/overview") && target === "/artifacts/overview");
      a.classList.toggle("active", active);
    });
  }

  function setTitle(title) {
    const el = $("#topbarTitle");
    if (el) el.textContent = title;
  }

  function pageHead(title, sub, actions = "") {
    return `<div class="page-head"><div><h1 class="page-title">${esc(title)}</h1><div class="page-sub">${sub || ""}</div></div><div class="row">${actions}</div></div>`;
  }

  function warningsBlock(warnings, errors) {
    let out = "";
    if (errors && errors.length) {
      out += `<div class="notice error"><strong>Blocking errors</strong><ul class="error-list">${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
    }
    if (warnings && warnings.length) {
      out += `<div class="notice warn" style="margin-top:8px"><strong>Warnings</strong><ul class="warning-list">${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>`;
    }
    return out;
  }

  function field(label, id, type, value, hint = "", attrs = "") {
    return `<div class="field"><label for="${esc(id)}">${esc(label)}</label><input id="${esc(id)}" type="${esc(type)}" value="${esc(value == null ? "" : value)}" ${attrs}>${hint ? `<div class="hint">${esc(hint)}</div>` : ""}</div>`;
  }

  function check(id, label, checked, hint = "", disabled = false) {
    return `<label class="checkline"><input type="checkbox" id="${esc(id)}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}><span><strong>${esc(label)}</strong>${hint ? `<br><span class="hint">${esc(hint)}</span>` : ""}</span></label>`;
  }

  function selectField(label, id, options, value, hint = "") {
    return `<div class="field"><label for="${esc(id)}">${esc(label)}</label><select id="${esc(id)}">${options
      .map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? "selected" : ""}>${esc(o.label)}</option>`)
      .join("")}</select>${hint ? `<div class="hint">${esc(hint)}</div>` : ""}</div>`;
  }

  function sectionNav() {
    const links = [
      ["#/config/input", "Input"],
      ["#/config/chunk", "Chunk"],
      ["#/config/knowledge", "Knowledge"],
      ["#/config/question", "Question"],
      ["#/config/cross", "Cross-chunk"],
      ["#/config/models", "Models"],
      ["#/config/assignments", "Assignments"],
      ["#/config/prompts", "Prompts"],
      ["#/config/taxonomy", "Taxonomy"],
    ];
    return `<div class="tabs">${links.map(([href, label]) => `<a class="tab" href="${href}">${label}</a>`).join("")}</div>`;
  }

  async function refreshRuns() {
    const root = getOutputRoot();
    if (!root) {
      state.runs = [];
      return [];
    }
    const data = await api(`/api/runs?${qs({ outputRoot: root })}`);
    state.runs = data.runs || [];
    return state.runs;
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  async function pageDashboard(content) {
    setTitle("Dashboard");
    const sys = await api("/api/system/status");
    let dash = null;
    let error = null;
    try {
      dash = await api("/api/dashboard");
    } catch (err) {
      error = err.message;
    }
    if (!isActiveView(content)) return;
    const totals = (dash && dash.totals) || {};
    const summary = (dash && dash.summary) || null;
    const dataGeneration = (summary && summary.dataGeneration) || {};
    const latest = dash && dash.latestCompletedRun;
    const cards = [
      ["Books", totals.books, "In the latest run"],
      ["Chunks", totals.chunks, "Chapter-aware chunks"],
      ["Knowledge", totals.knowledge, "Extracted knowledge points"],
      ["Questions", totals.questions, "Accepted questions"],
      ["Answers", totals.answers, "Accepted answers"],
      ["Thinking", totals.thinking, "Accepted thinking sections"],
      ["Final QA", totals.finalQA, "Completed final records"],
      ["Active runs", (sys.activeRuns || []).length, "Currently in this server"],
    ];
    content.innerHTML = `
      ${pageHead("Dashboard", "Live state from workflow artifacts and run state. No demo or placeholder numbers.", `<span class="badge gray">v${esc(sys.version)}</span><button class="btn" id="dashRefresh">Refresh</button>`)}
      ${
        error
          ? `<div class="notice warn"><strong>Output root is not ready.</strong><div class="small">${esc(error)}</div><div style="margin-top:8px"><a class="btn sm" href="#/config/input">Configure Input & Books</a></div></div>`
          : ""
      }
      <div class="grid grid-4" style="margin-top:14px">
        ${cards.map(([label, value, sub]) => `<div class="stat"><div class="stat-label">${esc(label)}</div><div class="stat-value">${fmtNum(value)}</div><div class="stat-sub">${esc(sub)}</div></div>`).join("")}
      </div>
      <div class="grid grid-2" style="margin-top:16px">
        <div class="card">
          <div class="card-title">Latest completed run</div>
          <div class="card-sub">${latest ? `Run ${esc(latest.runId)}` : "No completed run yet."}</div>
          ${latest ? `<dl class="kv">
            <dt>Status</dt><dd>${badge(latest.status)}</dd>
            <dt>Updated</dt><dd>${esc(fmtDate(latest.updatedAt))}</dd>
            <dt>Tasks</dt><dd>${esc(JSON.stringify((latest.taskStatus && latest.taskStatus.byStatus) || {}))}</dd>
            <dt>Data generation</dt><dd>${esc(JSON.stringify({
              chunks: dataGeneration.chunks,
              basic: dataGeneration.basicQuestions,
              single: dataGeneration.singleQuestions,
              counterexample: dataGeneration.counterexampleQuestions,
              counterexampleDetected: `${dataGeneration.counterexampleAnswersDetected ?? 0}/${dataGeneration.counterexampleAnswersEvaluated ?? 0}`,
              cross: dataGeneration.crossQuestions,
              finalQA: dataGeneration.finalQA,
            }))}</dd>
          </dl>
          <div class="row" style="margin-top:10px"><a class="btn primary sm" href="#/runs/${esc(latest.runId)}">Open Run Monitor</a><a class="btn sm" href="#/artifacts/overview">Open Overview</a></div>` : ""}
        </div>
        <div class="card">
          <div class="card-title">Active runs</div>
          <div class="card-sub">Runs currently owned by this Web service.</div>
          ${(sys.activeRuns || []).length
            ? `<div class="table-wrap"><table><thead><tr><th>Run</th><th>Mode</th><th>Started</th></tr></thead><tbody>${sys.activeRuns
                .map((r) => `<tr class="clickable" data-run-open="${esc(r.runId)}"><td class="mono">${esc(r.runId)}</td><td>${esc(r.mode)}</td><td>${esc(fmtDate(r.startedAt))}</td></tr>`)
                .join("")}</tbody></table></div>`
            : `<div class="empty">No active in-process runs.</div>`}
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-title">Recent runs</div>
        ${dash && dash.recentRuns && dash.recentRuns.length
          ? `<div class="table-wrap"><table><thead><tr><th>Run</th><th>Status</th><th>Updated</th><th>Tasks</th><th></th></tr></thead><tbody>${dash.recentRuns
              .map((r) => `<tr><td class="mono">${esc(r.runId)}</td><td>${badge(r.status)}</td><td>${esc(fmtDate(r.updatedAt))}</td><td class="small">${esc(JSON.stringify((r.taskStatus && r.taskStatus.byStatus) || {}))}</td><td><a class="btn sm" href="#/runs/${esc(r.runId)}">Monitor</a></td></tr>`)
              .join("")}</tbody></table></div>`
          : `<div class="empty">No runs yet. Configure a run plan from Runs / Preview.</div>`}
      </div>
      ${
        dash && dash.failedTasks && dash.failedTasks.length
          ? `<div class="card" style="margin-top:16px"><div class="card-title">Recent failed / blocked tasks</div><div class="table-wrap"><table><thead><tr><th>Task</th><th>Type</th><th>Status</th><th>Message</th></tr></thead><tbody>${dash.failedTasks
              .map((t) => `<tr><td class="mono small">${esc(t.taskId)}</td><td>${esc(t.type)}</td><td>${badge(t.status)}</td><td class="small">${esc(t.message || "")}</td></tr>`)
              .join("")}</tbody></table></div></div>`
          : ""
      }`;
    $("#dashRefresh")?.addEventListener("click", () => renderRoute());
    $$("[data-run-open]").forEach((row) => row.addEventListener("click", () => (location.hash = `#/runs/${row.dataset.runOpen}`)));
  }

  // ---------------------------------------------------------------------------
  // Input & Books
  // ---------------------------------------------------------------------------
  async function pageInput(content) {
    setTitle("Input & Books");
    const s = settings();
    const inputs = Array.isArray(s.input) ? s.input : s.input ? [s.input] : [];
    const scan = state.inputScan;
    const validation = state.inputValidation;
    content.innerHTML = `
      ${pageHead("Input & Books", "Select Markdown files or folders and map them to per-book output directories. Local paths are validated against <code>ECL_ALLOWED_ROOTS</code> and the project root.", `<a class="btn" href="#/workflow/preview">Run Plan Preview</a>`)}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          <div class="field full"><label for="inputPaths">Input Markdown files or folders (one per line)</label><textarea id="inputPaths" class="mono" spellcheck="false">${esc(inputs.join("\n"))}</textarea><div class="hint">File stem becomes the book ID. A folder is scanned recursively for .md files; duplicate book names are rejected.</div></div>
          ${field("Output root", "outputRoot", "text", s.outputRoot || "", "Must exist or be creatable inside the allowed roots.", `class="mono"`)}
          <div class="field"><label>Output mapping</label><div class="notice">Input <code>Book A.md</code> → expected directory <code>&lt;outputRoot&gt;/Book A/</code></div></div>
          <div class="field full">${check("createMissing", "Create missing book directories", !!(s.run && s.run.createMissingBookDirs), "Off by default: a missing book directory is a blocking error.")}</div>
        </div>
        <div class="row" style="margin-top:14px">
          <button class="btn" id="scanInputs">Scan</button>
          <button class="btn" id="validateInputs">Validate</button>
          <button class="btn primary" id="saveInputs">Save Input Settings</button>
        </div>
      </div>
      <div id="inputScanView" style="margin-top:16px"></div>
      <div id="inputValidationView" style="margin-top:16px"></div>`;
    const paths = () =>
      $("#inputPaths")
        .value.split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
    const body = () => ({
      paths: paths(),
      outputRoot: $("#outputRoot").value.trim(),
      settings: { run: { createMissingBookDirs: $("#createMissing").checked } },
    });
    function renderScan() {
      const view = $("#inputScanView");
      if (!view || !state.inputScan) return;
      const scanData = state.inputScan;
      view.innerHTML = `<div class="card"><div class="card-title">File mapping</div><div class="card-sub">${scanData.files.length} Markdown file(s), output root <span class="mono">${esc(scanData.outputRoot)}</span></div>
        ${scanData.duplicates.length ? `<div class="notice error">Duplicate book names: ${scanData.duplicates.map((d) => esc(d.bookId)).join(", ")}</div>` : ""}
        ${scanData.missingBookDirs.length ? `<div class="notice warn">Missing book directories: ${scanData.missingBookDirs.map((d) => esc(d)).join(", ")}</div>` : ""}
        <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Book ID</th><th>Input file</th><th>Size</th><th>Expected output directory</th><th>Book dir</th></tr></thead><tbody>
          ${scanData.files.map((f) => `<tr><td class="mono">${esc(f.bookId)}</td><td>${esc(f.inputPath)}</td><td>${fmtNum(f.size)}</td><td class="mono small">${esc(f.outputDir)}</td><td>${f.bookDirExists ? "present" : "missing"}</td></tr>`).join("")}
        </tbody></table></div></div>`;
    }
    function renderValidation() {
      const view = $("#inputValidationView");
      if (!view || !state.inputValidation) return;
      const v = state.inputValidation.validation;
      view.innerHTML = `<div class="card"><div class="card-title">Configuration check</div>${v.ok ? `<div class="notice ok">Configuration is valid.</div>` : warningsBlock(v.warnings, v.errors)}</div>`;
    }
    renderScan();
    renderValidation();
    $("#scanInputs").addEventListener("click", async () => {
      try {
        state.inputScan = await api("/api/inputs/scan", { method: "POST", body: body() });
        renderScan();
      } catch (err) {
        toast(err.message, "error");
      }
    });
    $("#validateInputs").addEventListener("click", async () => {
      try {
        state.inputValidation = await api("/api/inputs/validate", { method: "POST", body: body() });
        state.inputScan = state.inputValidation.scan;
        renderScan();
        renderValidation();
      } catch (err) {
        toast(err.message, "error");
      }
    });
    $("#saveInputs").addEventListener("click", async () => {
      try {
        await saveConfigPatch({
          input: paths(),
          outputRoot: $("#outputRoot").value.trim(),
          run: { createMissingBookDirs: $("#createMissing").checked },
        });
        renderRoute();
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Chunk / Knowledge / Question / Cross settings
  // ---------------------------------------------------------------------------
  function numberValue(id) {
    const raw = $(`#${id}`).value.trim();
    return raw === "" ? null : Number(raw);
  }

  async function pageChunk(content) {
    setTitle("Chunk Settings");
    const c = settings().chunk || {};
    content.innerHTML = `
      ${pageHead("Chunk Settings", "Chapter-boundary chunking is deterministic. Use length-based packing (current default) or section-first structural chunks for human review. In section mode, each unique numbered section becomes one chunk; sections below the preview-only threshold, all exercise blocks and front/back matter are grouped into one preview-only chunk that is never processed.")}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          <div class="field"><label for="chunkSplitMode">Chunking mode</label><select id="chunkSplitMode"><option value="length" ${(c.splitMode || "length") !== "section" ? "selected" : ""}>Length-based chapter packing (md-chunks-factual)</option><option value="section" ${(c.splitMode || "length") === "section" ? "selected" : ""}>Section-first structural chunks (one chunk per numbered section)</option></select><div class="hint">Section mode ignores target/min/max: each N.M (and appendix A.x/B.x/C.x) is one chunk; chapter intro joins its first section.</div></div>
          ${field("Preview-only threshold (chars)", "chunkSkipBelow", "number", c.skipBelowChars ?? 1000, "Section mode only: sections shorter than this are grouped into the single preview-only chunk (never processed).")}
          <div class="field full">${check("chunkFormulaMerge", "Scan short sections for formulas and merge into the preceding section", c.shortSectionFormulaMerge !== false, "Section mode only. ON: a short (< threshold) section containing a formula is appended to the nearest preceding processable section of the same chapter/appendix; if none exists it is kept as its own chunk. OFF: all short sections go to the preview-only chunk.")}</div>
          ${field("Target chunk size", "chunkTarget", "number", c.targetChunkSize ?? 3000, "Length mode guide. Ignored by section mode.")}
          ${field("Maximum chunk size", "chunkMax", "number", c.maxChunkSize ?? 4500, "Length mode upper bound. Ignored by section mode (long sections are kept whole and flagged for review).")}
          ${field("Minimum chunk size", "chunkMin", "number", c.minChunkSize ?? 1500, "Length mode lower target. Ignored by section mode.")}
          ${field("Chunk size unit", "chunkUnit", "text", c.chunkSizeUnit || "characters", "The bundled chunker uses characters.", "readonly")}
          <div class="field full">${check("preserveStructure", "Preserve complete chapter structure", c.preserveChapterStructure !== false, "Keep chapter boundaries and source offsets.")}</div>
          <div class="field full">${check("allowCrossSmall", "Allow cross-small-chapter merging", c.allowCrossSmallChapters === true, "Bundled chunker policy; currently reported as a configuration indicator.")}</div>
          <div class="field full">${check("allowCrossLarge", "Allow crossing large chapters (advanced, must be false)", false, "Fixed false: the standalone chapter-boundary chunker rejects crossing large chapters.", true)}</div>
        </div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="saveChunk">Save Chunk Settings</button><a class="btn" href="#/config/knowledge">Next: Knowledge</a></div>
      </div>`;
    $("#saveChunk").addEventListener("click", async () => {
      try {
        await saveConfigPatch({
          chunk: {
            splitMode: $("#chunkSplitMode").value,
            skipBelowChars: numberValue("chunkSkipBelow"),
            shortSectionFormulaMerge: $("#chunkFormulaMerge").checked,
            targetChunkSize: numberValue("chunkTarget"),
            maxChunkSize: numberValue("chunkMax"),
            minChunkSize: numberValue("chunkMin"),
            chunkSizeUnit: "characters",
            preserveChapterStructure: $("#preserveStructure").checked,
            allowCrossSmallChapters: $("#allowCrossSmall").checked,
            allowCrossLargeChapters: $("#allowCrossLarge").checked,
          },
        });
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  async function pageKnowledge(content) {
    setTitle("Knowledge Settings");
    const k = settings().knowledge || {};
    content.innerHTML = `
      ${pageHead("Knowledge Settings", "Windowed extraction works on complete paragraphs, verifies source evidence, and tracks coverage from the start to the end of every chunk.")}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          ${field("Knowledge point interval (chars per point)", "knowledgeInterval", "number", k.knowledgePointInterval ?? 2000, "Used to derive the quota per window.")}
          ${field("Window paragraph overlap", "knowledgeOverlap", "number", k.windowOverlapParagraphs ?? 0, "Number of complete paragraphs reused between adjacent windows.")}
          ${field("Max validation retries", "knowledgeRetries", "number", k.maxValidationRetries ?? "", "Empty uses run.maxValidationRetries.")}
          ${field("Maximum windows per chunk (reserved)", "knowledgeMaxWindows", "number", k.maxWindowsPerChunk ?? 0, "0 = no additional limit; current chunker drives window count.")}
          <div class="field full">${check("knowledgeValue", "Enable knowledge value judgment", k.valueCheck !== false)}</div>
          <div class="field full">${check("knowledgeFormat", "Enable knowledge format / source-evidence check", k.formatCheck !== false)}</div>
          <div class="field full">${check("knowledgeStrictCoverage", "Fail a chunk when coverage is incomplete", k.strictCoverage !== false, "If off, coverage gaps are recorded but do not fail the task.")}</div>
        </div>
        <div class="notice" style="margin-top:12px">Every knowledge point carries <code>sourceParagraphs</code> / <code>sourceEvidence</code> from the original chunk. Window coverage is written to <code>knowledge-windows.jsonl</code> and the per-chunk coverage file.</div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="saveKnowledge">Save Knowledge Settings</button><a class="btn" href="#/config/question">Next: Question</a></div>
      </div>`;
    $("#saveKnowledge").addEventListener("click", async () => {
      try {
        await saveConfigPatch({
          knowledge: {
            knowledgePointInterval: numberValue("knowledgeInterval"),
            windowOverlapParagraphs: numberValue("knowledgeOverlap"),
            maxValidationRetries: numberValue("knowledgeRetries"),
            maxWindowsPerChunk: numberValue("knowledgeMaxWindows"),
            valueCheck: $("#knowledgeValue").checked,
            formatCheck: $("#knowledgeFormat").checked,
            strictCoverage: $("#knowledgeStrictCoverage").checked,
          },
        });
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  function errorMessage(err) {
    return err && err.message ? err.message : String(err);
  }

  async function pageQuestion(content) {
    setTitle("Question Settings");
    const q = settings().question || {};
    content.innerHTML = `
      ${pageHead("Question Settings", "Basic and Single are independent strategies. Basic questions are the only strategy that waits for Basic-only deduplication. Single plans include the base plan(s) plus conditional math-track aspect plans for linked math targets; Counterexample Single questions are normal-looking questions with one intentional false premise for answer-time detection.")}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          <div class="field full">${check("qBasic", "Enable Basic question generation", q.basic !== false)}</div>
          <div class="field full">${check("qSingle", "Enable Single knowledge-point question generation", q.single !== false)}</div>
          <div class="field full">${check("qCounterexample", "Generate counterexample Single questions", q.counterexample !== false, "Normal-looking questions with one intentional false premise; the answerer is not told it is a counterexample.")}</div>
          <div class="field full">${check("qCounterexampleCheck", "Validate counterexample construction", q.counterexampleCheck !== false, "Uses a dedicated auditor instead of the normal scientific-value check.")}</div>
          <div class="field full">${check("qValue", "Enable per-question value judgment", q.valueCheck !== false)}</div>
          <div class="field full">${check("qFormat", "Enable format / independence check", q.formatCheck !== false)}</div>
          <div class="field full">${check("qLeakage", "Enable source-leakage check", q.leakageCheck !== false)}</div>
          <div class="field full">${check("qDedup", "Enable Basic-only deduplication", q.basicDedup !== false, "Within-chunk + whole-book prompts from the migrated chunks-q-factual logic.")}</div>
          <div class="field full">${check("qMathTrack", "Enable math-track aspect plans for Single questions", q.mathTrack !== false, "For each math target linked to a knowledge point, generate conditional Single plans for supported aspects (up to the configured cap).")}</div>
          ${field("Basic plan cap", "qBasicMax", "number", q.basicMaxPlans ?? 0, "0 = use all plans produced by the Basic planner.")}
          ${field("Base Single plan count", "qSingleMax", "number", q.singleMaxPlans ?? 1, "Base non-aspect Single plans per knowledge point (1-5); math aspect plans are added conditionally.")}
          ${field("Max math aspects", "qMathMaxAspects", "number", q.mathMaxAspects ?? 3, "Maximum aspect plans per linked math target (1-3, from the reference chunks-q-factual rule).")}
          ${field("Counterexample count", "qCounterexampleMax", "number", q.counterexampleMaxPlans ?? 1, "Counterexample Single questions per knowledge point (0-3).")}
          ${field("Max validation retries", "qRetries", "number", q.maxValidationRetries ?? "", "Empty uses run.maxValidationRetries.")}
        </div>
        <div class="notice" style="margin-top:12px">Basic and Single prompts, models, and checks are configured separately through <a href="#/config/assignments">Model Assignments</a> and <a href="#/config/prompts">Prompts</a>.</div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="saveQuestion">Save Question Settings</button><a class="btn" href="#/config/cross">Next: Cross-chunk</a></div>
      </div>`;
    $("#saveQuestion").addEventListener("click", async () => {
      try {
        await saveConfigPatch({
          question: {
            basic: $("#qBasic").checked,
            single: $("#qSingle").checked,
            counterexample: $("#qCounterexample").checked,
            counterexampleCheck: $("#qCounterexampleCheck").checked,
            valueCheck: $("#qValue").checked,
            formatCheck: $("#qFormat").checked,
            leakageCheck: $("#qLeakage").checked,
            basicDedup: $("#qDedup").checked,
            basicMaxPlans: numberValue("qBasicMax"),
            singleMaxPlans: numberValue("qSingleMax"),
            mathTrack: $("#qMathTrack").checked,
            mathMaxAspects: numberValue("qMathMaxAspects"),
            counterexampleMaxPlans: numberValue("qCounterexampleMax"),
            maxValidationRetries: numberValue("qRetries"),
          },
        });
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  async function pageCross(content) {
    setTitle("Cross-chunk Settings");
    const c = settings().cross || {};
    const pairing = settings().pairing || {};
    content.innerHTML = `
      ${pageHead("Cross-chunk Settings", "All allowed chunk pairs are considered; chunks are paired with themselves skipped and A–B processed once. No similarity pre-filter is used.")}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          <div class="field full">${check("crossEnabled", "Enable cross-chunk branch", c.enabled !== false)}</div>
          <div class="field full">${check("crossSame", "Pair chunks within the same book", c.sameBook !== false)}</div>
          <div class="field full">${check("crossBook", "Pair chunks across different books", c.crossBook !== false)}</div>
          <div class="field full">${check("crossTitle", "Use title-only pair screening", c.titleScreen !== false, "If off, pairs go directly to relation analysis after both knowledge tasks. No embedding pre-filter is ever used.")}</div>
          <div class="field full">${check("crossKnowValue", "Cross knowledge value check", c.knowledgeValueCheck !== false)}</div>
          <div class="field full">${check("crossKnowFormat", "Cross knowledge format / traceability check", c.knowledgeFormatCheck !== false)}</div>
          <div class="field full">${check("crossQValue", "Cross question value check", c.questionValueCheck !== false)}</div>
          <div class="field full">${check("crossNecessity", "Two-chunk necessity check", c.necessityCheck !== false)}</div>
          <div class="field full">${check("crossQFormat", "Cross question format / independence check", c.questionFormatCheck !== false)}</div>
          <div class="field full">${check("crossQLeakage", "Cross question leakage check", c.questionLeakageCheck !== false)}</div>
          ${field("Max concurrent cross tasks", "crossConcurrency", "number", c.maxConcurrency ?? 0, "0 = use global run.maxConcurrency.")}
          ${field("Cross task batch size", "crossBatch", "number", c.batchSize ?? 0, "Used as a cross-worker cap when maxConcurrency is 0.")}
          ${field("Max validation retries", "crossRetries", "number", c.maxValidationRetries ?? "", "Empty uses run.maxValidationRetries.")}
          ${field("Max pair guard", "maxPairs", "number", pairing.maxPairs ?? 0, "0 = exhaustive (no cap). If set, a larger pair count fails the run.")}
        </div>
        <div class="notice" style="margin-top:12px">Pair count = same-book pairs + cross-book pairs. The preview page computes the exact pair count from deterministic chunking before models run.</div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="saveCross">Save Cross-chunk Settings</button><a class="btn" href="#/config/models">Next: Models</a></div>
      </div>`;
    $("#saveCross").addEventListener("click", async () => {
      try {
        await saveConfigPatch({
          cross: {
            enabled: $("#crossEnabled").checked,
            sameBook: $("#crossSame").checked,
            crossBook: $("#crossBook").checked,
            titleScreen: $("#crossTitle").checked,
            knowledgeValueCheck: $("#crossKnowValue").checked,
            knowledgeFormatCheck: $("#crossKnowFormat").checked,
            questionValueCheck: $("#crossQValue").checked,
            necessityCheck: $("#crossNecessity").checked,
            questionFormatCheck: $("#crossQFormat").checked,
            questionLeakageCheck: $("#crossQLeakage").checked,
            maxConcurrency: numberValue("crossConcurrency"),
            batchSize: numberValue("crossBatch"),
            maxValidationRetries: numberValue("crossRetries"),
          },
          pairing: { maxPairs: numberValue("maxPairs") },
        });
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Models
  // ---------------------------------------------------------------------------
  async function pageModels(content) {
    setTitle("LLM Models");
    const data = await api("/api/models");
    if (!isActiveView(content)) return;
    const editing = state.editingModel;
    const currentDefault = data.defaultModel || (state.config && state.config.defaultModel) || "";
    content.innerHTML = `
      ${pageHead("LLM Models", "Models are stored in this project. API keys are accepted only as write-only secrets and are never returned by GET APIs.", `<button class="btn" id="newModel">New Model</button><button class="btn" id="reloadModels">Refresh</button>`)}
      ${sectionNav()}
      <div class="card">
        <div class="card-title">${editing ? `Edit model: ${esc(editing.key)}` : "Add a model"}</div>
        <div class="card-sub">Keys can be entered here, or read from environment via <code>API_KEY_ENV</code>. Existing keys are preserved when the API key field is left blank.</div>
        <div class="form-grid">
          ${field("Model key", "modelKey", "text", editing ? editing.key : "", "Letters, digits, dot, underscore, colon, hyphen.", editing ? "readonly" : "")}
          ${field("Display name", "modelName", "text", editing ? editing.name : "")}
          ${field("Provider", "modelProvider", "text", editing ? editing.provider : "")}
          ${field("Endpoint", "modelEndpoint", "text", editing ? editing.endpoint : "", "OpenAI-compatible /v1 base URL or root URL.", "")}
          ${field("Model ID", "modelId", "text", editing ? editing.modelId : "")}
          ${field("API key env name", "modelKeyEnv", "text", editing ? editing.apiKeyEnv : "", "e.g. DEEPSEEK_API_KEY", "")}
          <div class="field"><label for="modelApiKey">API key (write-only)</label><input id="modelApiKey" type="password" autocomplete="new-password" placeholder="${editing && editing.hasApiKey ? "Leave blank to keep existing key" : "Enter key or use env name"}"><div class="hint">Never returned by GET APIs. Stored in local data with owner-only permissions when entered.</div></div>
          ${field("Temperature", "modelTemperature", "number", editing ? editing.temperature : "", "", "step=\"0.01\"")}
          ${field("Context window", "modelContext", "number", editing ? editing.contextWindow : 128000)}
          ${field("Max output tokens", "modelMaxTokens", "number", editing ? editing.maxOutputTokens : 8192)}
          ${field("Timeout ms", "modelTimeout", "number", editing ? editing.timeoutMs : 600000)}
          ${field("Concurrency hint", "modelConcurrency", "number", editing ? editing.concurrency : "", "Stored for future per-model scheduling.")}
          <div class="field full">${check("modelDefault", "Set as default model", !!editing && (currentDefault === editing.key), "Default is used when a role is assigned to auto.")}</div>
          ${editing ? `<div class="field full">${check("modelClearKey", "Clear stored API key", false)}</div>` : ""}
        </div>
        <div class="row" style="margin-top:14px">
          <button class="btn primary" id="saveModel">${editing ? "Save Model" : "Add Model"}</button>
          ${editing ? `<button class="btn" id="cancelModel">Cancel</button>` : ""}
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-title">Model registry</div>
        <div class="card-sub">Default model: <strong>${esc(data.defaultModel || "not set")}</strong></div>
        <div class="table-wrap"><table><thead><tr><th>Key</th><th>Provider / Endpoint</th><th>Model</th><th>Context / Output</th><th>Key</th><th>Status</th><th>Source</th><th></th></tr></thead><tbody>
          ${data.models.map((m) => `<tr>
            <td class="mono">${esc(m.key)}${currentDefault === m.key ? ` <span class="badge blue">default</span>` : ""}</td>
            <td class="small">${esc(m.provider || "")}<br><span class="mono tiny">${esc(m.endpoint || "")}</span></td>
            <td class="mono small">${esc(m.modelId || "")}</td>
            <td class="small">${fmtNum(m.contextWindow)} / ${fmtNum(m.maxOutputTokens)}</td>
            <td>${m.hasApiKey ? `<span class="badge green">configured</span>` : `<span class="badge amber">missing</span>`}</td>
            <td>${badge(m.status || "untested")}${m.lastTestDetail ? `<div class="tiny muted">${esc(m.lastTestDetail)}</div>` : ""}</td>
            <td><span class="badge gray">${esc(m.source || "")}</span></td>
            <td class="nowrap"><button class="btn sm" data-model-edit="${esc(m.key)}">Edit</button> <button class="btn sm" data-model-test="${esc(m.key)}">Test</button> <button class="btn sm" data-model-default="${esc(m.key)}">Default</button> <button class="btn sm danger" data-model-delete="${esc(m.key)}">Delete</button></td>
          </tr>`).join("")}
        </tbody></table></div>
      </div>`;
    $("#newModel").addEventListener("click", () => {
      state.editingModel = null;
      renderRoute();
    });
    $("#reloadModels").addEventListener("click", () => renderRoute());
    $("#cancelModel")?.addEventListener("click", () => {
      state.editingModel = null;
      renderRoute();
    });
    $$("[data-model-edit]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.editingModel = data.models.find((m) => m.key === btn.dataset.modelEdit) || null;
        renderRoute();
      })
    );
    $$("[data-model-test]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        btn.textContent = "Testing…";
        try {
          const res = await api(`/api/models/${encodeURIComponent(btn.dataset.modelTest)}/test`, { method: "POST" });
          toast(res.ok ? `Model available: ${res.detail || "OK"}` : `Model failed: ${res.detail || "connection error"}`, res.ok ? "ok" : "error");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
          btn.disabled = false;
          btn.textContent = "Test";
        }
      })
    );
    $$("[data-model-default]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        try {
          await api(`/api/models/${encodeURIComponent(btn.dataset.modelDefault)}/default`, { method: "POST" });
          await loadConfig();
          toast("Default model updated.", "ok");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      })
    );
    $$("[data-model-delete]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        if (!window.confirm(`Delete/disable model ${btn.dataset.modelDelete}?`)) return;
        try {
          await api(`/api/models/${encodeURIComponent(btn.dataset.modelDelete)}`, { method: "DELETE" });
          await loadConfig();
          toast("Model removed or disabled.", "ok");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      })
    );
    $("#saveModel").addEventListener("click", async () => {
      const key = $("#modelKey").value.trim();
      if (!key) return toast("Model key is required.", "error");
      const payload = {
        key,
        name: $("#modelName").value.trim(),
        provider: $("#modelProvider").value.trim(),
        endpoint: $("#modelEndpoint").value.trim(),
        modelId: $("#modelId").value.trim(),
        modelName: $("#modelId").value.trim(),
        apiKeyEnv: $("#modelKeyEnv").value.trim(),
        temperature: numberValue("modelTemperature"),
        contextWindow: numberValue("modelContext"),
        maxOutputTokens: numberValue("modelMaxTokens"),
        timeoutMs: numberValue("modelTimeout"),
        concurrency: numberValue("modelConcurrency"),
        default: $("#modelDefault").checked,
      };
      const apiKey = $("#modelApiKey").value;
      if (apiKey) payload.apiKey = apiKey;
      if ($("#modelClearKey") && $("#modelClearKey").checked) payload.clearApiKey = true;
      try {
        if (editing) await api(`/api/models/${encodeURIComponent(key)}`, { method: "PUT", body: payload });
        else await api("/api/models", { method: "POST", body: payload });
        state.editingModel = null;
        await loadConfig();
        toast("Model saved.", "ok");
        renderRoute();
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Model assignments
  // ---------------------------------------------------------------------------
  async function pageAssignments(content) {
    setTitle("Model Assignments");
    const data = await api("/api/model-assignments");
    if (!isActiveView(content)) return;
    const models = data.models || [];
    const options = [{ value: "auto", label: "auto (default model / resolver fallback)" }, ...models.map((m) => ({ value: m.key, label: `${m.key}${m.status && m.status !== "untested" ? ` [${m.status}]` : ""}` }))];
    content.innerHTML = `
      ${pageHead("Model Assignments", "Every workflow role can use a different model. Assigning the same model is allowed. Missing or failing models are reported before a run starts.", `<button class="btn" id="reloadAssignments">Refresh</button>`)}
      ${sectionNav()}
      <div class="card">
        <div class="card-title">Role → model</div>
        <div class="card-sub">Default model: <strong>${esc(state.config.defaultModel || "not set")}</strong>. Use "auto" to fall back to the configured default or the resolver's highest-scoring usable model.</div>
        <div class="table-wrap"><table><thead><tr><th>Role</th><th>Model</th><th></th></tr></thead><tbody>
          ${data.roles.map((role) => `<tr><td class="mono small">${esc(role)}</td><td><select data-role-select="${esc(role)}" style="min-width:300px">${options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(data.assignments[role] || "auto") ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select></td><td><button class="btn sm" data-role-all="${esc(role)}">Use for all roles</button></td></tr>`).join("")}
        </tbody></table></div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="saveAssignments">Save Assignments</button><a class="btn" href="#/workflow/preview">Run Plan Preview</a></div>
      </div>`;
    $("#reloadAssignments").addEventListener("click", () => renderRoute());
    $$("[data-role-all]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const value = $(`[data-role-select="${CSS.escape(btn.dataset.roleAll)}"]`)?.value;
        if (!value) return;
        $$("[data-role-select]").forEach((sel) => (sel.value = value));
        toast(`Applied ${value} to all roles in the form.`, "ok");
      })
    );
    $("#saveAssignments").addEventListener("click", async () => {
      const assignments = {};
      $$("[data-role-select]").forEach((sel) => (assignments[sel.dataset.roleSelect] = sel.value));
      try {
        await api("/api/model-assignments", { method: "PUT", body: { assignments } });
        await loadConfig();
        toast("Assignments saved.", "ok");
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Prompts
  // ---------------------------------------------------------------------------
  function promptSyncMessage(base, sync) {
    if (!sync) return `${base}.`;
    if (sync.status === "synced") return `${base}, synced to LangSmith.`;
    if (sync.status === "visibility-updated") return `${base}; LangSmith visibility updated.`;
    if (sync.status === "skipped") return `${base} (LangSmith already up to date).`;
    if (sync.status === "failed") {
      return `${base} locally, but LangSmith sync failed: ${sync.error || sync.reason || "unknown error"}`;
    }
    return `${base} locally (LangSmith sync ${sync.reason || "disabled"}).`;
  }

  async function pagePrompts(content) {
    setTitle("Prompts");
    const data = await api("/api/prompts");
    if (!state.promptId) {
      const first = data.prompts.find((p) => p.editable) || data.prompts[0];
      state.promptId = first ? first.id : null;
    }
    let detail = null;
    if (state.promptId) detail = await api(`/api/prompts/${encodeURIComponent(state.promptId)}`);
    if (!isActiveView(content)) return;
    state.promptDetail = detail;
    const ls = data.langsmith || {};
    const canSync = Boolean(ls.configured && ls.enabled);
    const syncState = ls.configured
      ? `<div class="notice" style="margin-bottom:12px">LangSmith sync: prefix <span class="mono">${esc(ls.prefix || "(none)")}</span> · ${ls.public ? "public" : "private"} · ${ls.auto ? "automatic on save" : "manual only"} · ${esc(ls.synced || 0)} prompt(s) synced${ls.lastSyncedAt ? ` · last ${esc(fmtDate(ls.lastSyncedAt))}` : ""}</div>`
      : `<div class="notice warn" style="margin-bottom:12px">LangSmith sync is not configured. Add <code>LANGSMITH_API_KEY</code> to <code>.env</code> to enable batch upload and save-time sync.</div>`;
    content.innerHTML = `
      ${pageHead("Prompts", "Prompt versions are content-hashed. Editing a prompt does not invalidate historical artifacts; new runs and rerun tasks use the new version.", `<button class="btn" id="syncPrompts" ${canSync ? "" : "disabled"}>Sync all to LangSmith</button><button class="btn" id="reloadPrompts">Refresh</button>`)}
      ${sectionNav()}
      ${syncState}
      <div class="split">
        <div class="card">
          <div class="card-title">Prompt list</div>
          <div class="card-sub">${data.prompts.filter((p) => p.editable).length} editable, ${data.prompts.filter((p) => !p.editable).length} read-only internal prompts.</div>
          ${data.prompts
            .map((p) => `<div class="list-item ${p.id === state.promptId ? "active" : ""}" data-prompt="${esc(p.id)}"><div class="list-item-title">${esc(p.name)}</div><div class="list-item-sub"><span class="mono">${esc(p.id)}</span> · step ${esc(p.step || "—")} ${p.editable ? "· editable" : "· read-only"}${p.isOverridden ? " · overridden" : ""}</div></div>`)
            .join("")}
        </div>
        <div class="card">
          ${detail ? `<div class="card-title">${esc(detail.name)}</div>
            <div class="card-sub"><span class="mono">${esc(detail.id)}</span> · step ${esc(detail.step || "—")} · role <span class="mono">${esc(detail.role || "—")}</span> · version <span class="mono">${esc(detail.version)}</span></div>
            <div class="row" style="margin-bottom:10px">${badge(detail.editable ? "editable" : "read-only")} ${detail.isOverridden ? `<span class="badge amber">local override</span>` : `<span class="badge gray">built-in</span>`} <span class="tiny muted">Modified: ${esc(fmtDate(detail.modifiedAt))}</span></div>
            ${detail.langsmith && detail.langsmith.configured ? `<div class="tiny muted" style="margin:-4px 0 10px">LangSmith: <span class="mono">${esc(detail.langsmith.name || "—")}</span> · ${detail.langsmith.public ? "public" : "private"} · ${detail.langsmith.upToDate ? `<span class="badge green">synced</span>` : `<span class="badge amber">not synced</span>`}${detail.langsmith.url ? ` · <a href="${esc(detail.langsmith.url)}" target="_blank" rel="noopener">Open</a>` : ""}</div>` : ""}
            <div class="field full"><label for="promptText">Current prompt</label><textarea id="promptText" class="mono" style="min-height:420px" spellcheck="false" ${detail.editable ? "" : "readonly"}>${esc(detail.currentText)}</textarea></div>
            ${detail.editable ? `<div class="row" style="margin-top:12px"><button class="btn primary" id="savePrompt">Save Prompt</button><button class="btn warn" id="resetPrompt">Reset to Default</button><button class="btn" id="exportPrompt">Export</button><label class="btn">Import file<input id="importPrompt" type="file" accept=".md,text/markdown,text/plain" class="hidden"></label></div>` : `<div class="notice" style="margin-top:12px">This prompt is read-only because its upstream pipeline owns the prompt file. Change it in the bundled module if needed.</div>`}
            <div class="tiny muted" style="margin-top:10px">Default version: ${esc(detail.defaultVersion)}</div>` : `<div class="empty">Select a prompt.</div>`}
        </div>
      </div>`;
    $("#reloadPrompts").addEventListener("click", () => renderRoute());
    $("#syncPrompts")?.addEventListener("click", async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      button.textContent = "Syncing...";
      try {
        const result = await api("/api/prompts/sync", { method: "POST", body: {} });
        const message =
          result.status === "disabled"
            ? `LangSmith sync disabled: ${result.reason || "not configured"}`
            : `LangSmith sync: ${result.synced || 0} synced, ${result.skipped || 0} skipped, ${result.failed || 0} failed.`;
        toast(message, result.failed || result.status === "disabled" ? "error" : "ok");
        renderRoute();
      } catch (err) {
        toast(errorMessage(err), "error");
        button.disabled = false;
        button.textContent = "Sync all to LangSmith";
      }
    });
    $$("[data-prompt]").forEach((el) =>
      el.addEventListener("click", () => {
        state.promptId = el.dataset.prompt;
        renderRoute();
      })
    );
    if (detail && detail.editable) {
      $("#savePrompt").addEventListener("click", async () => {
        try {
          const saved = await api(`/api/prompts/${encodeURIComponent(detail.id)}`, { method: "PUT", body: { content: $("#promptText").value } });
          toast(promptSyncMessage("Prompt saved", saved.langsmithSync), saved.langsmithSync?.status === "failed" ? "error" : "ok");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      });
      $("#resetPrompt").addEventListener("click", async () => {
        if (!window.confirm("Reset this prompt to its built-in default?")) return;
        try {
          const reset = await api(`/api/prompts/${encodeURIComponent(detail.id)}/reset`, { method: "POST" });
          toast(promptSyncMessage("Prompt reset", reset.langsmithSync), reset.langsmithSync?.status === "failed" ? "error" : "ok");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      });
      $("#exportPrompt").addEventListener("click", async () => {
        try {
          const res = await fetch(`/api/prompts/${encodeURIComponent(detail.id)}/export`, { headers: state.token ? { "X-Web-Token": state.token } : {} });
          if (!res.ok) throw new Error(await res.text());
          downloadText(`${detail.id}.md`, await res.text(), "text/markdown");
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      });
      $("#importPrompt").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const imported = await api(`/api/prompts/${encodeURIComponent(detail.id)}`, { method: "PUT", body: { content: await file.text() } });
          toast(promptSyncMessage("Prompt imported", imported.langsmithSync), imported.langsmithSync?.status === "failed" ? "error" : "ok");
          renderRoute();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Taxonomy
  // ---------------------------------------------------------------------------
  async function pageTaxonomy(content) {
    setTitle("Taxonomy");
    const data = await api("/api/taxonomies");
    if (!isActiveView(content)) return;
    const files = data.files || [];
    const taxonomies = files.filter((f) => f.kind === "taxonomy");
    const contentTypes = files.filter((f) => f.kind === "content-types");
    const current = settings().taxonomy || {};
    const base = pathJoin(state.config.pipelineRoot || "", "data", "taxonomy");
    const currentTax = current.path ? current.path.split("/").pop() : "";
    const currentCt = current.contentTypes ? current.contentTypes.split("/").pop() : "";
    const selectedTax = taxonomies.find((f) => f.file === currentTax) || taxonomies[0];
    content.innerHTML = `
      ${pageHead("Taxonomy", "Bundled taxonomy and content types are stored in data/taxonomy. The tree, hierarchy and descriptions are preserved from the qa-stats preset; custom JSON files can be imported here.")}
      ${sectionNav()}
      <div class="card">
        <div class="card-title">Current selection</div>
        <dl class="kv"><dt>Taxonomy</dt><dd class="mono small">${esc(current.path || "default")}</dd><dt>Content types</dt><dd class="mono small">${esc(current.contentTypes || "default")}</dd></dl>
        <div class="form-grid" style="margin-top:14px">
          ${selectField("Taxonomy file", "taxFile", taxonomies.map((f) => ({ value: f.file, label: `${f.name} (v${f.version || "—"})` })), currentTax || (taxonomies[0] && taxonomies[0].file))}
          ${selectField("Content types file", "contentFile", contentTypes.map((f) => ({ value: f.file, label: f.name })), currentCt || (contentTypes[0] && contentTypes[0].file))}
        </div>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="useTaxonomy">Use Selected Files</button><button class="btn" id="taxValidate">Validate Current Configuration</button></div>
        <div id="taxResult" style="margin-top:12px"></div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-title">Import custom taxonomy or content types</div>
        <div class="card-sub">Upload a JSON file. Taxonomy files need a <code>tree</code>; content types need a <code>types</code> list with the required fallback entry.</div>
        <div class="row"><input id="taxUpload" type="file" accept=".json"><button class="btn primary" id="uploadTaxonomy">Import</button></div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-title">Bundled files</div><div class="table-wrap"><table><thead><tr><th>File</th><th>Kind</th><th>Name</th><th>Version</th></tr></thead><tbody>${files.map((f) => `<tr><td class="mono">${esc(f.file)}</td><td>${esc(f.kind)}</td><td>${esc(f.name)}</td><td>${esc(f.version || "—")}</td></tr>`).join("")}</tbody></table></div></div>`;
    $("#useTaxonomy").addEventListener("click", async () => {
      const tax = $("#taxFile").value;
      const ct = $("#contentFile").value;
      if (!tax) return toast("Select a taxonomy file.", "error");
      const patch = { taxonomy: { path: `${base}/${tax}` } };
      if (ct) patch.taxonomy.contentTypes = `${base}/${ct}`;
      try {
        await saveConfigPatch(patch, "Taxonomy selection saved.");
        renderRoute();
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
    $("#taxValidate").addEventListener("click", async () => {
      try {
        const res = await api("/api/config/validate", { method: "POST", body: {} });
        if (!isActiveView(content)) return;
        const result = $("#taxResult");
        if (result) result.innerHTML = `${res.ok ? `<div class="notice ok">Taxonomy and configuration are valid.</div>` : warningsBlock(res.warnings, res.errors)}`;
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
    $("#uploadTaxonomy").addEventListener("click", async () => {
      const file = $("#taxUpload").files && $("#taxUpload").files[0];
      if (!file) return toast("Choose a JSON file.", "error");
      try {
        const content = JSON.parse(await file.text());
        await api("/api/taxonomies", { method: "POST", body: { file: file.name, content } });
        toast("Taxonomy file imported.", "ok");
        renderRoute();
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
  }

  function pathJoin(...parts) {
    return parts.filter(Boolean).join("/").replace(/\/+/g, "/");
  }

  // ---------------------------------------------------------------------------
  // Workflow graph
  // ---------------------------------------------------------------------------
  function graphLayout(graph) {
    const steps = [...new Set(graph.nodes.map((n) => n.step))].sort((a, b) => a - b);
    const byStep = new Map();
    for (const node of graph.nodes) {
      if (!byStep.has(node.step)) byStep.set(node.step, []);
      byStep.get(node.step).push(node);
    }
    const colWidth = 220;
    const rowHeight = 116;
    const nodeW = 176;
    const nodeH = 58;
    const left = 56;
    const top = 70;
    const maxRows = Math.max(...[...byStep.values()].map((n) => n.length), 1);
    const positions = new Map();
    steps.forEach((step, col) => {
      byStep.get(step).forEach((node, row) => {
        positions.set(node.id, { x: left + col * colWidth, y: top + row * rowHeight, step, row, node });
      });
    });
    return { positions, width: left + steps.length * colWidth + 40, height: top + maxRows * rowHeight + 30, steps, byStep };
  }

  function nodeStatusFor(type, tasks) {
    const list = (tasks || []).filter((t) => t.type === type);
    if (!list.length) return "not-started";
    if (list.some((t) => t.status === "failed" || t.status === "blocked")) return "failed";
    if (list.some((t) => t.status === "running")) return "running";
    if (list.some((t) => t.status === "pending")) return "pending";
    if (list.every((t) => t.status === "succeeded")) return "succeeded";
    return "pending";
  }

  function nodeFill(status) {
    if (status === "succeeded") return { fill: "#ecfdf3", stroke: "#75e0a7" };
    if (status === "failed") return { fill: "#fef3f2", stroke: "#fda29b" };
    if (status === "running") return { fill: "#eff6ff", stroke: "#84adff" };
    if (status === "pending") return { fill: "#fffaeb", stroke: "#fedf89" };
    return { fill: "#ffffff", stroke: "#cbd5e1" };
  }

  function graphSvg(graph, tasks) {
    const layout = graphLayout(graph);
    const edgeColor = {
      dependency: "#667085",
      "fan-out": "#2e90fa",
      conditional: "#f79009",
      wait: "#7a5af8",
    };
    const edgeKind = (e) => {
      if (/wait|both chunk sides|all titles/i.test(e.label || "")) return "wait";
      return e.kind || "dependency";
    };
    let edges = "";
    for (const edge of graph.edges) {
      const s = layout.positions.get(edge.from);
      const t = layout.positions.get(edge.to);
      if (!s || !t) continue;
      const sx = s.x + 176;
      const sy = s.y + 29;
      const tx = t.x;
      const ty = t.y + 29;
      const color = edgeColor[edgeKind(edge)] || edgeColor.dependency;
      let d;
      if (s.step === t.step) {
        d = `M ${sx} ${sy} C ${sx + 34} ${sy}, ${sx + 34} ${ty}, ${sx + 6} ${ty}`;
      } else {
        const bend = Math.max(30, Math.min(120, (tx - sx) * 0.45));
        d = `M ${sx} ${sy} C ${sx + bend} ${sy}, ${tx - bend} ${ty}, ${tx} ${ty}`;
      }
      edges += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-opacity=".7" marker-end="url(#graphArrow)"><title>${esc(edge.label || "")}${edge.condition ? ` · ${esc(edge.condition)}` : ""}</title></path>`;
    }
    let nodes = "";
    for (const node of graph.nodes) {
      const pos = layout.positions.get(node.id);
      if (!pos) continue;
      const status = nodeStatusFor(node.id, tasks);
      const colors = nodeFill(status);
      const label = `${node.step} · ${node.label}`;
      const short = label.length > 30 ? `${label.slice(0, 29)}…` : label;
      nodes += `<g class="graph-node" data-node-id="${esc(node.id)}" transform="translate(${pos.x},${pos.y})">
        <rect width="176" height="58" rx="12" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="1.5"/>
        <text x="10" y="22" font-size="10" font-weight="700" fill="#175cd3">${esc(node.step)}</text>
        <text x="10" y="40" font-size="11.5" font-weight="700" fill="#101828">${esc(short)}</text>
        <text x="154" y="50" font-size="12" fill="#667085"><title>Retries on failure (task attempts)</title>↻</text>
        ${status !== "not-started" ? `<circle cx="164" cy="14" r="5" fill="${status === "succeeded" ? "#12b76a" : status === "failed" ? "#f04438" : status === "running" ? "#2e90fa" : "#f79009"}"/>` : ""}
        <title>${esc(node.description || node.label)}</title>
      </g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">
      <defs><marker id="graphArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#667085"/></marker></defs>
      <rect width="${layout.width}" height="${layout.height}" fill="#fbfdff"/>
      ${edges}
      ${nodes}
    </svg>`;
  }

  function graphNodeDetail(node, graph, tasks) {
    if (!node) return `<div class="empty">Select a node.</div>`;
    const list = (tasks || []).filter((t) => t.type === node.id);
    const counts = list.reduce((acc, t) => ((acc[t.status] = (acc[t.status] || 0) + 1), acc), {});
    const incoming = graph.edges.filter((e) => e.to === node.id);
    const outgoing = graph.edges.filter((e) => e.from === node.id);
    return `<div class="card node-detail">
      <div class="card-title">${esc(node.step)} · ${esc(node.label)}</div>
      <div class="card-sub"><span class="mono">${esc(node.id)}</span> · worker <span class="mono">${esc(node.worker)}</span> · ${badge(nodeStatusFor(node.id, tasks))}</div>
      <p class="small">${esc(node.description || "")}</p>
      <dl class="kv">
        <dt>Task counts</dt><dd>${Object.entries(counts).map(([k, v]) => `${esc(k)}=${esc(v)}`).join(" · ") || "none"}</dd>
        <dt>Inputs</dt><dd>${node.inputs.map(esc).join("<br>")}</dd>
        <dt>Outputs</dt><dd>${node.outputs.map(esc).join("<br>")}</dd>
        <dt>Models</dt><dd>${node.modelRoles.length ? node.modelRoles.map((r) => `<span class="mono">${esc(r.role)}</span> → ${esc(r.model || "unresolved")}`).join("<br>") : "—"}</dd>
        <dt>Prompts</dt><dd>${node.promptIds.length ? node.promptIds.map((p) => `<span class="mono">${esc(p)}</span>`).join("<br>") : "—"}</dd>
        <dt>Retry</dt><dd>Task attempts: <code>${esc(node.retry.taskAttempts)}</code><br>Validation retries: <code>${esc(node.retry.validationRetries)}</code></dd>
        <dt>Controls</dt><dd>${node.toggles.length ? node.toggles.map((t) => `<code>${esc(t)}</code>`).join("<br>") : "—"}</dd>
      </dl>
      <div style="margin-top:12px"><strong class="small">Incoming dependencies</strong>${incoming.length ? `<ul class="detail-list">${incoming.map((e) => `<li><span class="mono small">${esc(e.from)}</span> — ${esc(e.label)}${e.condition ? ` <span class="muted">(${esc(e.condition)})</span>` : ""}</li>`).join("")}</ul>` : `<div class="small muted">None</div>`}</div>
      <div style="margin-top:10px"><strong class="small">Outgoing dependencies</strong>${outgoing.length ? `<ul class="detail-list">${outgoing.map((e) => `<li><span class="mono small">${esc(e.to)}</span> — ${esc(e.label)}${e.condition ? ` <span class="muted">(${esc(e.condition)})</span>` : ""}</li>`).join("")}</ul>` : `<div class="small muted">None</div>`}</div>
    </div>`;
  }

  function truncateLabel(value, max = 30) {
    const text = String(value || "");
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  }

  function instanceTaskFill(node) {
    if (node.missing) return { fill: "#fff5f5", stroke: "#f04438", dash: "5 4" };
    if (node.context) return { fill: "#f8fafc", stroke: "#98a2b3", dash: "4 3" };
    if (node.status === "succeeded") return { fill: "#ecfdf3", stroke: "#75e0a7" };
    if (node.status === "failed") return { fill: "#fef3f2", stroke: "#fda29b" };
    if (node.status === "blocked") return { fill: "#fff4ed", stroke: "#fdb022" };
    if (node.status === "running") return { fill: "#eff6ff", stroke: "#84adff" };
    if (node.status === "pending") return { fill: "#fffaeb", stroke: "#fedf89" };
    if (node.status === "skipped") return { fill: "#f2f4f7", stroke: "#98a2b3" };
    return { fill: "#ffffff", stroke: "#cbd5e1" };
  }

  function instanceStatusColor(status) {
    if (status === "succeeded") return "#12b76a";
    if (status === "failed" || status === "missing") return "#f04438";
    if (status === "running") return "#2e90fa";
    if (status === "blocked" || status === "pending") return "#f79009";
    return "#98a2b3";
  }

  function instanceGraphLayout(graph) {
    const nodeW = 220;
    const nodeH = 58;
    const colWidth = 270;
    const rowHeight = 88;
    const left = 40;
    const top = 58;
    const depths = [...new Set(graph.nodes.map((node) => node.depth ?? 0))].sort((a, b) => a - b);
    const byDepth = new Map();
    for (const node of graph.nodes) {
      const depth = node.depth ?? 0;
      if (!byDepth.has(depth)) byDepth.set(depth, []);
      byDepth.get(depth).push(node);
    }
    for (const list of byDepth.values()) {
      list.sort(
        (a, b) =>
          Number(Boolean(a.context)) - Number(Boolean(b.context)) ||
          Number(a.step ?? 0) - Number(b.step ?? 0) ||
          String(a.type).localeCompare(String(b.type)) ||
          String(a.id).localeCompare(String(b.id))
      );
    }
    const maxRows = Math.max(...[...byDepth.values()].map((list) => list.length), 1);
    const positions = new Map();
    for (const depth of depths) {
      (byDepth.get(depth) || []).forEach((node, row) => {
        positions.set(node.id, { x: left + depth * colWidth, y: top + row * rowHeight, depth, row });
      });
    }
    return {
      positions,
      width: left + Math.max(depths.length, 1) * colWidth + 30,
      height: top + maxRows * rowHeight + 30,
      nodeW,
      nodeH,
    };
  }

  function instanceGraphSvg(graph) {
    const layout = instanceGraphLayout(graph);
    const byId = new Map(graph.nodes.map((node) => [node.id, node]));
    let edges = "";
    for (const edge of graph.edges) {
      const s = layout.positions.get(edge.from);
      const t = layout.positions.get(edge.to);
      if (!s || !t) continue;
      const sx = s.x + layout.nodeW;
      const sy = s.y + layout.nodeH / 2;
      const tx = t.x;
      const ty = t.y + layout.nodeH / 2;
      const bend = Math.max(30, Math.min(130, Math.abs(tx - sx) * 0.45));
      const d =
        s.depth === t.depth
          ? `M ${sx} ${sy} C ${sx + 42} ${sy}, ${tx + 42} ${ty}, ${tx} ${ty}`
          : `M ${sx} ${sy} C ${sx + bend} ${sy}, ${tx - bend} ${ty}, ${tx} ${ty}`;
      const color = edge.unresolved ? "#f04438" : edge.kind === "wait" ? "#7a5af8" : "#667085";
      const dash = edge.unresolved || edge.fromContext ? "5 4" : "";
      edges += `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-opacity=".72"${dash ? ` stroke-dasharray="${dash}"` : ""} marker-end="url(#graphArrow)"><title>${esc(edge.label || "")}${edge.condition ? ` · ${esc(edge.condition)}` : ""} · ${esc(edge.from)} → ${esc(edge.to)}</title></path>`;
    }
    let nodes = "";
    for (const node of graph.nodes) {
      const pos = layout.positions.get(node.id);
      if (!pos) continue;
      const colors = instanceTaskFill(node);
      const typeLabel = truncateLabel(node.typeLabel || node.type, 30);
      const scope = truncateLabel(node.scope || node.id, 34);
      const dot = instanceStatusColor(node.status);
      nodes += `<g class="graph-node instance-node${node.context ? " context-node" : ""}" data-task-id="${esc(node.id)}" transform="translate(${pos.x},${pos.y})"${node.context ? ' opacity="0.78"' : ""}>
        <rect width="${layout.nodeW}" height="${layout.nodeH}" rx="11" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="1.4"${colors.dash ? ` stroke-dasharray="${colors.dash}"` : ""}/>
        <text x="10" y="16" font-size="9.5" font-weight="700" fill="#175cd3">${esc(node.step ?? "—")}</text>
        <text x="10" y="33" font-size="11" font-weight="700" fill="#101828">${esc(typeLabel)}</text>
        <text x="10" y="49" font-size="9.5" fill="#667085">${esc(scope)}</text>
        <circle cx="${layout.nodeW - 12}" cy="13" r="5" fill="${dot}"/>
        <title>${esc(node.id)} · ${esc(node.status)}</title>
      </g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">
      <defs><marker id="graphArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#667085"/></marker></defs>
      <rect width="${layout.width}" height="${layout.height}" fill="#fbfdff"/>
      ${edges}
      ${nodes}
    </svg>`;
  }

  function instanceEdgeList(edges, graph, direction) {
    const byId = new Map(graph.nodes.map((node) => [node.id, node]));
    if (!edges.length) return `<div class="small muted">None</div>`;
    return `<ul class="detail-list">${edges
      .map((edge) => {
        const otherId = direction === "in" ? edge.from : edge.to;
        const other = byId.get(otherId);
        const type = other ? other.typeLabel || other.type : otherId;
        return `<li><span class="mono small">${esc(type)}</span> · <span class="mono small">${esc(otherId)}</span><br><span class="small muted">${esc(edge.label || "")}${edge.condition ? ` · ${esc(edge.condition)}` : ""}</span></li>`;
      })
      .join("")}</ul>`;
  }

  function instanceNodeDetail(node, graph) {
    if (!node) return `<div class="empty">Select a task instance.</div>`;
    const incoming = graph.edges.filter((edge) => edge.to === node.id);
    const outgoing = graph.edges.filter((edge) => edge.from === node.id);
    const badges = [
      badge(node.status),
      node.context ? `<span class="badge gray">context</span>` : "",
      node.missing ? `<span class="badge red">missing</span>` : "",
      node.critical ? `<span class="badge purple">longest chain</span>` : "",
    ].join(" ");
    const waitBlock =
      node.waitingOn && node.waitingOn.length
        ? `<dt>Waiting on</dt><dd>${node.waitingOn.map((id) => `<span class="mono small">${esc(id)}</span>`).join("<br>")}</dd>`
        : "";
    const blockBlock =
      node.blockedBy && node.blockedBy.length
        ? `<dt>Blocked by</dt><dd>${node.blockedBy.map((id) => `<span class="mono small">${esc(id)}</span>`).join("<br>")}</dd>`
        : "";
    return `<div class="card node-detail">
      <div class="card-title">${esc(node.typeLabel || node.type)}</div>
      <div class="card-sub"><span class="mono">${esc(node.id)}</span> · ${badges}</div>
      <p class="small">${esc(node.description || "")}</p>
      <dl class="kv">
        <dt>Type</dt><dd><span class="mono">${esc(node.type)}</span></dd>
        <dt>Step</dt><dd>${esc(node.step ?? "—")}</dd>
        <dt>Status</dt><dd>${badge(node.status)}</dd>
        <dt>Attempts</dt><dd>${esc(node.attempts)} / ${esc(node.maxAttempts)}</dd>
        <dt>Space / book</dt><dd>${esc(node.spaceId || "—")}${node.bookId && node.bookId !== node.spaceId ? ` / ${esc(node.bookId)}` : ""}</dd>
        <dt>Scope</dt><dd><span class="mono small">${esc(node.scope || "—")}</span></dd>
        <dt>Depends on</dt><dd>${esc(node.dependencyCount ?? node.deps.length)} task(s), policy <span class="mono">${esc(node.depPolicy || "—")}</span></dd>
        ${waitBlock}
        ${blockBlock}
        ${node.error ? `<dt>Error</dt><dd>${esc(node.error)}</dd>` : ""}
      </dl>
      ${node.context ? `<div class="notice" style="margin-top:10px">This is a direct upstream dependency outside the current filter; it is included as context.</div>` : ""}
      <div style="margin-top:12px"><strong class="small">Incoming dependencies</strong>${instanceEdgeList(incoming, graph, "in")}</div>
      <div style="margin-top:10px"><strong class="small">Outgoing dependents</strong>${instanceEdgeList(outgoing, graph, "out")}</div>
      <details style="margin-top:12px"><summary>Task payload</summary><div class="json-box">${esc(JSON.stringify(node.payload || {}, null, 2))}</div></details>
    </div>`;
  }

  async function pageGraph(content) {
    setTitle("Runtime Task Graph");
    let runs = [];
    try {
      runs = await refreshRuns();
    } catch {
      runs = [];
    }
    const knownRunIds = new Set(runs.map((r) => r.runId));
    if (!state.graphRunId || !knownRunIds.has(state.graphRunId)) {
      state.graphRunId = runs[0]?.runId || null;
    }
    if (!state.graphModeChosen || !["type", "instance"].includes(state.graphMode)) {
      state.graphMode = runs.length ? "instance" : "type";
    }
    if (!runs.length) state.graphMode = "type";
    const isInstance = state.graphMode === "instance";
    let graph = state.graph || null;
    let tasks = [];
    let instance = null;
    let instanceError = null;
    if (isInstance) {
      if (state.graphRunId) {
        try {
          instance = await api(
            `/api/runs/${encodeURIComponent(state.graphRunId)}/dependency-graph?${qs({
              outputRoot: getOutputRoot(),
              spaceId: state.graphInstanceSpace || undefined,
              step: state.graphInstanceStep || undefined,
              status: state.graphInstanceStatus || undefined,
            })}`
          );
          state.graphInstance = instance;
        } catch (err) {
          instanceError = errorMessage(err);
          instance = { nodes: [], edges: [], summary: {}, facets: { spaces: [], books: [], steps: [], types: [], statuses: [] } };
        }
      } else {
        instance = { nodes: [], edges: [], summary: {}, facets: { spaces: [], books: [], steps: [], types: [], statuses: [] } };
      }
    } else {
      const taskPromise = state.graphRunId
        ? api(`/api/runs/${encodeURIComponent(state.graphRunId)}/tasks?${qs({ outputRoot: getOutputRoot() })}`)
            .then((data) => data.tasks || [])
            .catch(() => [])
        : Promise.resolve([]);
      const [graphData, taskList] = await Promise.all([api("/api/workflow/graph"), taskPromise]);
      graph = graphData;
      state.graph = graph;
      tasks = taskList;
    }
    if (!isActiveView(content)) return;
    state.graphTasks = tasks;
    const typeSelected = graph ? graph.nodes.find((n) => n.id === state.graphSelected) || graph.nodes[0] : null;
    const instanceSelected = instance
      ? instance.nodes.find((n) => n.id === state.graphInstanceSelected) || instance.nodes[0]
      : null;
    if (instance && state.graphInstanceSelected !== (instanceSelected ? instanceSelected.id : null)) {
      state.graphInstanceSelected = instanceSelected ? instanceSelected.id : null;
    }
    const facets = (instance && instance.facets) || { spaces: [], books: [], steps: [], types: [], statuses: [] };
    const filtersHtml =
      isInstance && state.graphRunId
        ? `<div class="row" style="margin-bottom:10px">
            <div class="field"><label for="instanceSpace">Space</label><select id="instanceSpace">
              <option value="">All spaces</option>
              ${(facets.spaces || []).map((value) => `<option value="${esc(value)}" ${String(value) === String(state.graphInstanceSpace) ? "selected" : ""}>${esc(value)}</option>`).join("")}
            </select></div>
            <div class="field"><label for="instanceStep">Step</label><select id="instanceStep">
              <option value="">All steps</option>
              ${(facets.steps || []).map((value) => `<option value="${esc(value)}" ${String(value) === String(state.graphInstanceStep) ? "selected" : ""}>Step ${esc(value)}</option>`).join("")}
            </select></div>
            <div class="field"><label for="instanceStatus">Status</label><select id="instanceStatus">
              <option value="">All statuses</option>
              ${(facets.statuses || []).map((value) => `<option value="${esc(value)}" ${String(value) === String(state.graphInstanceStatus) ? "selected" : ""}>${esc(value)}</option>`).join("")}
            </select></div>
          </div>`
        : "";
    const instanceSummary =
      isInstance && instance && state.graphRunId
        ? (() => {
            const summary = instance.summary || {};
            return `<div class="row" style="margin-bottom:10px">
              <span class="badge gray">${esc(summary.includedTasks ?? 0)} nodes</span>
              <span class="badge blue">${esc(summary.selectedTasks ?? 0)} / ${esc(summary.totalTasks ?? 0)} selected</span>
              <span class="badge gray">${esc(summary.edges ?? 0)} edges</span>
              ${summary.contextTasks ? `<span class="badge amber">${esc(summary.contextTasks)} context</span>` : ""}
              ${summary.missingTasks ? `<span class="badge red">${esc(summary.missingTasks)} missing</span>` : ""}
              ${summary.unresolvedEdges ? `<span class="badge red">${esc(summary.unresolvedEdges)} unresolved</span>` : ""}
              <span class="small muted">Edges are actual task dependencies from tasks.json; use the filters to narrow large runs.</span>
            </div>
            ${summary.contextTasks ? `<div class="notice" style="margin-bottom:10px">Direct upstream dependencies outside the current filter are included as dashed context nodes.</div>` : ""}
            ${summary.unresolvedEdges ? `<div class="notice warn" style="margin-bottom:10px">Some dependencies reference task IDs that are not present in tasks.json. They are shown as red missing nodes.</div>` : ""}
            ${instance.nodes.length > 250 ? `<div class="notice warn" style="margin-bottom:10px">This run has ${esc(instance.nodes.length)} visible tasks. Use the Space/Step/Status filters or the type-level graph for a smaller view.</div>` : ""}`;
          })()
        : "";
    const typeLegend = `<span class="badge blue">fan-out</span><span class="badge amber">conditional</span><span class="badge purple">wait condition</span><span class="badge gray">dependency</span><span class="small muted">↻ = task retry on failure · Hover an edge for its condition; click a node for inputs, outputs, models, prompts, retry and task counts.</span>`;
    const instanceLegend = `<span class="badge gray">dependency</span><span class="badge purple">wait condition</span><span class="badge red">unresolved</span><span class="badge amber">context / dashed</span><span class="small muted">Edges show actual task prerequisites; click an instance for waiting/blocked diagnostics and payload.</span>`;
    let canvasHtml;
    let detailHtml;
    if (isInstance) {
      if (!state.graphRunId) {
        canvasHtml = `<div class="empty">Select a run above to load its task-instance dependency DAG.</div>`;
        detailHtml = `<div class="empty">No run selected.</div>`;
      } else if (instanceError) {
        canvasHtml = `<div class="empty">${esc(instanceError)}</div>`;
        detailHtml = `<div class="empty">Dependency graph unavailable.</div>`;
      } else if (!instance || !instance.nodes.length) {
        canvasHtml = `<div class="empty">No tasks match the current filters.</div>`;
        detailHtml = `<div class="empty">No task instance selected.</div>`;
      } else {
        canvasHtml = instanceGraphSvg(instance);
        detailHtml = instanceNodeDetail(instanceSelected, instance);
      }
    } else {
      canvasHtml = graphSvg(graph, tasks);
      detailHtml = graphNodeDetail(typeSelected, graph, tasks);
    }
    content.innerHTML = `
      ${pageHead("Runtime Task Graph", isInstance
        ? "Runtime task-instance DAG from the selected run's tasks.json. This is the run-backed view; the main Workflow Graph is the project-specific graphy view."
        : "Task-type metadata and dependency edges, colored by the selected run's real task states. This is the runtime view; the main Workflow Graph is the project-specific graphy view.", `<a class="btn" href="#/workflow/graph">Graphy View</a><a class="btn" href="#/workflow/nodes">Node Info</a><select id="graphRun" style="min-width:250px"><option value="">No run selected (neutral)</option>${runs.map((r) => `<option value="${esc(r.runId)}" ${r.runId === state.graphRunId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)}</option>`).join("")}</select>`)}
      <div class="row" style="margin-bottom:10px">
        <button class="btn sm ${!isInstance ? "primary" : ""}" id="graphModeType">Type-level logical graph</button>
        <button class="btn sm ${isInstance ? "primary" : ""}" id="graphModeInstance">Run instance DAG</button>
      </div>
      ${filtersHtml}
      ${instanceSummary}
      <div class="row" style="margin-bottom:12px">${isInstance ? instanceLegend : typeLegend}</div>
      <div class="graph-wrap">
        <div class="graph-canvas" id="graphCanvas">${canvasHtml}</div>
        <div id="graphNodeDetail">${detailHtml}</div>
      </div>`;
    $("#graphModeType").addEventListener("click", () => {
      state.graphMode = "type";
      state.graphModeChosen = true;
      renderRoute();
    });
    $("#graphModeInstance").addEventListener("click", () => {
      state.graphMode = "instance";
      state.graphModeChosen = true;
      renderRoute();
    });
    $("#graphRun").addEventListener("change", (e) => {
      state.graphRunId = e.target.value || null;
      state.graphInstanceSpace = "";
      state.graphInstanceStep = "";
      state.graphInstanceStatus = "";
      state.graphInstanceSelected = null;
      renderRoute();
    });
    const setInstanceFilter = (key, value) => {
      state[key] = value;
      state.graphInstanceSelected = null;
      renderRoute();
    };
    $("#instanceSpace")?.addEventListener("change", (e) => setInstanceFilter("graphInstanceSpace", e.target.value));
    $("#instanceStep")?.addEventListener("change", (e) => setInstanceFilter("graphInstanceStep", e.target.value));
    $("#instanceStatus")?.addEventListener("change", (e) => setInstanceFilter("graphInstanceStatus", e.target.value));
    $("#graphCanvas").addEventListener("click", (e) => {
      if (isInstance) {
        const g = e.target.closest("[data-task-id]");
        if (!g || !instance) return;
        state.graphInstanceSelected = g.dataset.taskId;
        const node = instance.nodes.find((n) => n.id === state.graphInstanceSelected);
        $("#graphNodeDetail").innerHTML = instanceNodeDetail(node, instance);
        return;
      }
      const g = e.target.closest("[data-node-id]");
      if (!g) return;
      state.graphSelected = g.dataset.nodeId;
      const node = graph.nodes.find((n) => n.id === state.graphSelected);
      $("#graphNodeDetail").innerHTML = graphNodeDetail(node, graph, tasks);
    });
  }

  // ---------------------------------------------------------------------------
  // Node Info — task-type definitions and resolved role/prompt information
  // ---------------------------------------------------------------------------
  async function pageNodeInfo(content) {
    setTitle("Node Info");
    let graph;
    try {
      graph = await api("/api/workflow/graph");
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Node Info", "Unable to read workflow node definitions.")}<div class="notice error">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    const nodes = [...(graph.nodes || [])].sort(
      (a, b) => Number(a.step || 0) - Number(b.step || 0) || String(a.id).localeCompare(String(b.id))
    );
    if (!nodes.length) {
      content.innerHTML = `${pageHead("Node Info", "No workflow nodes are defined.")}<div class="empty">No node metadata returned.</div>`;
      return;
    }
    if (!state.nodeInfoSelected || !nodes.some((node) => node.id === state.nodeInfoSelected)) {
      state.nodeInfoSelected = nodes[0].id;
    }
    const roleNames = new Set(nodes.flatMap((node) => (node.modelRoles || []).map((role) => role.role)));
    const stepCount = new Set(nodes.map((node) => node.step)).size;
    content.innerHTML = `
      ${pageHead("Node Info", "All 15 task-type nodes of this workflow, including their step, worker, inputs, outputs, prompts, model roles and config toggles. This is the searchable reference behind the graph.", `<a class="btn" href="#/workflow/graph">Workflow Graph</a><a class="btn" href="#/workflow/runtime-graph">Runtime Task Graph</a>`)}
      <div class="grid grid-3">
        <div class="stat"><div class="stat-label">Task-type nodes</div><div class="stat-value">${fmtNum(nodes.length)}</div><div class="stat-sub">steps ${fmtNum(stepCount)} · edges ${fmtNum((graph.edges || []).length)}</div></div>
        <div class="stat"><div class="stat-label">Node model roles</div><div class="stat-value">${fmtNum(roleNames.size)}</div><div class="stat-sub">roles referenced by task types</div></div>
        <div class="stat"><div class="stat-label">Substructure view</div><div class="stat-value">28</div><div class="stat-sub">internal phases are in Workflow Graph (Graphy)</div></div>
      </div>
      <div class="notice" style="margin-top:12px">This page describes node <strong>definitions</strong>. For a specific run's task instance, status and dependency edges use <a href="#/workflow/runtime-graph">Runtime Task Graph</a>. For handler internals and code evidence use <a href="#/workflow/graph">Workflow Graph</a> → the guide below the graph.</div>
      <div class="split" style="margin-top:14px">
        <div class="card" style="position:sticky;top:86px;max-height:calc(100vh - 110px);overflow:auto">
          <div class="card-title">Nodes</div>
          <input id="nodeInfoSearch" placeholder="Filter by step, id, label, input or output…" style="width:100%;margin-bottom:10px">
          <div id="nodeInfoList"></div>
        </div>
        <div class="card" id="nodeInfoDetail" style="min-width:0"></div>
      </div>`;
    let search = "";

    function renderNodeList() {
      const list = $("#nodeInfoList");
      if (!list) return;
      const needle = search.trim().toLowerCase();
      const visible = nodes.filter((node) => {
        if (!needle) return true;
        return [
          node.id,
          node.label,
          node.description,
          node.worker,
          node.step,
          ...(node.inputs || []),
          ...(node.outputs || []),
          ...(node.promptIds || []),
          ...(node.modelRoles || []).map((role) => role.role),
        ]
          .map((value) => String(value == null ? "" : value))
          .join(" ")
          .toLowerCase()
          .includes(needle);
      });
      if (!visible.length) {
        list.innerHTML = `<div class="empty">No nodes match this filter.</div>`;
        return;
      }
      list.innerHTML = visible
        .map((node) => {
          const active = node.id === state.nodeInfoSelected;
          return `<button type="button" data-node-info="${esc(node.id)}" class="list-item ${active ? "active" : ""}" style="display:block;width:100%;text-align:left;font:inherit;color:inherit">
            <div class="list-item-title">${esc(node.step)} · ${esc(node.label)}</div>
            <div class="list-item-sub"><span class="mono">${esc(node.id)}</span> · ${esc(node.worker || "")}</div>
          </button>`;
        })
        .join("");
    }

    function renderNodeDetail() {
      const detail = $("#nodeInfoDetail");
      if (!detail) return;
      const node = nodes.find((candidate) => candidate.id === state.nodeInfoSelected) || nodes[0];
      const roles = node.modelRoles || [];
      const textList = (items, className = "") =>
        (items && items.length ? `<div class="${className}" style="display:flex;gap:6px;flex-wrap:wrap">${items.map((item) => `<span class="small mono">${esc(item)}</span>`).join(" · ")}</div>` : `<span class="muted small">—</span>`);
      detail.innerHTML = `
        <div class="row" style="justify-content:space-between;align-items:flex-start">
          <div><div class="small mono">${esc(node.id)}</div><h2 style="margin:4px 0;font-size:22px">${esc(node.label || node.id)}</h2><div class="small muted">${esc(node.description || "")}</div></div>
          <span class="badge gray">step ${esc(node.step)}</span>
        </div>
        <dl class="kv" style="margin-top:14px">
          <dt>type</dt><dd class="mono">${esc(node.type || node.id)}</dd>
          <dt>worker</dt><dd class="mono">${esc(node.worker || "—")}</dd>
          <dt>inputs</dt><dd>${textList(node.inputs || [])}</dd>
          <dt>outputs</dt><dd>${textList(node.outputs || [])}</dd>
          <dt>prompts</dt><dd>${textList(node.promptIds || [])}</dd>
          <dt>config toggles</dt><dd>${textList(node.toggles || [])}</dd>
          <dt>retry</dt><dd class="mono small">${esc(node.retry ? `${node.retry.taskAttempts} · ${node.retry.validationRetries}` : "—")}</dd>
        </dl>
        <div class="card-title" style="margin-top:18px">Model roles</div>
        ${roles.length ? `<div class="table-wrap"><table><thead><tr><th>Role</th><th>Resolved model</th></tr></thead><tbody>${roles.map((role) => `<tr><td class="mono small">${esc(role.role)}</td><td class="mono small">${esc(role.model || "unresolved")}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">This node has no LLM role (deterministic).</div>`}
      `;
    }

    function selectNode(id) {
      state.nodeInfoSelected = id;
      renderNodeList();
      renderNodeDetail();
    }

    renderNodeList();
    renderNodeDetail();
    $("#nodeInfoSearch").addEventListener("input", (event) => {
      search = event.target.value;
      renderNodeList();
    });
    $("#nodeInfoList").addEventListener("click", (event) => {
      const row = event.target.closest("[data-node-info]");
      if (row) selectNode(row.dataset.nodeInfo);
    });
  }

  // ---------------------------------------------------------------------------
  // Workflow Structure Audit — static snapshot imported from the local graphy project
  // ---------------------------------------------------------------------------
  async function pageGraphy(content) {
    setTitle("Workflow Graph");
    content.innerHTML = `${pageHead("Workflow Graph", "Project-specific graphy view. The current default is the Chapters 15–16 block-based QA round (v2): one clean six-stage pipeline — frame → logic → compose → verify → evaluate → attribute — with a 545-item quality audit, DS wrong-answer post-analysis and DS/Qwen4 evaluation. Earlier logic-first, within-chunk Basic/Single and cross-chunk graphs are retained as historical routes. Run-backed task status lives in the separate Runtime DAG view.", `<a class="btn primary" target="_blank" rel="noopener" href="/graphy/output/workflow-block-qa.html">Current · Block-Based QA · Ch 15–16</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow-block-qa.pdf">Figure PDF</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow.html">Open selector</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow-within.html">Legacy · Within-Chunk Basic/Single</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow-cross.html">Legacy · Cross-Chunk</a><a class="btn" href="#/workflow/nodes">Node Info</a><a class="btn" href="#/workflow/runtime-graph">Run Instance DAG</a>`)}
      <div class="card" style="padding:0;overflow:hidden">
        <iframe title="Workflow Graph (graphy view)" src="/graphy/output/workflow.html" style="display:block;width:100%;height:calc(100vh - 190px);min-height:760px;border:0;background:#fff"></iframe>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Logic-first book/chapter framework (chunk narrative logic lives in Local Stage)
  // ---------------------------------------------------------------------------
  async function pageLogicPreview(content) {
    setTitle("Logic Understanding");
    const outputRoot = state.logicPreviewOutputRoot || getOutputRoot();
    const emptyBody = `<div class="notice warn" style="margin-top:12px">选择的书籍或 run 尚未产生 frameworkBook 产物。请先运行 frameworkBook，或切换到有产物的 run。</div>`;

    const render = (data) => {
      if (!isActiveView(content)) return;
      state.logicPreviewOutputRoot = data.outputRoot || outputRoot;
      const books = data.books || [];
      const selectorCard = (bookNode) => bookNode
        ? `<div class="row" style="align-items:flex-end;gap:12px;flex-wrap:wrap">
            <div class="field" style="flex:1;min-width:360px"><label for="logicPreviewOutputRoot">Output Root</label><div class="row"><input id="logicPreviewOutputRoot" value="${esc(state.logicPreviewOutputRoot)}" /><button class="btn" id="logicPreviewLoadRoot">加载目录</button></div></div>
            <div class="field" style="min-width:270px"><label for="logicPreviewBook">Book</label><select id="logicPreviewBook">${books.map((b) => `<option value="${esc(b.bookId)}" ${b.bookId === data.book.bookId ? "selected" : ""}>${esc(b.bookId)}</option>`).join("")}</select></div>
            <div class="field" style="min-width:340px"><label for="logicPreviewRun">Run</label><select id="logicPreviewRun" ${data.book.runs.length ? "" : "disabled"}>${data.book.runs.map((r) => `<option value="${esc(r.runId)}" ${r.runId === data.book.runId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)} · ${r.hasFramework ? `framework ✓ (${fmtNum(r.chapterCount)} 章)` : "framework —"}</option>`).join("") || `<option value="">无 run</option>`}</select></div>
          </div>
          <div class="small muted" style="margin-top:10px">Current: run <span class="mono">${esc(data.book.runId || "—")}</span> · output <span class="mono">${esc(data.book.outputDir)}</span></div>`
        : `<div class="card"><div class="card-title">Output Root</div><div class="row"><input id="logicPreviewOutputRoot" value="${esc(state.logicPreviewOutputRoot)}" style="flex:1" /><button class="btn primary" id="logicPreviewLoadRoot">加载目录</button></div><div class="small muted" style="margin-top:8px">当前目录下没有找到 run 或书籍。</div></div>`;

      if (!books.length) {
        content.innerHTML = `
          ${pageHead("Logic Understanding · 全书与章节逻辑", "只展示全书总体逻辑与各章节作用；具体 chunk 的叙事逻辑在 Local Stage Preview 查看。")}
          <div class="card">${selectorCard(null)}</div>`;
        $("#logicPreviewLoadRoot").addEventListener("click", () => pageLogicPreviewWithRoot(content, $("#logicPreviewOutputRoot").value.trim()));
        return;
      }

      state.logicPreviewBook = data.book.bookId;
      state.logicPreviewRun = data.book.runId || "";
      const f = data.book.framework;
      const steps = f && f.globalLogic && f.globalLogic.length
        ? f.globalLogic.map((step, index) => `<div class="artifact-card" data-global-logic-step="${index + 1}" style="white-space:pre-wrap;line-height:1.75"><strong class="mono small">${String(index + 1).padStart(2, "0")}</strong>\n${esc(step)}</div>`).join("")
        : `<div class="empty">全书总体逻辑尚未生成</div>`;
      const chapters = f && f.chapterFramework && f.chapterFramework.length
        ? f.chapterFramework.map((c) => {
            const secRows = (c.sectionLogic || []).length
              ? `<div class="table-wrap" style="margin-top:8px"><table><thead><tr><th style="width:32%">小章节</th><th>大概逻辑</th></tr></thead><tbody>${c.sectionLogic.map((s) => `<tr><td style="white-space:pre-wrap">${esc(s.section || "—")}</td><td style="white-space:pre-wrap">${esc(s.logic)}</td></tr>`).join("")}</tbody></table></div>`
              : `<div class="small muted" style="margin-top:6px">该章节暂无小章节细分记录</div>`;
            return `<div class="card chapter-logic-card" data-chapter-card="${esc(c.chapter)}" style="margin-bottom:12px">
              <div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0;font-size:16px">${esc(c.chapter)}</h3><span class="badge blue">${fmtNum(c.chunkCount)} chunks</span></div>
              <p style="white-space:pre-wrap;line-height:1.7;margin-bottom:6px"><strong>本章在全书中作用：</strong>${esc(c.role || "—")}</p>
              ${secRows}
            </div>`;
          }).join("")
        : `<div class="empty">章节作用尚未生成</div>`;

      content.innerHTML = `
        ${pageHead("Logic Understanding · 全书与章节逻辑", "只展示到全书总体逻辑、每章在全书中合并后的作用，以及章内小章节的大概逻辑。具体 chunk 的叙事逻辑请到 Local Stage Preview 查看。", `<button class="btn" id="logicPreviewOpenLocal">去 Local Stage 看 Chunk 叙事逻辑</button><button class="btn" id="logicPreviewRefresh">刷新</button>`)}
        <div class="card">${selectorCard(data.book)}</div>
        ${data.book.runId ? `
        <div class="card">
          <div class="card-title">A. 全书目的与总体逻辑（依据目录）</div>
          ${f ? `<p style="white-space:pre-wrap;line-height:1.7"><strong>全书目的：</strong>${esc(f.bookPurpose)}</p><p class="small muted" style="white-space:pre-wrap"><strong>读者能力：</strong>${esc(f.readerCapability || "—")}</p><h4 style="margin-bottom:8px">全书总体逻辑（目的 → 需要 → 因此章节）</h4><div style="display:grid;gap:10px">${steps}</div>` : emptyBody}
        </div>
        <div class="card">
          <div class="card-title">B. 各章节作用与小章节细分逻辑（共 ${fmtNum(f?.chapterFramework?.length || 0)} 章）</div>
          <div class="card-sub">章节目的与贡献已合并为单一“本章作用”；所有概括均为抽象逻辑，不展开细枝末节。</div>
          <div style="margin-top:12px">${chapters}</div>
        </div>` : emptyBody}
      `;

      $("#logicPreviewRefresh").addEventListener("click", () => pageLogicPreview(content));
      $("#logicPreviewLoadRoot").addEventListener("click", () => pageLogicPreviewWithRoot(content, $("#logicPreviewOutputRoot").value.trim()));
      $("#logicPreviewOpenLocal").addEventListener("click", () => {
        state.localPreviewOutputRoot = state.logicPreviewOutputRoot;
        state.localPreviewBook = data.book.bookId;
        state.localPreviewRun = data.book.runId || "";
        state.localPreviewChunk = "";
        location.hash = "#/workflow/local-preview";
      });
      $("#logicPreviewBook").addEventListener("change", (e) => {
        state.logicPreviewBook = e.target.value;
        state.logicPreviewRun = "";
        pageLogicPreview(content);
      });
      $("#logicPreviewRun").addEventListener("change", (e) => {
        state.logicPreviewRun = e.target.value;
        pageLogicPreview(content);
      });
    };

    try {
      const data = await api(`/api/logic-preview?${qs({ outputRoot, book: state.logicPreviewBook, runId: state.logicPreviewRun })}`);
      render(data);
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Logic Understanding", "当前 Output Root 暂时无法读取，可输入包含产物的目录后重新加载。")}<div class="card"><label class="small" for="logicPreviewOutputRoot">Output Root</label><div class="row"><input id="logicPreviewOutputRoot" value="${esc(state.logicPreviewOutputRoot || outputRoot)}" style="flex:1" /><button class="btn primary" id="logicPreviewLoadRoot">加载目录</button></div></div><div class="notice error">${esc(err.message)}</div>`;
      $("#logicPreviewLoadRoot").addEventListener("click", () => pageLogicPreviewWithRoot(content, $("#logicPreviewOutputRoot").value.trim()));
    }
  }

  function pageLogicPreviewWithRoot(content, root) {
    state.logicPreviewOutputRoot = String(root || "").trim();
    state.logicPreviewBook = "";
    state.logicPreviewRun = "";
    pageLogicPreview(content);
  }

  // ---------------------------------------------------------------------------
  // Local all-stage preview (reads earth corpus graphy artifacts)
  // ---------------------------------------------------------------------------
  async function pageChunkReview(content) {
    setTitle("Chunk Review");
    const root = state.chunkReviewOutputRoot || state.localPreviewOutputRoot || getOutputRoot() || "";
    const renderUnavailable = (message, data = null) => {
      const runs = (data && data.runs) || [];
      content.innerHTML = `${pageHead("Chunk Review", "Review every proposed structural chunk before any model processing starts.", `<button class="btn" id="chunkReviewRefresh">Refresh</button><a class="btn" href="#/workflow/local-preview">Local Stage Preview</a>`)}
        ${runs.length ? `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap">${runs.map((r) => `<a class="btn sm" href="#/workflow/chunk-review?runId=${encodeURIComponent(r.runId)}">${esc(r.runId)} · ${esc(r.status)}</a>`).join("")}</div></div>` : ""}
        <div class="card"><div class="notice warn">${message}</div><div class="small muted" style="margin-top:10px">Generate a review-only section proposal with:<br><span class="mono">node scripts/plan-section-chunks.js --output-root=${esc(root || "/Users/xsc/d/try/book")} --book="Introduction to Geophysical Fluid Dynamics" --run-id=section-chunks-review-v1 --skip-below=1000</span></div></div>`;
      $("#chunkReviewRefresh")?.addEventListener("click", () => pageChunkReview(content));
    };
    if (!root) return renderUnavailable("Output root is not configured.");
    let data;
    try {
      const requestedRun = new URLSearchParams((location.hash.split("?")[1] || "")).get("runId") || "";
      data = await api(`/api/chunk-review?${qs({ outputRoot: root, runId: requestedRun })}`);
    } catch (err) {
      return renderUnavailable(`无法读取 Chunk Review 数据：${esc(errorMessage(err))}`);
    }
    if (!isActiveView(content)) return;
    state.chunkReviewOutputRoot = data.outputRoot || root;
    if (!data.available || !data.chunks || !data.chunks.length) return renderUnavailable("尚无可供人工预览的结构化 chunk 提案。", data);
    if (state.chunkReviewRunId !== data.runId) {
      state.chunkReviewRunId = data.runId;
      state.chunkReviewFilter = "all";
      state.chunkReviewSearch = "";
      state.chunkReviewSelected = state.chunkReviewSelectedByRun[data.runId] || "";
    }
    state.chunkReview = data;
    const runId = data.runId;
    const reviewedMap = () => {
      if (!state.chunkReviewReviewed[runId]) state.chunkReviewReviewed[runId] = {};
      return state.chunkReviewReviewed[runId];
    };
    const persistReviewed = () => {
      try { localStorage.setItem("eclChunkReviewReviewedV1", JSON.stringify(state.chunkReviewReviewed)); } catch {}
    };
    const persistSelected = () => {
      state.chunkReviewSelectedByRun[runId] = state.chunkReviewSelected;
      try { localStorage.setItem("eclChunkReviewSelectedV1", JSON.stringify(state.chunkReviewSelectedByRun)); } catch {}
    };
    const byId = new Map(data.chunks.map((c) => [c.chunkId, c]));
    const focusChunkId = data.focusChunkId && byId.has(data.focusChunkId) ? data.focusChunkId : "";
    if (!state.chunkReviewSelected || !byId.has(state.chunkReviewSelected)) state.chunkReviewSelected = focusChunkId || data.chunks[0].chunkId;
    const previewParams = (chunkId) => qs({ outputRoot: data.outputRoot, book: data.bookId, runId, chunk: chunkId, token: state.token });
    const previewUrl = (chunkId) => `/api/local-preview/chunk-preview?${previewParams(chunkId)}`;
    const chunkLabel = (c) => c.previewOnly ? "不处理 Chunk（短小节 / 习题 / 前后置页）" : (c.sectionPath[0] || c.title || c.chunkId);
    const chunkChapter = (c) => c.previewOnly ? "仅预览 · 不进入任何模型任务" : (c.chapterPath[0] || "Book");
    const chunkBadge = (c) => c.previewOnly ? `<span class="cr-badge skip">Preview only</span>` : (c.chars > 16000 ? `<span class="cr-badge long">Long section</span>` : `<span class="cr-badge ok">Processable</span>`);
    const summary = data.summary;
    const skipCounts = summary.skipCounts || {};
    const fm = summary.formulaMerge || { enabled: false, mergedCount: 0, merged: [] };
    const fmList = (fm.merged || []).map((m) => `${m.sectionKey}→${m.mergedInto}`).join("、");
    const innerExp = data.innerSegmentationExperiment || null;
    const expChunk = innerExp && byId.get(innerExp.chunkId) ? byId.get(innerExp.chunkId) : null;
    const expBlocks = expChunk ? expChunk.innerSegmentCount : 0;
    const gen = data.logicQuestionsGeneration || null;
    const hasGen = Boolean(gen && (gen.questions || 0) > 0);
    const genChains = Number(gen?.logicChains || summary.sectionLogicChains || 0);
    const genQuestions = Number(gen?.questions || summary.sectionQuestions || 0);
    const genAnswers = Number(gen?.answersGenerated || 0);
    const genThinking = Number(gen?.thinkingGenerated || 0);
    const genArtifactNote = (genAnswers || genThinking) ? `${fmtNum(genAnswers)} 陷阱题参考 Answer / ${fmtNum(genThinking)} 陷阱题参考 Thinking（内部）` : "0 回答 / 0 Thinking";

    content.innerHTML = `
      ${pageHead("Chunk Review", `按小节结构切分 + 智能内切的 Chunk 提案与问题预览。${hasGen ? `已完成 <strong>小节逻辑链与问题集生成</strong>（${fmtNum(genChains)} 条链 / ${fmtNum(genQuestions)} 道题；<strong>Chapter 14–15 分块题轮</strong>：12 节 / 75 个内切小节，每块 1 基础 QA + 1 陷阱 QA + 1 判断 + 1 单选 + 1 多选；<strong>${fmtNum(genAnswers)} 参考 Answer / ${fmtNum(genThinking)} 参考 Thinking</strong> 仅内部）；其余 143 节仍为 v1。` : "当前为 Review-only，没有运行任何 LLM 任务。"}长小节不自动拆分；习题与不含公式的短小节进入唯一的“不处理 Chunk”，含公式短小节自动合并回前一小节。全部 155 节已按<strong>小小节边界优先</strong>重切：块不跨 N.M.K 小小节，仅过短（<900 字符）小小节才并回前块；15.4 为 <strong>9 块</strong>（15.4.1→2、15.4.2→3、15.4.3→3、15.4.4→1；947–2,476 字符）。`, `<button class="btn" id="chunkReviewRefresh">Refresh</button><a class="btn" href="#/workflow/local-preview">Local Stage Preview</a>`)}
      <div class="card cr-banner-card">
        <div class="cr-banner-main">
          <div class="cr-status-dot${hasGen ? " done" : ""}"></div>
          <div>
            <div class="cr-banner-title">${hasGen ? "Logic chains & questions generated · awaiting review" : "Awaiting human preview · 等待人工预览"}</div>
            <div class="cr-banner-sub">Proposal run <span class="mono">${esc(runId)}</span> · ${esc(data.runStatus)} · ${hasGen ? `${fmtNum(genChains)} chains · ${fmtNum(genQuestions)} questions · <strong>${esc(genArtifactNote)}</strong>` : "0 model tasks executed"} · output <span class="mono">${esc(data.outputRoot)}</span></div>
          </div>
        </div>
        <div class="cr-banner-tags"><span class="cr-badge neutral">splitMode: section</span><span class="cr-badge neutral">skipBelow: ${esc(String(data.threshold ?? 1000))} chars</span><span class="cr-badge neutral">N.M + appendix A.x/B.x/C.x</span>${fm.enabled ? `<span class="cr-badge ok">formula merge ON · ${fmtNum(fm.mergedCount)}</span>` : `<span class="cr-badge neutral">formula merge OFF</span>`}${innerExp ? `<span class="cr-badge inner">smart inner split: ${esc(innerExp.sectionKey || "15.4")} · ${fmtNum(expBlocks)} blocks</span>` : ""}${hasGen ? `<span class="cr-badge ok">${esc(genArtifactNote)}</span>` : ""}</div>
      </div>
      <div class="cr-kpis">
        <div class="cr-kpi"><div class="cr-kpi-label">Processable chunks</div><div class="cr-kpi-value">${fmtNum(summary.processableChunks)}</div><div class="cr-kpi-sub">人工预览通过后才可处理</div></div>
        <div class="cr-kpi"><div class="cr-kpi-label">Preview-only bucket</div><div class="cr-kpi-value">${fmtNum(summary.previewOnlyChunks)}</div><div class="cr-kpi-sub">${fmtNum(summary.skipMembersCount)} 个归集片段 · 永不处理</div></div>
        <div class="cr-kpi"><div class="cr-kpi-label">Section sizes</div><div class="cr-kpi-value">${fmtNum(summary.processableMedian)}<span class="cr-kpi-unit"> median</span></div><div class="cr-kpi-sub">min ${fmtNum(summary.processableMin)} · max ${fmtNum(summary.processableMax)} chars</div></div>
        <div class="cr-kpi"><div class="cr-kpi-label">Grouped as preview-only</div><div class="cr-kpi-value">${fmtNum(summary.previewOnlyOriginalChars)}<span class="cr-kpi-unit"> chars</span></div><div class="cr-kpi-sub">${fmtNum(skipCounts["short-section"] || 0)} 短小节 · ${fmtNum(skipCounts.exercise || 0)} 习题 · 前后置页</div></div>
        ${hasGen ? `<div class="cr-kpi"><div class="cr-kpi-label">Logic chains</div><div class="cr-kpi-value">${fmtNum(genChains)}</div><div class="cr-kpi-sub">复用既有全书框架 + 旧小节总任务</div></div><div class="cr-kpi"><div class="cr-kpi-label">Questions generated</div><div class="cr-kpi-value">${fmtNum(genQuestions)}</div><div class="cr-kpi-sub">${fmtNum(gen?.questionsByKind?.qa || 0)} QA · ${fmtNum(gen?.questionsByKind?.counterexample || 0)} 陷阱题 · ${fmtNum(gen?.questionsByKind?.trueFalse || 0)} 判断 · ${fmtNum(gen?.questionsByKind?.singleChoice || 0)} 单选 · ${fmtNum(gen?.questionsByKind?.multiChoice || 0)} 多选 · ${esc(genArtifactNote)}</div></div>` : ""}
      </div>
      <div class="cr-note-strip">
        <span>${esc(String(summary.processableChunks))} 个可处理小节：每个编号小节一个 chunk，章导语并入第一节，习题已移出。</span>
        <span><strong>公式扫描 ${fm.enabled ? "ON" : "OFF"}</strong>：${fm.mergedCount ? `已把 ${fmtNum(fm.mergedCount)} 个含公式短小节合并入前节（${esc(fmList)}）；` : ""}其余不含公式的短小节 ${fmtNum(skipCounts["short-section"] || 0)} 个留在不处理 Chunk。</span>
        <span class="cr-warn-inline">${esc(String(summary.longSectionsOver16000))} 个长小节 &gt; 16,000 字符${summary.longSectionsOver20000 ? `（其中 ${esc(String(summary.longSectionsOver20000))} 个 &gt; 20,000）` : ""} — 按“每小节一块”原样保留，已在预览中标注；如需拆分请在预览后提出。</span>
        ${expChunk ? `<button type="button" class="cr-exp-jump" id="crExpJump">智能内切：${esc(innerExp.sectionTitle || expChunk.sectionPath?.[0] || "15.4 Coastal upwelling")} · ${fmtNum(expBlocks)} 个切分块 → 查看</button>` : ""}
        ${hasGen ? `<span><strong>已生成问题：</strong>${fmtNum(genQuestions)} 道（QA / 陷阱题 / 判断 / 单选 / 多选各 ${fmtNum(gen?.questionsByKind?.qa || 0)}）；<strong>未生成回答、未生成 Thinking</strong>，Answers/Thinking 文件不存在。</span>` : ""}
      </div>
      <div class="cr-layout">
        <section class="card cr-list-card">
          <div class="cr-list-head">
            <div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px">
              <div><div class="cr-kicker">Proposed chunks</div><div class="cr-list-title">选择 chunk 预览原文</div></div>
              <div class="cr-progress-copy"><strong id="crReviewedCount">0</strong> / ${fmtNum(data.chunks.length)} reviewed</div>
            </div>
            <div class="cr-progress"><div class="cr-progress-bar" id="crProgressBar" style="width:0%"></div></div>
            <div class="cr-filters" role="group" aria-label="Chunk filter">
              <button type="button" class="cr-filter" data-cr-filter="all">All <span>${fmtNum(data.chunks.length)}</span></button>
              <button type="button" class="cr-filter" data-cr-filter="processable">Processable <span>${fmtNum(summary.processableChunks)}</span></button>
              <button type="button" class="cr-filter" data-cr-filter="previewOnly">Preview only <span>${fmtNum(summary.previewOnlyChunks)}</span></button>
            </div>
            <input id="crSearch" class="cr-search" type="search" placeholder="Search section, chapter, size…" autocomplete="off" />
          </div>
          <div class="cr-list" id="crList"></div>
        </section>
        <section class="cr-stage">
          <div class="card cr-stage-card">
            <div class="cr-stage-head">
              <div class="cr-stage-title-wrap"><div class="cr-kicker">Preview</div><div class="cr-stage-title" id="crStageTitle"></div><div class="cr-stage-sub" id="crStageSub"></div></div>
              <div class="cr-stage-actions"><button class="btn sm" id="crPrev">← Prev</button><button class="btn sm" id="crNext">Next →</button><button class="btn sm" id="crMarkReviewed">Mark reviewed</button><a class="btn sm" id="crOpenTab" target="_blank" rel="noopener" href="#">Open in new tab</a></div>
            </div>
            <div class="cr-stage-body" id="crStageBody"><iframe id="crFrame" title="Chunk preview" src="about:blank"></iframe></div>
          </div>
        </section>
      </div>`;

    const list = $("#crList");
    const reviewed = reviewedMap();
    function filteredChunks() {
      const q = state.chunkReviewSearch.trim().toLowerCase();
      return data.chunks.filter((c) => {
        if (state.chunkReviewFilter === "processable" && !c.processable) return false;
        if (state.chunkReviewFilter === "previewOnly" && !c.previewOnly) return false;
        if (!q) return true;
        return [c.title, c.chunkId, c.sectionKey, ...(c.chapterPath || []), ...(c.sectionPath || []), String(c.chars)].join(" ").toLowerCase().includes(q);
      });
    }
    function renderProgress() {
      const total = data.chunks.length;
      const done = data.chunks.filter((c) => reviewed[c.chunkId]).length;
      const countEl = $("#crReviewedCount"); if (countEl) countEl.textContent = String(done);
      const bar = $("#crProgressBar"); if (bar) bar.style.width = `${total ? Math.round(done / total * 100) : 0}%`;
    }
    function renderStage() {
      const c = byId.get(state.chunkReviewSelected);
      if (!c) return;
      $("#crStageTitle").textContent = c.previewOnly ? chunkLabel(c) : `#${c.order} · ${chunkLabel(c)}`;
      const mergedNow = (c.mergedSections || []).map((m) => `${m.sectionKey}→${m.mergedInto}`).join(", ");
      $("#crStageSub").innerHTML = `${chunkBadge(c)} ${c.previewOnly ? `<span class="cr-badge neutral">${fmtNum(c.skipMembersCount)} pieces</span>` : ""}${mergedNow ? `<span class="cr-badge merge">Merged ${esc(mergedNow)}</span>` : ""}${c.innerSegmentCount ? `<span class="cr-badge inner">Smart inner split ${c.innerSegmentCount} blocks</span>` : ""}${c.hasSectionLogic ? `<span class="cr-badge ok">Logic chain + Q${fmtNum(c.sectionQuestionCount)}</span>` : ""}${c.chars > 16000 ? `<span class="cr-badge long">${fmtNum(c.chars)} chars</span>` : `<span class="cr-badge neutral">${fmtNum(c.chars)} chars</span>`}<span class="cr-stage-chapter">${esc(chunkChapter(c))}</span>`;
      const url = previewUrl(c.chunkId);
      const frame = $("#crFrame");
      if (frame.getAttribute("data-src") !== url) {
        frame.setAttribute("data-src", url);
        frame.src = url;
      }
      $("#crOpenTab").href = url;
      const mark = $("#crMarkReviewed");
      const isReviewed = Boolean(reviewed[c.chunkId]);
      mark.textContent = isReviewed ? "✓ Reviewed — undo" : "Mark reviewed";
      mark.classList.toggle("is-reviewed", isReviewed);
      mark.setAttribute("aria-pressed", String(isReviewed));
      const prevIdx = data.chunks.findIndex((x) => x.chunkId === c.chunkId);
      $("#crPrev").disabled = prevIdx <= 0;
      $("#crNext").disabled = prevIdx < 0 || prevIdx >= data.chunks.length - 1;
      renderProgress();
    }
    function renderList() {
      const shown = filteredChunks();
      if (!shown.length) {
        list.innerHTML = `<div class="cr-empty">没有匹配的 chunk。调整筛选或搜索。</div>`;
      } else {
        list.innerHTML = shown.map((c) => {
          const active = c.chunkId === state.chunkReviewSelected;
          const done = Boolean(reviewed[c.chunkId]);
          const title = chunkLabel(c);
          const mergedTxt = (c.mergedSections || []).map((m) => m.sectionKey).join(", ");
          const sub = c.previewOnly
            ? `${fmtNum(c.skipMembersCount)} 个片段：短小节 ${fmtNum((c.skipCounts || {})["short-section"] || 0)} · 习题 ${fmtNum((c.skipCounts || {}).exercise || 0)} · 前后置页 ${fmtNum(((c.skipCounts || {})["front-matter"] || 0) + ((c.skipCounts || {})["back-matter"] || 0))}`
            : `${chunkChapter(c)} · ${fmtNum(c.chars)} chars${c.chars > 16000 ? " · 长小节" : ""}${mergedTxt ? ` · merged +${mergedTxt}` : ""}${c.innerSegmentCount ? ` · 智能内切 ${c.innerSegmentCount} 块` : ""}${c.hasSectionLogic ? ` · 逻辑✓ · Q${fmtNum(c.sectionQuestionCount)}` : ""}`;
          return `<button type="button" class="cr-row${active ? " active" : ""}${c.previewOnly ? " is-skip" : ""}" data-cr-select="${esc(c.chunkId)}" aria-pressed="${active}">
            <span class="cr-order">${c.previewOnly ? "⌁" : String(c.order).padStart(2, "0")}</span>
            <span class="cr-row-main"><span class="cr-row-title">${esc(title)}</span><span class="cr-row-sub">${esc(sub)}</span></span>
            <span class="cr-row-side">${c.previewOnly ? `<span class="cr-badge skip">Preview only</span>` : c.innerSegmentCount ? `<span class="cr-badge inner">Inner ×${c.innerSegmentCount}</span>` : mergedTxt ? `<span class="cr-badge merge">Merged +${(c.mergedSections || []).length}</span>` : c.chars > 16000 ? `<span class="cr-badge long">Long</span>` : `<span class="cr-badge ok">Section</span>`}<span class="cr-reviewed ${done ? "done" : ""}" title="${done ? "Reviewed" : "Not reviewed"}">${done ? "✓" : "○"}</span></span>
          </button>`;
        }).join("");
      }
      list.querySelectorAll("[data-cr-select]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.chunkReviewSelected = btn.dataset.crSelect;
          persistSelected();
          renderList();
          renderStage();
          const stage = document.querySelector(".cr-stage");
          if (stage && window.innerWidth < 1080) stage.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }
    function selectChunkByOffset(offset) {
      const idx = data.chunks.findIndex((c) => c.chunkId === state.chunkReviewSelected);
      const next = data.chunks[idx + offset];
      if (!next) return;
      state.chunkReviewSelected = next.chunkId;
      persistSelected();
      renderList();
      renderStage();
      const activeRow = list.querySelector(".cr-row.active");
      if (activeRow) activeRow.scrollIntoView({ block: "nearest" });
    }
    function markReviewed(value) {
      const cid = state.chunkReviewSelected;
      const map = reviewedMap();
      if (value) map[cid] = true; else delete map[cid];
      persistReviewed();
      renderList();
      renderStage();
    }
    function bindPage() {
      $("#chunkReviewRefresh").addEventListener("click", () => pageChunkReview(content));
      $("#crPrev").addEventListener("click", () => selectChunkByOffset(-1));
      $("#crNext").addEventListener("click", () => selectChunkByOffset(1));
      $("#crMarkReviewed").addEventListener("click", () => markReviewed(!reviewedMap()[state.chunkReviewSelected]));
      document.querySelectorAll("[data-cr-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.chunkReviewFilter = btn.dataset.crFilter;
          document.querySelectorAll("[data-cr-filter]").forEach((b) => b.classList.toggle("active", b === btn));
          renderList();
        });
      });
      $("#crSearch").value = state.chunkReviewSearch;
      $("#crSearch").addEventListener("input", (e) => { state.chunkReviewSearch = e.target.value; renderList(); });
      $("#crExpJump")?.addEventListener("click", () => {
        if (!expChunk) return;
        state.chunkReviewSelected = expChunk.chunkId;
        state.chunkReviewFilter = "all";
        state.chunkReviewSearch = "";
        document.querySelectorAll("[data-cr-filter]").forEach((b) => b.classList.toggle("active", b.dataset.crFilter === "all"));
        $("#crSearch").value = "";
        persistSelected();
        renderList();
        renderStage();
        document.querySelector(".cr-stage")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    bindPage();
    document.querySelectorAll("[data-cr-filter]").forEach((b) => b.classList.toggle("active", b.dataset.crFilter === state.chunkReviewFilter));
    renderList();
    renderStage();
    renderProgress();
  }

  async function pageLocalPreview(content) {
    setTitle("Local Stage Preview");
    const root = state.localPreviewOutputRoot || state.logicPreviewOutputRoot || getOutputRoot();
    if (!root) {
      content.innerHTML = `${pageHead("Local Stage Preview", "Output root is not configured.", `<a class="btn" href="#/config/input">Configure Input</a>`)}<div class="notice warn">Output root is required.</div>`;
      return;
    }
    let data;
    try {
      data = await api(`/api/local-preview?${qs({ outputRoot: root, book: state.localPreviewBook, runId: state.localPreviewRun, chunk: state.localPreviewChunk })}`);
      // A remembered book can become invalid after switching output roots.
      // Retry once with the server's default book instead of rendering an empty page.
      if (!data.book && data.books && data.books.length && state.localPreviewBook) {
        state.localPreviewBook = "";
        state.localPreviewRun = "";
        state.localPreviewChunk = "";
        data = await api(`/api/local-preview?${qs({ outputRoot: root })}`);
      }
    } catch (err) {
      content.innerHTML = `${pageHead("Local Stage Preview", "当前目录无法读取 Local Stage 产物，可修改 Output Root 后重试。")}<div class="card"><label class="small" for="localPreviewOutputRoot">Output Root</label><div class="row"><input id="localPreviewOutputRoot" value="${esc(state.localPreviewOutputRoot || root)}" style="flex:1" /><button class="btn primary" id="localPreviewLoadRoot">加载目录</button></div></div><div class="notice error">${esc(err.message)}</div>`;
      $("#localPreviewLoadRoot").addEventListener("click", () => {
        state.localPreviewOutputRoot = $("#localPreviewOutputRoot").value.trim();
        state.localPreviewBook = "";
        state.localPreviewRun = "";
        state.localPreviewChunk = "";
        pageLocalPreview(content);
      });
      return;
    }
    if (!isActiveView(content)) return;
    if (!data.books || !data.books.length) {
      content.innerHTML = `${pageHead("Local Stage Preview", `No raw Markdown books found under <span class="mono">${esc(root)}</span>.`)}<div class="empty">The preview reads <code>try/book/&lt;book&gt;/earth corpus graphy</code> and the original book Markdown files.</div>`;
      return;
    }
    if (!state.localPreviewBook || !data.books.some((b) => b.bookId === state.localPreviewBook)) {
      state.localPreviewBook = data.book ? data.book.bookId : data.books[0].bookId;
    }
    if (data.book && state.localPreviewBook !== data.book.bookId) {
      state.localPreviewBook = data.book.bookId;
      state.localPreviewRun = data.book.runId || "";
      state.localPreviewChunk = "";
    }
    state.localPreviewOutputRoot = root;
    state.localPreviewRun = data.book ? data.book.runId || "" : "";
    state.localPreviewChunk = data.chunk ? data.chunk.chunkId : "";
    state.localPreview = data;
    // If the main root carries a published Lean pilot, offer a one-click switch to
    // the isolated pilot root where the Lean natural-language reviews live.
    let leanPilotRoot = "";
    try {
      const ld = await api(`/api/lean/dashboard?${qs({ outputRoot: root })}`);
      leanPilotRoot = ld.selected?.context?.pilotRoot || "";
      if (leanPilotRoot && leanPilotRoot.replace(/\/+$/, "") === root.replace(/\/+$/, "")) leanPilotRoot = "";
    } catch { /* Lean pilot is optional */ }

    const stepLabels = {
      1: "01 Clean",
      2: "02 Chunking",
      3: "03 Titles",
      4: "04 Knowledge & Questions",
      5: "05 Cross-chunk",
      6: "06 Question Statistics",
      7: "07 Answers",
      8: "08 Thinking",
      9: "09 Thinking Validation",
      10: "10 Final Statistics",
    };
    const book = data.book;
    const chunk = data.chunk;
    const clip = (value, limit = 1000) => {
      const text = String(value || "");
      return text.length > limit ? `${text.slice(0, limit)}…` : text;
    };
    const placeholder = (label = "尚未运行 — 空白占位") =>
      `<div class="empty stage-placeholder" style="padding:18px 8px">${esc(label)}</div>`;
    const rowsBlock = (rows, renderOne, emptyLabel) => {
      if (!rows || !rows.length) return placeholder(emptyLabel);
      return `<div style="display:grid;gap:8px">${rows.slice(0, 30).map(renderOne).join("")}</div>` +
        (rows.length > 30 ? `<div class="small muted" style="margin-top:8px">仅显示前 30 / ${rows.length} 条，完整数据在节点 JSONL 中。</div>` : "");
    };
    const stageByStep = new Map((data.stages || []).map((s) => [Number(s.step), s]));
    const bookOption = (b) =>
      `<option value="${esc(b.bookId)}" ${b.bookId === state.localPreviewBook ? "selected" : ""}>${esc(b.bookId)}${b.runId ? ` · ${esc(b.runStatus || "run")}` : " · 尚未运行"}</option>`;
    const chunkOption = (c) =>
      `<option value="${esc(c.chunkId)}" ${chunk && c.chunkId === chunk.chunkId ? "selected" : ""}>#${esc(c.order)} · ${esc(c.title || "(无标题)")} · ${fmtNum(c.charLen)} chars · K ${fmtNum(c.knowledgeCount)} / Q ${fmtNum(c.questionCount)}</option>`;
    const cleanLink = book.clean && book.clean.available && book.clean.previewFile
      ? `<a class="btn sm" target="_blank" rel="noopener" href="/api/local-preview/clean-preview?${qs({ outputRoot: root, book: book.bookId, token: state.token })}">打开 md-clean 本地预览</a>`
      : "";
    const stageCard = (step, body) => {
      const info = stageByStep.get(step) || { status: "pending", count: 0 };
      const status = info.status === "ready" ? "ready" : "pending";
      return `<section class="card preview-stage" data-step="${step}" style="min-width:0;margin:0">
        <div class="row" style="justify-content:space-between;gap:8px;margin-bottom:10px">
          <h3 style="margin:0;font-size:15px">${esc(stepLabels[step] || String(step))}</h3>
          <span>${badge(status)}${info.count ? ` <span class="small muted">${fmtNum(info.count)}</span>` : ""}</span>
        </div>
        ${body}
      </section>`;
    };

    const cleanBody = book.clean && book.clean.available
      ? `<div class="row" style="gap:8px;margin-bottom:8px"><span>${fmtNum(book.clean.chars)} chars</span>${book.clean.validationOk === true ? badge("validated") : badge("unchecked")}${cleanLink}</div>
         <details><summary>清洗结果摘要</summary><pre class="json-box" style="max-height:260px;overflow:auto;white-space:pre-wrap">${esc(clip(book.clean.excerpt, 12000))}</pre></details>`
      : placeholder("Clean 尚未运行 — 空白占位");

    const rawBody = book.rawChunkCount
      ? `<div><strong>${fmtNum(book.rawChunkCount)}</strong> 个原始 chunks 已生成；标题阶段前即可在此查看。</div>`
      : placeholder("Chunking 尚未运行 — 空白占位");
    const titlesBody = book.chunks && book.chunks.length
      ? `<div><strong>${fmtNum(book.chunks.length)}</strong> 个带标题 chunks。</div>` +
        (chunk ? `<div class="artifact-meta" style="margin-top:8px">当前：<strong>${esc(chunk.title || "(无标题)")}</strong> · ${esc((chunk.titlePath || []).join(" → ") || "—")}</div>` : "")
      : placeholder("Titles 尚未运行 — 空白占位");

    const krows = chunk ? chunk.knowledge || [] : [];
    const qrows = chunk ? chunk.questions || [] : [];
    const knowledgeBody = rowsBlock(
      krows,
      (k) => `<div class="artifact-card"><div class="row" style="justify-content:space-between"><strong class="small mono">${esc(k.knowledgeId || k.id || "")}</strong>${badge(k.status || "record")}</div>
        <div class="artifact-body">${esc(k.proposition || k.knowledgeText || "")}</div>
        <div class="artifact-meta">${esc(k.knowledgeType || "")}${k.scientificSignificance ? ` · ${esc(clip(k.scientificSignificance, 260))}` : ""}</div></div>`,
      "Knowledge 尚未运行 — 空白占位"
    );
    const assessmentKindLabel = (kind) => ({ qa: "问答 QA", trueFalse: "判断题", singleChoice: "单选题", multiChoice: "多选题" })[kind] || kind || "";
    const questionBody = rowsBlock(
      qrows,
      (q) => `<div class="artifact-card"><div class="row" style="justify-content:space-between"><strong class="small mono">${esc(q.questionId || q.id || "")}</strong>${badge(assessmentKindLabel(q.assessmentKind) || q.questionType || q.status || "question")}</div>
        <div class="artifact-body">${esc(q.question || "")}</div>
        ${q.notation ? `<details class="artifact-notation"><summary>Notation / 符号说明</summary><div class="artifact-body artifact-notation-body">${esc(q.notation)}</div></details>` : ""}
        <div class="artifact-meta">${esc(q.segmentId ? `起分段 ${q.segmentId} · ` : "")}${esc(q.questionType || "")}${q.classification && q.classification.subjects ? ` · ${esc((q.classification.subjects || []).map((s) => s.label || s.name || s).join(" / "))}` : ""}</div></div>`,
      "Questions 尚未运行 — 空白占位"
    );

    const cross = chunk ? chunk.cross || {} : {};
    const crossCount = Object.values(cross).reduce((n, rows) => n + (Array.isArray(rows) ? rows.length : 0), 0);
    const crossBody = crossCount
      ? `<div class="small muted" style="margin-bottom:8px">与本 chunk 相关的跨块记录：${Object.entries(cross).map(([k, rows]) => `${esc(k)} ${Array.isArray(rows) ? rows.length : 0}`).join(" · ")}</div>
         <pre class="json-box" style="max-height:220px;overflow:auto;white-space:pre-wrap">${esc(clip(JSON.stringify(cross, null, 2), 6000))}</pre>`
      : placeholder("Cross-chunk 尚未运行（或本 chunk 尚无跨块记录）— 空白占位");

    const classifications = chunk ? chunk.classifications || [] : [];
    const classificationBody = rowsBlock(
      classifications,
      (q) => `<div class="artifact-card"><div class="small mono">${esc(q.questionId || "")}</div><div class="artifact-body">${esc(clip(q.question || "", 500))}</div><div class="artifact-meta">${esc(JSON.stringify(q.classification || q.questionStats || {}, null, 1).slice(0, 800))}</div></div>`,
      "Question Statistics 尚未运行 — 空白占位"
    );

    const answerRows = chunk ? chunk.answers || [] : [];
    const answerBody = rowsBlock(
      answerRows,
      (a) => `<div class="artifact-card"><div class="row" style="justify-content:space-between"><span class="small mono">${esc(a.questionId || "")}</span>${badge(a.status || "answer")}</div><div class="artifact-body">${esc(clip(a.answer || "", 4000))}</div></div>`,
      "Answers 尚未运行 — 空白占位"
    );
    const thinkingRows = chunk ? chunk.thinking || [] : [];
    const thinkingBody = rowsBlock(
      thinkingRows,
      (t) => `<div class="artifact-card"><div class="row" style="justify-content:space-between"><span class="small mono">${esc(t.questionId || "")}</span>${badge(t.status || "thinking")}</div><div class="artifact-body">${esc(clip(t.thinking || "", 4000))}</div></div>`,
      "Thinking 尚未运行 — 空白占位"
    );
    const validationRows = chunk ? chunk.validations || [] : [];
    const validationBody = rowsBlock(
      validationRows,
      (v) => `<div class="artifact-card"><div class="row" style="justify-content:space-between"><span class="small mono">${esc(v.questionId || "")}</span>${badge(v.status || v.valid === true ? "valid" : "record")}</div><pre class="json-box" style="max-height:180px;overflow:auto;white-space:pre-wrap">${esc(clip(JSON.stringify(v.thinkingValidation || v.validation || v, null, 1), 2000))}</pre></div>`,
      "Thinking Validation 尚未运行 — 空白占位"
    );
    const finalRows = chunk ? chunk.finalQA || [] : [];
    const finalBody = rowsBlock(
      finalRows,
      (f) => `<div class="artifact-card"><div class="small mono">${esc(f.questionId || "")}</div><pre class="json-box" style="max-height:220px;overflow:auto;white-space:pre-wrap">${esc(clip(JSON.stringify(f, null, 1), 3000))}</pre></div>`,
      "Final Statistics 尚未运行 — 空白占位"
    );

    const chunkPreviewUrl = chunk && book && chunk.chunkId
      ? `/api/local-preview/chunk-preview?${qs({ outputRoot: root, book: book.bookId, runId: book.runId, chunk: chunk.chunkId, token: state.token })}`
      : "";
    content.innerHTML = `
      ${pageHead("Local Stage Preview", `预览当前 run 的小节内容（含 Lean 数学审阅的自然语言版：小逻辑链下方 + 每题右下角“展开 Lean 验证”）。旧叙事 chunks 保持原文优先的折叠视图：每节先显示原文（交替高亮、MathML），点击右下角展开该节叙事分工、逻辑链、问题、Thinking 与 Answer。新的 <strong>Chapter 14–15 分块题轮（questions-only + 陷阱题参考 Thinking/Answer）</strong>：色条顶部只显示一次小节总任务与整节逻辑链；每个内切小节显示其负责的整节链部分 + 本小节小逻辑链 + 本块题目（1 道基础 QA、1 道陷阱 QA、1 道判断、1 道单选、1 道多选）。陷阱题附参考 Thinking + Answer，存 step 07/08，不在题面展示。其余 143 节仍为 v1 5 题；模型作答/Eval 在 Model Eval 页。`, `<button class="btn" id="localPreviewRefresh">Refresh</button><a class="btn" href="#/workflow/artifact-preview">Artifact Preview</a>`)}
      <div class="card">
        <div class="row" style="align-items:end;gap:12px;flex-wrap:wrap">
          <div class="field" style="flex:1;min-width:340px"><label for="localPreviewOutputRoot">Output Root</label><div class="row"><input id="localPreviewOutputRoot" value="${esc(root)}" /><button class="btn" id="localPreviewLoadRoot">加载目录</button>${leanPilotRoot ? `<button class="btn sm" id="localPreviewLeanPilot" title="切换到包含 Lean 自然语言审阅的试点数据（ch15）">切换到 Lean 试点数据</button>` : ""}</div>${leanPilotRoot ? `<div class="small muted" style="margin-top:5px">Lean 自然语言审阅在隔离试点 <span class="mono">${esc(leanPilotRoot)}</span>：点击按钮切换 Output Root 即可查看。</div>` : ""}</div>
          <div class="field" style="min-width:280px"><label for="localPreviewBook">Book</label><select id="localPreviewBook">${data.books.map(bookOption).join("")}</select></div>
          <div class="field" style="min-width:250px"><label for="localPreviewRun">Run</label><select id="localPreviewRun" ${(book.runs || []).length ? "" : "disabled"}>${(book.runs || []).map((r) => `<option value="${esc(r.runId)}" ${r.runId === book.runId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)}</option>`).join("") || `<option value="">无 run</option>`}</select></div>
          <div class="field" style="min-width:360px;flex:1"><label for="localPreviewChunk">Chunk</label><select id="localPreviewChunk" ${book.chunks && book.chunks.length ? "" : "disabled"}>${(book.chunks || []).map((c) => `<option value="${esc(c.chunkId)}" ${chunk && c.chunkId === chunk.chunkId ? "selected" : ""}>#${esc(c.order)} · ${c.previewOnly ? "仅预览/不处理 · " : ""}${esc(c.title || "(无标题)")} · ${fmtNum(c.charLen)} chars · ${c.innerSegmentCount ? `内切${c.innerSegmentCount}块 · ` : ""}${c.hasSectionLogic ? `逻辑✓ · Q${fmtNum(c.sectionQuestionCount)} · ` : ""}${c.hasChunkLogic ? "叙事✓ · " : ""}K ${fmtNum(c.knowledgeCount)} / Q ${fmtNum(c.questionCount)}</option>`).join("") || `<option value="">尚无 chunks</option>`}</select></div>
        </div>
        <div class="small muted" style="margin-top:10px">${book.runId ? `Run <span class="mono">${esc(book.runId)}</span> · ${badge(book.runStatus || "unknown")} · ${esc(fmtDate(book.updatedAt))}` : "No local run for this book yet — all stages are placeholders."} · Output <span class="mono">${esc(book.outputDir)}</span></div>
      </div>
      ${chunkPreviewUrl ? `<div class="row" style="align-items:center;justify-content:space-between;margin-top:14px"><div class="small muted"><strong>${esc(chunk.title || chunk.chunkId)}</strong> · ${esc(chunk.chunkId)} · ${fmtNum(chunk.charLen)} chars</div><a class="btn sm" id="localPreviewChunkFile" target="_blank" rel="noopener" href="${esc(chunkPreviewUrl)}">Open in new tab</a></div>
      <iframe id="localChunkPreviewFrame" title="Chunk Preview" src="${esc(chunkPreviewUrl)}" style="width:100%;height:82vh;min-height:760px;border:1px solid var(--line);border-radius:14px;background:#fff;margin-top:8px"></iframe>` : placeholder("尚无 chunk 可预览 — 空白占位")}
      <details style="margin-top:12px">
        <summary style="cursor:pointer;font-weight:600">全阶段节点卡片（调试视图）</summary>
        ${chunk ? `<div class="small muted" style="margin-top:8px">Selected chunk: <span class="mono">${esc(chunk.chunkId)}</span> · ${esc(chunk.title || "(无标题)")} · ${fmtNum(chunk.charLen)} chars</div>` : ""}
        <div class="preview-stage-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px;margin-top:12px">
          ${stageCard(1, cleanBody)}
          ${stageCard(2, rawBody)}
          ${stageCard(3, titlesBody)}
          ${stageCard(4, `<div class="card-title" style="font-size:14px">Knowledge</div>${knowledgeBody}<div class="card-title" style="font-size:14px;margin-top:14px">Questions</div>${questionBody}`)}
          ${stageCard(5, crossBody)}
          ${stageCard(6, classificationBody)}
          ${stageCard(7, answerBody)}
          ${stageCard(8, thinkingBody)}
          ${stageCard(9, validationBody)}
          ${stageCard(10, finalBody)}
        </div>
        <div class="notice" style="margin-top:12px">按 chunk 重新运行节点后，该 chunk 的对应阶段会从现有任务结果重新读取；其他 chunk 的记录不变。页面使用最新一次 run 的 artifacts。</div>
      </details>`;

    $("#localPreviewLoadRoot").addEventListener("click", () => {
      state.localPreviewOutputRoot = $("#localPreviewOutputRoot").value.trim();
      state.localPreviewBook = "";
      state.localPreviewRun = "";
      state.localPreviewChunk = "";
      pageLocalPreview(content);
    });
    $("#localPreviewLeanPilot")?.addEventListener("click", () => {
      state.localPreviewOutputRoot = leanPilotRoot;
      state.localPreviewBook = "Introduction to Geophysical Fluid Dynamics";
      state.localPreviewRun = "";
      // Land directly on ch15.2 (Geostrophic adjustment) — 5 blocks with Lean small-chain + per-question reviews.
      state.localPreviewChunk = "Introduction to Geophysical Fluid Dynamics::c104";
      pageLocalPreview(content);
    });
    $("#localPreviewBook").addEventListener("change", (e) => {
      state.localPreviewBook = e.target.value;
      state.localPreviewRun = "";
      state.localPreviewChunk = "";
      pageLocalPreview(content);
    });
    $("#localPreviewRun").addEventListener("change", (e) => {
      state.localPreviewRun = e.target.value;
      state.localPreviewChunk = "";
      pageLocalPreview(content);
    });
    $("#localPreviewChunk").addEventListener("change", (e) => {
      state.localPreviewChunk = e.target.value;
      pageLocalPreview(content);
    });
    $("#localPreviewRefresh").addEventListener("click", () => pageLocalPreview(content));
  }

  // ---------------------------------------------------------------------------
  // Artifact Preview — generated review Markdown rendered in the Web page
  // ---------------------------------------------------------------------------
  function highlightSegment(text, span, wrongQuote, correctQuote) {
    if (!text) return "";
    const escd = (x) => esc(x);
    if (span && span[0] != null && span[1] > span[0]) {
      return escd(text.slice(0, span[0]))
        + `<mark style="background:#ffd9d9;border-radius:3px;padding:0 2px;">${escd(text.slice(span[0], span[1]))}</mark>`
        + escd(text.slice(span[1]));
    }
    if (correctQuote) {
      const i = text.indexOf(correctQuote);
      if (i >= 0) return escd(text.slice(0, i))
        + `<mark style="background:#d9ffe0;border-radius:3px;padding:0 2px;">${escd(text.slice(i, i + correctQuote.length))}</mark>`
        + escd(text.slice(i + correctQuote.length));
    }
    return escd(text);
  }

  async function pageTextbookErrors(content) {
    setTitle("Textbook Errors");
    const root = state.texErrOutputRoot || getOutputRoot();
    let data = null, loadErr = "";
    try {
      data = await api(`/api/textbook-errors?${qs({ outputRoot: root, book: state.texErrBook || "", runId: "section-chunks-review-v1" })}`);
      if (data.books && data.books.length && !state.texErrBook) state.texErrBook = data.books[0].bookId;
    } catch (err) { loadErr = errorMessage(err); }
    if (!isActiveView(content)) return;
    const statusFilter = state.texErrStatus;
    const rows = (data && data.errors ? data.errors : []).filter((r) => statusFilter === "all" || r.status === statusFilter);
    const counts = {};
    ((data && data.errors) || []).forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
    const statusBadge = (st) => {
      const color = st === "open" ? "#c62828" : st === "repair_applied" ? "#2e7d32" : st === "acknowledged" ? "#ef6c00" : "#757575";
      return `<span style="background:${color};color:#fff;border-radius:10px;padding:1px 8px;font-size:12px;">${esc(st)}</span>`;
    };
    const cards = rows.length ? rows.map((r) => {
      const items = (r.affectedItems || []).map((it) => `<li><code>${esc(it.questionId)}</code> — ${esc(it.kind || "?")} · key ${esc(JSON.stringify(it.key))}${it.fixed ? ' · <strong style="color:#2e7d32;">item repaired</strong>' : ""}${it.missing ? " · missing" : ""}<br><span class="small">${esc(it.statement || "")}</span></li>`).join("");
      const actions = r.status === "open"
        ? `<button class="btn sm" data-texerr-ack="${esc(r.errorId)}">确认识别 (acknowledge)</button>`
        : r.status === "acknowledged" ? `<button class="btn sm" data-texerr-reopen="${esc(r.errorId)}">重新打开 (reopen)</button>` : "";
      return `<div class="card" style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div><strong>${esc(String(r.chunkId).split("::").pop())}</strong> · Section ${esc(r.sectionKey || "?")}${r.blockIndex != null ? ` · block ${esc(r.blockIndex)}` : ""} ${statusBadge(r.status)}</div>
          <div class="small">id <code>${esc(r.errorId)}</code> · 检测: ${esc(r.detectedBy || "")}</div>
        </div>
        ${r.segmentText ? `<div style="max-height:280px;overflow:auto;border:1px solid var(--border,#ddd);border-radius:6px;padding:8px;margin-top:8px;font-size:13px;line-height:1.5;white-space:pre-wrap;">${highlightSegment(r.segmentText, r.span, r.wrongQuote, r.correctedQuote)}</div>` : ""}
        <div style="margin-top:8px;"><span class="small" style="color:#c62828;">原文错误片段:</span> <code style="color:#c62828;">${esc(r.wrongQuote)}</code></div>
        ${r.correctedQuote ? `<div style="margin-top:4px;"><span class="small" style="color:#2e7d32;">修正后 (题目已按此为准):</span> <code style="color:#2e7d32;">${esc(r.correctedQuote)}</code></div>` : ""}
        ${r.explanation ? `<div class="small" style="margin-top:6px;">说明: ${esc(r.explanation)}</div>` : ""}
        ${r.evidence && r.evidence !== r.explanation ? `<div class="small" style="margin-top:4px;">证据: ${esc(r.evidence)}</div>` : ""}
        <div style="margin-top:8px;"><span class="small">受影响题目 (客观正确性优先于与教材一致):</span><ul style="margin:6px 0 0 16px;">${items || "<li>—</li>"}</ul></div>
        <div style="margin-top:8px;">${actions}</div>
      </div>`;
    }).join("") : `<div class="card empty">No textbook errors recorded${loadErr ? ` (${esc(loadErr)})` : ""}.</div>`;
    const statusButtons = ["all", "open", "repair_applied", "acknowledged", "dismissed"].map((st) =>
      `<button class="btn sm${statusFilter === st ? " primary" : ""}" data-texerr-filter="${st}">${st}${counts[st] !== undefined ? ` (${counts[st]})` : ""}</button>`).join(" ");
    content.innerHTML = `${pageHead("Textbook Errors", "教材原文错误登记与审阅。客观正确性优先于与教材一致:受影响题目已按修正事实修复;原文不做改动,此处高亮标记,并在后续 answer/thinking 生成时自动规避。", `<button class="btn" id="texErrReload">Refresh</button>`)}
      <div class="card">
        <div class="small">Output Root: <code>${esc(root)}</code> · Book: <code>${esc(state.texErrBook || "")}</code>${(data.books||[]).length>1?` · <select id="texErrBook">${(data.books||[]).map(b=>`<option value="${esc(b.bookId)}"${b.bookId===state.texErrBook?" selected":""}>${esc(b.bookId)}</option>`).join("")}</select>`:""}</div>
        <div style="margin-top:8px;">${statusButtons}</div>
      </div>
      ${cards}`;
    $("#texErrReload").addEventListener("click", () => pageTextbookErrors(content));
    $("#texErrBook")?.addEventListener("change", (e) => { state.texErrBook = e.target.value; pageTextbookErrors(content); });
    content.querySelectorAll("[data-texerr-filter]").forEach((b) => b.addEventListener("click", () => { state.texErrStatus = b.getAttribute("data-texerr-filter"); pageTextbookErrors(content); }));
    content.querySelectorAll("[data-texerr-ack]").forEach((b) => b.addEventListener("click", async () => {
      await api("/api/textbook-errors/status", { method: "POST", body: { outputRoot: root, book: state.texErrBook || BOOK_ID, errorId: b.getAttribute("data-texerr-ack"), status: "acknowledged" } });
      pageTextbookErrors(content);
    }));
    content.querySelectorAll("[data-texerr-reopen]").forEach((b) => b.addEventListener("click", async () => {
      await api("/api/textbook-errors/status", { method: "POST", body: { outputRoot: root, book: state.texErrBook || BOOK_ID, errorId: b.getAttribute("data-texerr-reopen"), status: "open" } });
      pageTextbookErrors(content);
    }));
  }

  async function pageArtifactPreview(content) {
    setTitle("Artifact Preview");
    const root = getOutputRoot();
    if (!root) {
      content.innerHTML = `${pageHead("Artifact Preview", "Output root is not configured.", `<a class="btn" href="#/config/input">Configure Input</a>`)}<div class="notice warn">Output root is required.</div>`;
      return;
    }
    let data;
    try {
      data = await api(`/api/local-review?${qs({ outputRoot: root, book: state.localPreviewBook })}`);
      if (!data.book && data.books && data.books.length) {
        state.localPreviewBook = "";
        data = await api(`/api/local-review?${qs({ outputRoot: root })}`);
      }
    } catch (err) {
      content.innerHTML = `${pageHead("Artifact Preview", "Unable to prepare the local review.")}<div class="notice error">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    if (!data.books || !data.books.length) {
      content.innerHTML = `${pageHead("Artifact Preview", `No local books found under <span class="mono">${esc(root)}</span>.`)}<div class="empty">The review files are generated from the local run artifacts.</div>`;
      return;
    }
    if (!state.localPreviewBook || !data.books.some((b) => b.bookId === state.localPreviewBook)) {
      state.localPreviewBook = data.book ? data.book.bookId : data.books[0].bookId;
    }
    if (data.book) state.localPreviewBook = data.book.bookId;
    const save = (bookId) => {
      state.localPreviewBook = bookId;
      pageArtifactPreview(content);
    };
    const docs = data.docs || [];
    const markdown = (value) => esc(value || "");
    const docRows = docs.length
      ? docs
          .map((doc) => {
            const primary = doc.id === "review";
            const viewHref = `/api/local-review/view?${qs({ outputRoot: root, book: data.book.bookId, id: doc.id, token: state.token })}`;
            return `<tr>
              <td>${primary ? `<strong>${esc(doc.label)}</strong>` : esc(doc.label)}</td>
              <td class="mono small">${esc(doc.file)}</td>
              <td class="small">${fmtNum(doc.size)}</td>
              <td class="small">${esc(fmtDate(doc.updatedAt))}</td>
              <td><a class="btn sm ${primary ? "primary" : ""}" data-review-view="${esc(doc.id)}" target="_blank" rel="noopener" href="${esc(viewHref)}">Open in browser</a></td>
            </tr>`;
          })
          .join("")
      : "";
    content.innerHTML = `
      ${pageHead("Artifact Preview", "Generates review.md from the current run and opens any listed Markdown document as a Web page. Formulas are rendered locally with bundled KaTeX → MathML; no VS Code or browser extension is required.", `<button class="btn" id="reviewRefresh">Refresh</button><a class="btn" href="#/workflow/local-preview">Local Stage Preview</a>`)}
      <div class="card">
        <div class="row" style="align-items:flex-end;gap:12px;flex-wrap:wrap">
          <div class="field" style="min-width:360px"><label for="reviewBook">Book</label><select id="reviewBook">${data.books.map((b) => `<option value="${esc(b.bookId)}" ${b.bookId === state.localPreviewBook ? "selected" : ""}>${esc(b.bookId)}${b.runId ? ` · ${esc(b.runStatus || "run")}` : " · 尚未运行"}</option>`).join("")}</select></div>
          <div class="small muted" style="padding-bottom:30px">${data.book && data.book.runId ? `Latest run <span class="mono">${esc(data.book.runId)}</span> · ${badge(data.book.runStatus || "unknown")} · ${esc(fmtDate(data.book.updatedAt))}` : "No run data for this book yet."}</div>
        </div>
        ${data.book && data.book.runId ? `<div class="small muted" style="margin-top:8px">Output: <span class="mono">${esc(data.book.outputDir)}</span></div>` : ""}
      </div>
      ${data.book && data.book.runId ? `<div class="card">
        <div class="card-title">Review documents</div>
        <div class="card-sub">review.md aggregates the current run's stage counts, accepted knowledge / questions / answers and links to the full reports. Open it in the browser for manual review; Markdown links between reports work as Web-view links.</div>
        ${docs.length ? `<div class="table-wrap"><table><thead><tr><th>Document</th><th>File</th><th>Size</th><th>Updated</th><th></th></tr></thead><tbody>${docRows}</tbody></table></div>` : `<div class="empty">No review documents are available yet.</div>`}
      </div>` : `<div class="notice warn">This book has no run yet. Run clean / chunk / titles first, then reopen this page to generate review.md.</div>`}
      <div class="notice" style="margin-top:12px">Markdown is rendered locally by the Web server with the bundled KaTeX MathML renderer. No VS Code or Chrome extension is required, and no document is sent to a remote service.</div>`;
    $("#reviewBook").addEventListener("change", (e) => save(e.target.value));
    $("#reviewRefresh").addEventListener("click", () => pageArtifactPreview(content));
  }

  // ---------------------------------------------------------------------------
  // Run plan preview / start
  // ---------------------------------------------------------------------------
  async function pagePreview(content) {
    setTitle("Run Plan Preview");
    state.preview = null;
    content.innerHTML = `
      ${pageHead("Run Plan Preview", "Preflight runs deterministic cleaning and chunking to estimate the plan without model calls. Starting a run is explicit.", `<button class="btn" id="previewRefresh">Run Preflight</button>`)}
      <div class="card">
        <div class="row">
          <div class="field grow"><label for="previewRunId">Run ID (optional, letters/digits/._-)</label><input id="previewRunId" type="text" placeholder="auto-generated if empty" class="mono"></div>
          <button class="btn primary" id="startRun" disabled>Start Run</button>
        </div>
        <div class="tiny muted" style="margin-top:8px">Uses the saved Input & Books and settings. A run starts the real workflow in the background; the Web page stays connected.</div>
      </div>
      <div id="previewResult" style="margin-top:16px"><div class="empty">Run a preflight to estimate chunks, pairs and task counts.</div></div>`;
    async function doPreview() {
      const result = await api("/api/workflow/preview", { method: "POST", body: {} });
      if (!isActiveView(content)) return;
      state.preview = result;
      renderPreviewResult(result);
    }
    function renderPreviewResult(plan) {
      const el = $("#previewResult");
      if (!el || !plan) return;
      const pairs = plan.pairs || {};
      const taskTypes = plan.taskTypes || {};
      el.innerHTML = `
        <div class="grid grid-4">
          <div class="stat"><div class="stat-label">Books</div><div class="stat-value">${plan.books ? plan.books.length : "—"}</div><div class="stat-sub">Markdown: ${plan.inputFiles ? plan.inputFiles.length : 0}</div></div>
          <div class="stat"><div class="stat-label">Estimated chunks</div><div class="stat-value">${fmtNum(plan.chunkEstimateKnown ? plan.chunkEstimate.totalChunks : null)}</div><div class="stat-sub">${plan.chunkEstimateKnown ? "Deterministic preflight" : "Unknown"}</div></div>
          <div class="stat"><div class="stat-label">Potential pairs</div><div class="stat-value">${fmtNum(pairs.totalPairs)}</div><div class="stat-sub">same ${fmtNum(pairs.sameBookPairs)} · cross ${fmtNum(pairs.crossBookPairs)}</div></div>
          <div class="stat"><div class="stat-label">Ready to start</div><div class="stat-value">${plan.ready ? "Yes" : "No"}</div><div class="stat-sub">${plan.errors.length} blocking errors</div></div>
        </div>
        ${warningsBlock(plan.warnings, plan.errors)}
        <div class="grid grid-2" style="margin-top:14px">
          <div class="card"><div class="card-title">Workflow</div><div class="card-sub">Toggles from the saved configuration.</div><div class="table-wrap"><table><thead><tr><th>Step</th><th>Enabled</th></tr></thead><tbody>${plan.workflow.map((w) => `<tr><td>${esc(w.label)}</td><td>${w.enabled ? `<span class="badge green">enabled</span>` : `<span class="badge gray">disabled</span>`}</td></tr>`).join("")}</tbody></table></div></div>
          <div class="card"><div class="card-title">Task type estimates</div><div class="card-sub">Question-dependent counts are reported as unknown rather than guessed.</div><div class="table-wrap"><table><thead><tr><th>Task type</th><th>Estimated count</th></tr></thead><tbody>${Object.entries(taskTypes).map(([k, v]) => `<tr><td class="mono small">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div></div>
        </div>
        <div class="card" style="margin-top:14px"><div class="card-title">Models and concurrency</div><div class="table-wrap"><table><thead><tr><th>Role</th><th>Resolved model</th></tr></thead><tbody>${Object.entries(plan.modelAssignments || {}).map(([role, model]) => `<tr><td class="mono small">${esc(role)}</td><td class="mono small">${esc(model || "unresolved")}</td></tr>`).join("")}</tbody></table></div><dl class="kv" style="margin-top:10px"><dt>Global concurrency</dt><dd>${esc(plan.concurrency ? plan.concurrency.global : "—")}</dd><dt>Cross worker cap</dt><dd>${esc(plan.concurrency && plan.concurrency.cross ? plan.concurrency.cross : "global")}</dd><dt>External dependencies</dt><dd>${plan.externalDependencies && plan.externalDependencies.length ? esc(plan.externalDependencies.join(", ")) : "None — bundled modules (standalone runtime)"}</dd><dt>Potentially skipped</dt><dd>${plan.skipped && plan.skipped.length ? plan.skipped.map(esc).join("<br>") : "None"}</dd></dl></div>`;
      $("#startRun").disabled = !plan.ready;
    }
    $("#previewRefresh").addEventListener("click", async () => {
      try {
        await doPreview();
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
    $("#startRun").addEventListener("click", async () => {
      const runId = $("#previewRunId").value.trim();
      try {
        const result = await api("/api/runs", { method: "POST", body: runId ? { runId } : {} });
        toast(`Run started: ${result.runId}`, "ok");
        location.hash = `#/runs/${result.runId}`;
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    });
    try {
      await doPreview();
    } catch (err) {
      if (!isActiveView(content)) return;
      const el = $("#previewResult");
      if (el) el.innerHTML = `<div class="notice error">${esc(err.message)}</div>`;
    }
  }

  // ---------------------------------------------------------------------------
  // Runs list
  // ---------------------------------------------------------------------------
  async function pageRuns(content, activeOnly) {
    setTitle(activeOnly ? "Active Runs" : "Run History");
    let runs = [];
    let err = null;
    try {
      runs = await refreshRuns();
    } catch (e) {
      err = e.message;
    }
    if (!isActiveView(content)) return;
    const filtered = activeOnly ? runs.filter((r) => ["running", "paused", "starting", "partial"].includes(r.status)) : runs;
    content.innerHTML = `
      ${pageHead(activeOnly ? "Active Runs" : "Run History", activeOnly ? "Runs that are currently running, paused or partially completed." : "All runs under the configured output root. Open a run for the live monitor.", `<button class="btn" id="runsRefresh">Refresh</button><a class="btn primary" href="#/workflow/preview">New Run</a>`)}
      ${err ? `<div class="notice warn">${esc(err)}</div>` : ""}
      ${filtered.length ? `<div class="table-wrap"><table><thead><tr><th>Run</th><th>Status</th><th>Updated</th><th>Tasks</th><th></th></tr></thead><tbody>${filtered.map((r) => `<tr><td class="mono">${esc(r.runId)}</td><td>${badge(r.status)}</td><td>${esc(fmtDate(r.updatedAt))}</td><td class="small">${esc(JSON.stringify((r.taskStatus && r.taskStatus.byStatus) || {}))}</td><td><a class="btn sm" href="#/runs/${esc(r.runId)}">Monitor</a></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">${activeOnly ? "No active runs." : "No runs yet."}</div>`}`;
    $("#runsRefresh").addEventListener("click", () => renderRoute());
  }

  // ---------------------------------------------------------------------------
  // Run monitor
  // ---------------------------------------------------------------------------
  async function loadRunMonitor(runId) {
    const outputRoot = getOutputRoot();
    if (!outputRoot) throw new Error("outputRoot is not configured.");
    const data = await api(`/api/runs/${encodeURIComponent(runId)}?${qs({ outputRoot })}`);
    const tasksData = await api(`/api/runs/${encodeURIComponent(runId)}/tasks?${qs({ outputRoot })}`);
    const logs = await api(`/api/runs/${encodeURIComponent(runId)}/logs?${qs({ outputRoot, tail: 400 })}`);
    return { data, tasks: tasksData.tasks || [], logs: logs.lines || [], outputRoot };
  }

  function runProgressHtml(runInfo) {
    const tasks = runInfo.tasks || [];
    const byStatus = {};
    const byStep = {};
    const byBook = {};
    for (const t of tasks) {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      if (!byStep[t.step]) byStep[t.step] = { total: 0, done: 0, failed: 0 };
      byStep[t.step].total++;
      if (t.status === "succeeded") byStep[t.step].done++;
      if (t.status === "failed" || t.status === "blocked") byStep[t.step].failed++;
      const book = t.bookId || "cross-book";
      if (!byBook[book]) byBook[book] = { total: 0, done: 0, failed: 0 };
      byBook[book].total++;
      if (t.status === "succeeded") byBook[book].done++;
      if (t.status === "failed" || t.status === "blocked") byBook[book].failed++;
    }
    const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);
    return `<div class="grid grid-2"><div class="card"><div class="card-title">Overall task status</div><div class="grid grid-4">${["pending", "running", "succeeded", "failed", "blocked", "skipped"].map((s) => `<div><div class="stat-label">${esc(s)}</div><div class="stat-value">${fmtNum(byStatus[s] || 0)}</div></div>`).join("")}</div></div><div class="card"><div class="card-title">Book progress</div>${Object.entries(byBook).map(([book, v]) => `<div class="progress-line"><span>${esc(book)}</span><div class="progress"><span style="width:${pct(v.done, v.total)}%"></span></div><span>${v.done}/${v.total}</span></div>`).join("")}</div></div>
      <div class="card" style="margin-top:14px"><div class="card-title">Step progress</div>${Object.entries(byStep).sort((a,b)=>Number(a[0])-Number(b[0])).map(([step, v]) => `<div class="progress-line"><span>Step ${esc(step)}</span><div class="progress"><span style="width:${pct(v.done, v.total)}%"></span></div><span>${v.done}/${v.total}${v.failed ? ` · ${v.failed} failed` : ""}</span></div>`).join("")}</div>`;
  }

  function renderRunTasksHtml(runInfo) {
    const tasks = runInfo.tasks || [];
    const checked = runInfo.checked || new Set();
    const rows = tasks.slice(0, 1000);
    return `<div class="table-wrap"><table><thead><tr><th></th><th>Task</th><th>Type</th><th>Step</th><th>Book</th><th>Status</th><th>Attempts</th><th>Started</th><th>Finished</th><th>Error</th></tr></thead><tbody>${rows
      .map((t) => `<tr class="clickable" data-task-id="${esc(t.id)}"><td><input type="checkbox" data-task-check="${esc(t.id)}" ${checked.has(t.id) ? "checked" : ""}></td><td class="mono tiny">${esc(t.id)}</td><td class="small">${esc(t.type)}</td><td>${esc(t.step)}</td><td>${esc(t.bookId || "—")}</td><td>${badge(t.status)}</td><td>${esc(t.attempts)}/${esc(t.maxAttempts)}</td><td class="tiny">${esc(fmtDate(t.startedAt))}</td><td class="tiny">${esc(fmtDate(t.finishedAt))}</td><td class="small">${esc(t.error && t.error.message || "")}</td></tr>`)
      .join("")}</tbody></table></div>${tasks.length > rows.length ? `<div class="tiny muted" style="margin-top:6px">Showing first ${rows.length} of ${tasks.length} tasks.</div>` : ""}`;
  }

  function renderTaskDetail(task) {
    if (!task) return `<div class="empty">Click a task row to inspect its payload, result, attempts and errors.</div>`;
    return `<div class="card"><div class="card-title mono">${esc(task.id)}</div><div class="card-sub">${esc(task.type)} · step ${esc(task.step)} · ${badge(task.status)}</div><dl class="kv">
      <dt>Book ID</dt><dd>${esc(task.bookId || "—")}</dd><dt>Space ID</dt><dd>${esc(task.spaceId || "—")}</dd><dt>Payload</dt><dd><div class="json-box">${esc(JSON.stringify(task.payload || {}, null, 2))}</div></dd><dt>Result</dt><dd><div class="json-box">${esc(JSON.stringify(task.result || null, null, 2))}</div></dd><dt>Deps</dt><dd class="small">${(task.deps || []).map((d) => `<span class="mono">${esc(d)}</span>`).join("<br>")}</dd><dt>Attempts</dt><dd>${esc(task.attempts)} / ${esc(task.maxAttempts)}</dd><dt>Retry history</dt><dd><div class="json-box">${esc(JSON.stringify(task.retryHistory || task.attemptsHistory || [], null, 2))}</div></dd><dt>Error</dt><dd>${task.error ? `<div class="json-box">${esc(JSON.stringify(task.error, null, 2))}</div>` : "—"}</dd></dl></div>`;
  }

  function renderLogsHtml(logs, filter = {}) {
    const lines = (logs || []).map((x) => x.line || "").filter((line) => {
      if (filter.q && !line.toLowerCase().includes(String(filter.q).toLowerCase())) return false;
      if (filter.level && !new RegExp(`\\b${filter.level}\\b`, "i").test(line)) return false;
      return true;
    });
    return `<div class="log-view" id="logView">${esc(lines.slice(-400).join("\n") || "No log lines yet.")}</div>`;
  }

  async function pageRunMonitor(content, runId) {
    setTitle("Run Monitor");
    const outputRoot = getOutputRoot();
    if (!outputRoot) {
      content.innerHTML = `${pageHead("Run Monitor", "No output root configured.", `<a class="btn" href="#/config/input">Configure</a>`)}`;
      return;
    }
    const runInfo = {
      runId,
      outputRoot,
      data: null,
      tasks: [],
      logs: [],
      filters: { status: "", type: "", book: "", step: "", q: "" },
      checked: new Set(),
      selectedTaskId: null,
      logFilter: { q: "", level: "" },
    };
    async function refresh() {
      try {
        const loaded = await loadRunMonitor(runId);
        if (!isActiveView(content)) return;
        runInfo.data = loaded.data;
        runInfo.tasks = loaded.tasks;
        runInfo.logs = loaded.logs;
        state.runMonitor = runInfo;
        renderView();
      } catch (err) {
        if (!isActiveView(content)) return;
        content.innerHTML = `${pageHead("Run Monitor", esc(err.message))}`;
      }
    }
    function renderView() {
      if (!isActiveView(content)) return;
      const data = runInfo.data || {};
      const stateData = data.state || {};
      const status = stateData.status || data.status || "unknown";
      const tasks = runInfo.tasks || [];
      const typeOptions = [...new Set(tasks.map((t) => t.type))].sort();
      const bookOptions = [...new Set(tasks.map((t) => t.bookId || "cross-book"))].sort();
      const stepOptions = [...new Set(tasks.map((t) => t.step))].sort((a, b) => Number(a) - Number(b));
      let visible = tasks;
      const f = runInfo.filters;
      if (f.status) visible = visible.filter((t) => t.status === f.status);
      if (f.type) visible = visible.filter((t) => t.type === f.type);
      if (f.book) visible = visible.filter((t) => (t.bookId || "cross-book") === f.book);
      if (f.step) visible = visible.filter((t) => String(t.step) === String(f.step));
      if (f.q) {
        const needle = f.q.toLowerCase();
        visible = visible.filter((t) => [t.id, t.type, t.bookId, t.error && t.error.message].some((v) => String(v || "").toLowerCase().includes(needle)));
      }
      const selectedTask = runInfo.selectedTaskId ? tasks.find((t) => t.id === runInfo.selectedTaskId) : null;
      content.innerHTML = `
        ${pageHead(`Run ${runId}`, `Mode ${esc(data.manifest ? "snapshot" : "")} · ${esc(status)} · Output ${esc(outputRoot)}`, `<span class="badge ${statusClass(status)}">${esc(status)}</span> <button class="btn" id="runRefresh">Refresh</button> <button class="btn" id="runPause">Pause</button> <button class="btn primary" id="runResume">Resume</button> <button class="btn danger" id="runStop">Stop</button> <button class="btn warn" id="runRetry">Retry Failed</button>`)}
        ${runProgressHtml(runInfo)}
        <div class="card" style="margin-top:14px">
          <div class="row" style="justify-content:space-between"><div><div class="card-title">Tasks</div><div class="card-sub">Filter, inspect and rerun selected tasks. Buttons call the same workflow service as the CLI.</div></div><div class="row"><button class="btn sm" id="runSelectedTasks" disabled>Run selected</button></div></div>
          <div class="row" style="margin:10px 0">
            <select id="filterStatus"><option value="">All status</option>${["pending", "running", "succeeded", "failed", "blocked", "skipped"].map((s) => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <select id="filterType"><option value="">All types</option>${typeOptions.map((t) => `<option value="${esc(t)}" ${f.type === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>
            <select id="filterBook"><option value="">All books</option>${bookOptions.map((b) => `<option value="${esc(b)}" ${f.book === b ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>
            <select id="filterStep"><option value="">All steps</option>${stepOptions.map((s) => `<option value="${esc(s)}" ${String(f.step) === String(s) ? "selected" : ""}>step ${esc(s)}</option>`).join("")}</select>
            <input id="filterQ" placeholder="Search task id / type / error" value="${esc(f.q)}" style="min-width:220px">
          </div>
          <div id="runTaskTable">${renderRunTasksHtml({ tasks: visible, checked: runInfo.checked })}</div>
          <div class="tiny muted" style="margin-top:6px">Showing ${visible.length} of ${tasks.length} tasks.</div>
        </div>
        <div class="grid grid-2" style="margin-top:14px">
          <div id="runTaskDetail">${renderTaskDetail(selectedTask)}</div>
          <div class="card"><div class="card-title">Live logs</div><div class="row" style="margin-bottom:8px"><input id="logSearch" placeholder="Search log" value="${esc(runInfo.logFilter.q)}"><select id="logLevel"><option value="">All levels</option><option value="ERROR" ${runInfo.logFilter.level === "ERROR" ? "selected" : ""}>ERROR</option><option value="WARN" ${runInfo.logFilter.level === "WARN" ? "selected" : ""}>WARN</option><option value="INFO" ${runInfo.logFilter.level === "INFO" ? "selected" : ""}>INFO</option></select></div>${renderLogsHtml(runInfo.logs, runInfo.logFilter)}</div>
        </div>`;
      const actions = {
        runRefresh: () => refresh(),
        runPause: () => postAction("pause"),
        runResume: () => postAction("resume"),
        runStop: () => postAction("stop"),
        runRetry: () => postAction("retry"),
      };
      for (const [id, fn] of Object.entries(actions)) $(`#${id}`)?.addEventListener("click", fn);
      $("#runSelectedTasks")?.addEventListener("click", async () => {
        const ids = [...runInfo.checked];
        if (!ids.length) return toast("Select at least one task.", "error");
        try {
          await api(`/api/runs/${encodeURIComponent(runId)}/tasks/run`, { method: "POST", body: { taskIds: ids }, ...{}});
          toast(`Queued ${ids.length} task(s).`, "ok");
          await refresh();
        } catch (err) {
          toast(errorMessage(err), "error");
        }
      });
      for (const [id, key] of [["filterStatus", "status"], ["filterType", "type"], ["filterBook", "book"], ["filterStep", "step"], ["filterQ", "q"]]) {
        $(`#${id}`)?.addEventListener("change", (e) => {
          runInfo.filters[key] = e.target.value;
          renderView();
        });
      }
      $("#filterQ")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          runInfo.filters.q = e.target.value;
          renderView();
        }
      });
      $("#logSearch")?.addEventListener("input", (e) => {
        runInfo.logFilter.q = e.target.value;
        const view = $("#logView");
        if (view) view.outerHTML = renderLogsHtml(runInfo.logs, runInfo.logFilter);
      });
      $("#logLevel")?.addEventListener("change", (e) => {
        runInfo.logFilter.level = e.target.value;
        const view = $("#logView");
        if (view) view.outerHTML = renderLogsHtml(runInfo.logs, runInfo.logFilter);
      });
      $$("[data-task-check]").forEach((cb) =>
        cb.addEventListener("change", (e) => {
          if (e.target.checked) runInfo.checked.add(cb.dataset.taskCheck);
          else runInfo.checked.delete(cb.dataset.taskCheck);
          const btn = $("#runSelectedTasks");
          if (btn) btn.disabled = runInfo.checked.size === 0;
        })
      );
      $$("[data-task-id]").forEach((row) => {
        row.addEventListener("click", (e) => {
          if (e.target.matches("input")) return;
          runInfo.selectedTaskId = row.dataset.taskId;
          const task = tasks.find((t) => t.id === row.dataset.taskId);
          const detail = $("#runTaskDetail");
          if (detail) detail.innerHTML = renderTaskDetail(task);
        });
      });
      const selectedButton = $("#runSelectedTasks");
      if (selectedButton) selectedButton.disabled = runInfo.checked.size === 0;
    }
    async function postAction(action) {
      try {
        await api(`/api/runs/${encodeURIComponent(runId)}/${action}`, { method: "POST" });
        toast(`Run ${action} requested.`, "ok");
        await refresh();
      } catch (err) {
        toast(errorMessage(err), "error");
      }
    }
    state.runMonitor = runInfo;
    await refresh();
    if (state.eventSource) state.eventSource.close();
    const tokenParam = state.token ? `&token=${encodeURIComponent(state.token)}` : "";
    const es = new EventSource(`/api/runs/${encodeURIComponent(runId)}/events?${qs({ outputRoot })}${tokenParam}`);
    const eventTypes = ["run.state", "run.started", "run.resumed", "run.paused", "run.stopped", "run.completed", "run.failed", "task.started", "task.succeeded", "task.failed", "task.retrying", "artifact.updated"];
    let timer = null;
    const schedule = () => {
      if (timer) return;
      timer = setTimeout(async () => {
        timer = null;
        if (state.route !== `/runs/${runId}`) return;
        try {
          const loaded = await loadRunMonitor(runId);
          runInfo.data = loaded.data;
          runInfo.tasks = loaded.tasks;
          runInfo.logs = loaded.logs;
          if (state.route === `/runs/${runId}`) renderView();
        } catch {
          /* transient */
        }
      }, 700);
    };
    for (const type of eventTypes) es.addEventListener(type, schedule);
    es.onerror = () => {
      /* browser reconnects automatically */
    };
    state.eventSource = es;
  }

  // ---------------------------------------------------------------------------
  // Artifacts
  // ---------------------------------------------------------------------------
  async function renderChunkArtifactBrowser(content, runId, chunks) {
    const body = content.querySelector("#artifactBody");
    if (!body) return;
    const rows = [...chunks].sort(
      (a, b) =>
        String(a.bookId || "").localeCompare(String(b.bookId || "")) ||
        Number(a.order || 0) - Number(b.order || 0)
    );
    if (!rows.length) {
      body.innerHTML = `<div class="empty">No chunks in this run yet.</div>`;
      return;
    }
    if (!state.artifactChunkId || !rows.some((row) => row.chunkId === state.artifactChunkId)) {
      state.artifactChunkId = rows[0].chunkId;
    }
    body.innerHTML = `
      <div class="row" style="margin-bottom:10px;align-items:center"><input id="artifactSearch" placeholder="Filter chunks by title, chapter or id…" style="min-width:360px"><span class="small muted">${rows.length} chunk(s) · summary loaded, detail on demand</span></div>
      <div id="artifactChunkList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px;max-height:380px;overflow:auto;padding:2px"></div>
      <div id="artifactChunkDetail" style="margin-top:12px"><div class="empty">Select a chunk to load its content.</div></div>`;
    let artifactSearch = "";

    function renderChunkList() {
      const needle = artifactSearch.toLowerCase();
      const list = rows.filter((row) => {
        if (!needle) return true;
        return [
          row.chunkId,
          row.bookId,
          row.title,
          ...(row.titlePath || []),
          ...(row.chapterPath || []),
          ...(row.headings || []),
          row.contentPreview,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle);
      });
      const listEl = $("#artifactChunkList");
      if (!listEl) return;
      if (!list.length) {
        listEl.innerHTML = `<div class="empty" style="grid-column:1/-1">No chunks match this filter.</div>`;
        return;
      }
      listEl.innerHTML = list
        .map((row) => {
          const selected = String(row.chunkId) === String(state.artifactChunkId);
          return `<button type="button" data-artifact-chunk="${esc(row.chunkId)}" class="btn ${selected ? "primary" : ""}" style="display:block;width:100%;text-align:left;padding:10px 12px;white-space:normal">
            <div class="row" style="justify-content:space-between;gap:8px"><strong>#${esc(row.order)}</strong><span class="small">${fmtNum(row.charLen)} chars</span></div>
            <div class="small" style="margin-top:3px;font-weight:600">${esc(row.title || "(untitled)")}</div>
            <div class="artifact-meta" style="margin-top:3px">${esc(row.chunkId)}</div>
          </button>`;
        })
        .join("");
    }

    function markSelected() {
      $$("#artifactChunkList [data-artifact-chunk]").forEach((el) => {
        el.classList.toggle("primary", String(el.dataset.artifactChunk) === String(state.artifactChunkId));
      });
    }

    async function showChunk(chunkId) {
      state.artifactChunkId = chunkId;
      markSelected();
      const detail = $("#artifactChunkDetail");
      if (!detail) return;
      detail.innerHTML = `<div class="empty">Loading chunk detail…</div>`;
      try {
        const data = await api(
          `/api/runs/${encodeURIComponent(runId)}/artifacts/chunks?${qs({
            outputRoot: getOutputRoot(),
            chunkId,
            limit: 1,
          })}`
        );
        const row = (data.rows || [])[0];
        if (!row) throw new Error(`Chunk not found: ${chunkId}`);
        const path = [...(row.chapterPath || []), ...(row.titlePath || [])].filter(Boolean).join(" → ");
        const range = row.sourceRange
          ? `lines ${esc(row.sourceRange.startLine ?? "?")}–${esc(row.sourceRange.endLine ?? "?")}`
          : "";
        detail.innerHTML = `<div class="card" style="margin:0">
          <div class="row" style="justify-content:space-between;align-items:flex-start;gap:16px">
            <div><div class="small mono">${esc(row.chunkId)}</div><h3 style="margin:4px 0 3px">${esc(row.title || "(untitled)")}</h3></div>
            <div class="row"><span class="badge gray">${fmtNum(row.charLen)} chars</span><button class="btn sm" id="chunkOpenStagePreview">Local Stage Preview</button><a class="btn sm" target="_blank" rel="noopener" href="/api/local-preview/chunk-preview?${qs({ outputRoot: getOutputRoot(), book: row.bookId, chunk: row.chunkId, token: state.token })}">Chunk Preview</a></div>
          </div>
          <div class="artifact-meta">Chapter: ${esc(path || "—")}</div>
          <div class="artifact-meta">${range ? `${range} · ` : ""}offset ${esc(row.sourceStartOffset ?? "—")}–${esc(row.sourceEndOffset ?? "—")}${row.role ? ` · role ${esc(row.role)}` : ""}</div>
          <details open style="margin-top:10px"><summary>Chunk content</summary><pre class="artifact-body" style="max-height:55vh;overflow:auto;white-space:pre-wrap">${esc(row.content || row.text || "")}</pre></details>
          ${row.premise ? `<details style="margin-top:8px"><summary>Premise context (${(row.premiseRefs || []).length} references)</summary><pre class="artifact-body" style="white-space:pre-wrap">${esc(row.premise)}</pre></details>` : ""}
          <details style="margin-top:8px"><summary>Structured record</summary><div class="json-box" style="max-height:320px;overflow:auto">${esc(JSON.stringify(row, null, 2))}</div></details>
        </div>`;
        $("#chunkOpenStagePreview").addEventListener("click", () => {
          state.localPreviewBook = row.bookId || "";
          state.localPreviewChunk = row.chunkId;
          location.hash = "#/workflow/local-preview";
        });
      } catch (err) {
        detail.innerHTML = `<div class="notice error">${esc(err.message)}</div>`;
      }
    }

    renderChunkList();
    $("#artifactSearch").addEventListener("input", (e) => {
      artifactSearch = e.target.value;
      renderChunkList();
      markSelected();
    });
    $("#artifactChunkList").addEventListener("click", (e) => {
      const button = e.target.closest("[data-artifact-chunk]");
      if (button) showChunk(button.dataset.artifactChunk);
    });
    await showChunk(state.artifactChunkId);
  }

  async function pageArtifacts(content, type) {
    const titles = { chunks: "Chunks", knowledge: "Knowledge Points", questions: "Questions", answers: "Answers", thinking: "Thinking", overview: "Overview" };
    setTitle(titles[type] || "Artifacts");
    let runs = [];
    try {
      runs = await refreshRuns();
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead(titles[type] || "Artifacts", "Output root is not configured.", `<a class="btn" href="#/config/input">Configure Input</a>`)}<div class="notice warn">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    if (!state.artifactRunId || !runs.some((r) => r.runId === state.artifactRunId)) {
      state.artifactRunId = runs[0]?.runId || null;
    }
    const runId = state.artifactRunId;
    if (!runId) {
      content.innerHTML = `${pageHead(titles[type] || "Artifacts", "No runs available.", `<a class="btn primary" href="#/workflow/preview">New Run</a>`)}<div class="empty">Start a run to generate artifacts.</div>`;
      return;
    }
    const runSelect = `<select id="artifactRun" style="min-width:260px">${runs.map((r) => `<option value="${esc(r.runId)}" ${r.runId === runId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)}</option>`).join("")}</select>`;
    const actions = `${runSelect}<button class="btn" id="artifactRefresh">Refresh</button>`;
    if (type === "overview") {
      await renderOverviewPage(content, runs, runId, actions);
      return;
    }
    const artifactSub =
      type === "chunks"
        ? "Raw chunk records — this is the artifact browser, not the all-stage Local Stage Preview. The chunk list loads lightweight summaries first; source content is fetched only for the selected chunk."
        : "Raw run records — not the all-stage Local Stage Preview. Loaded directly from the run's artifact JSONL files.";
    content.innerHTML = `${pageHead(titles[type] || "Artifacts", artifactSub, actions)}<div id="artifactBody"><div class="empty">Loading artifacts…</div></div>`;
    $("#artifactRun").addEventListener("change", (e) => {
      state.artifactRunId = e.target.value;
      state.artifactRows = [];
      renderRoute();
    });
    $("#artifactRefresh").addEventListener("click", () => renderRoute());
    let rows = [];
    try {
      const data = await api(
        `/api/runs/${encodeURIComponent(runId)}/artifacts/${type}?${qs({
          outputRoot: getOutputRoot(),
          limit: 500,
          ...(type === "chunks" ? { view: "summary" } : {}),
        })}`
      );
      rows = data.rows || [];
    } catch (err) {
      if (!isActiveView(content)) return;
      $("#artifactBody").innerHTML = `<div class="notice error">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    state.artifactRows = rows;
    state.artifactType = type;
    if (type === "chunks") {
      renderChunkArtifactBrowser(content, runId, rows);
      return;
    }
    content.querySelector("#artifactBody").innerHTML = `
      <div class="row" style="margin-bottom:10px"><input id="artifactSearch" placeholder="Filter ${esc(titles[type] || type)}…" style="min-width:320px">${type === "questions" ? `<select id="artifactQuestionType"><option value="">All question types</option><option value="basic">Basic</option><option value="single">Single</option><option value="cross">Cross</option></select>` : ""}<span class="small muted">${rows.length} row(s)</span></div>
      <div id="artifactList"></div>`;
    let artifactSearch = "";
    let artifactQuestionType = "";
    function renderRows(list) {
      const el = $("#artifactList");
      if (!el) return;
      if (!list.length) {
        el.innerHTML = `<div class="empty">No records for this artifact yet.</div>`;
        return;
      }
      const sourceBlock = (row) => {
        const paragraphs = row.sourceParagraphs || [
          ...(row.sourceParagraphsA || []),
          ...(row.sourceParagraphsB || []),
        ];
        if (!paragraphs.length) return "";
        return `<details><summary>Source paragraphs (${paragraphs.length})</summary><div class="json-box">${esc(paragraphs.map((p) => `${p.paragraphId || ""}: ${p.text || ""}`).join("\n\n"))}</div></details>`;
      };
      const answerBlock = (row) =>
        `<div class="artifact-body">${esc(row.answer || "")}</div>
         ${row.questionRecord ? `<div class="artifact-meta">Question: ${esc(row.questionRecord.question || "")}</div>` : ""}
         <details><summary>Answer pipeline / validation</summary><div class="json-box">${esc(JSON.stringify({ answer_pipeline: row.answer_pipeline || null, answerValidation: row.answerValidation || null, counterexampleEvaluation: row.counterexampleEvaluation || null }, null, 2))}</div></details>`;
      const thinkingBlock = (row) =>
        `<div class="artifact-body">${esc(row.thinking || "")}</div>
         <details><summary>Thinking plan / draft / validation</summary><div class="json-box">${esc(JSON.stringify({ thinkingPlan: row.thinkingPlan || null, thinkingDraft: row.thinkingDraft || null, thinkingValidation: row.thinkingValidation || null }, null, 2))}</div></details>`;
      el.innerHTML = list
        .map((row) => {
          let title = row.questionId || row.chunkId || row.knowledgeId || row.id || "";
          let body = "";
          if (type === "answers") {
            title = row.questionRecord ? row.questionRecord.question : row.question || title;
            body = answerBlock(row);
          } else if (type === "thinking") {
            title = row.question || (row.questionRecord && row.questionRecord.question) || title;
            body = thinkingBlock(row);
          } else if (type === "questions") {
            title = row.question || title;
            body = `<div class="row" style="margin-top:6px">${badge(row.questionType || "question")} ${row.counterexample ? badge("counterexample") : ""} ${badge(row.status || "")}</div>
              ${row.counterexample ? `<div class="artifact-meta">Counterexample: ${esc(row.counterexample.flawType || "")} — ${esc(row.counterexample.falsePremise || "")}<br>Expected correction: ${esc(row.counterexample.expectedCorrection || "")}</div>` : ""}
              <div class="artifact-meta">Knowledge targets: ${esc((row.knowledgeTargets || []).map((k) => k.knowledgeId || k).join(", ") || "—")}</div>
              <div class="artifact-meta">Value: ${esc(row.valueCheck ? JSON.stringify(row.valueCheck) : "—")}</div>
              <div class="artifact-meta">Format: ${esc(row.formatCheck ? (row.formatCheck.passed === false ? "failed" : "passed") : "—")}</div>`;
          } else if (type === "knowledge") {
            title = row.knowledgeId || title;
            body = `<div class="artifact-body">${esc(row.proposition || "")}</div>
              <div class="artifact-meta">Chunk: ${esc(row.chunkId || "—")} · status ${esc(row.status || "—")}</div>
              <div class="artifact-meta">Value: ${esc(row.valueCheck ? JSON.stringify(row.valueCheck) : "—")}</div>
              <div class="artifact-meta">Format: ${esc(row.formatCheck ? (row.formatCheck.passed === false ? "failed" : "passed") : "—")}</div>`;
          } else if (type === "chunks") {
            title = row.title || row.chunkId || title;
            body = `<div class="artifact-body">${esc(row.content || row.text || "")}</div>
              <div class="artifact-meta">Chapter: ${esc((row.chapterPath || []).join(" → ") || "—")} · offset ${esc(row.sourceStartOffset)}–${esc(row.sourceEndOffset)} · ${esc(row.charLen || "")} chars</div>`;
          } else {
            body = `<div class="artifact-body">${esc(row.question || row.proposition || row.answer || row.thinking || row.content || JSON.stringify(row, null, 2))}</div>`;
          }
          return `<div class="artifact-card">
            <div class="row" style="justify-content:space-between"><div class="artifact-title mono small">${esc(title)}</div><div>${badge(row.status || row.questionType || row.type || "record")}</div></div>
            ${row.chunkTitle || row.title ? `<div class="artifact-meta">${esc(row.chunkTitle || row.title)}</div>` : ""}
            ${body}
            <div class="artifact-meta">${esc(
              [
                row.chunkId && `chunk ${row.chunkId}`,
                row.knowledgeId && `knowledge ${row.knowledgeId}`,
                row.questionType && `type ${row.questionType}`,
                row.pairId && `pair ${row.pairId}`,
                row.canonicalSpaceId && `space ${row.canonicalSpaceId}`,
              ].filter(Boolean).join(" · ")
            )}</div>
            ${sourceBlock(row)}
            <details><summary>Structured record</summary><div class="json-box">${esc(JSON.stringify(row, null, 2))}</div></details>
          </div>`;
        })
        .join("");
    }
    function applyArtifactFilter() {
      const n = artifactSearch.toLowerCase();
      renderRows(
        rows.filter(
          (r) =>
            (!artifactQuestionType || r.questionType === artifactQuestionType) &&
            (!n || JSON.stringify(r).toLowerCase().includes(n))
        )
      );
    }
    renderRows(rows);
    $("#artifactSearch")?.addEventListener("input", (e) => {
      artifactSearch = e.target.value;
      applyArtifactFilter();
    });
    $("#artifactQuestionType")?.addEventListener("change", (e) => {
      artifactQuestionType = e.target.value;
      applyArtifactFilter();
    });
  }

  async function renderOverviewPage(content, runs, runId, actions) {
    let run = await api(`/api/runs/${encodeURIComponent(runId)}?${qs({ outputRoot: getOutputRoot() })}`);
    if (!isActiveView(content)) return;
    const books = (run.manifest && run.manifest.books || []).map((b) => b.bookId);
    const spaces = [...books, "cross-book"];
    if (!state.statsBookId || !spaces.includes(state.statsBookId)) state.statsBookId = spaces[0];
    let kind = state.statsBookId === "cross-book" ? "cross" : "normal";
    content.innerHTML = `${pageHead("Overview", "Reads the workflow-generated overview Markdown, with raw HTML and MathML rendered inside a sandboxed iframe.", actions)}<div class="row" style="margin-bottom:10px"><select id="overviewBook" style="min-width:240px">${spaces.map((b) => `<option value="${esc(b)}" ${b === state.statsBookId ? "selected" : ""}>${esc(b)}</option>`).join("")}</select><div class="tabs" style="margin:0"><button class="tab ${kind === "normal" ? "active" : ""}" data-overview-kind="normal">Book view (2 columns)</button><button class="tab ${kind === "cross" ? "active" : ""}" data-overview-kind="cross">Cross view (3 columns)</button></div></div><div id="overviewBody"><div class="empty">Loading overview…</div></div>`;
    $("#artifactRun")?.addEventListener("change", (e) => {
      state.artifactRunId = e.target.value;
      renderRoute();
    });
    async function load() {
      try {
        const endpoint = kind === "cross" ? "overview-cross" : "overview";
        const data = await api(`/api/runs/${encodeURIComponent(runId)}/books/${encodeURIComponent(state.statsBookId)}/${endpoint}?${qs({ outputRoot: getOutputRoot() })}`);
        if (!isActiveView(content)) return;
        const body = $("#overviewBody");
        if (!body) return;
        body.innerHTML = "";
        const frame = document.createElement("iframe");
        frame.className = "overview-frame";
        frame.setAttribute("sandbox", "");
        frame.title = "Overview";
        frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Inter,"PingFang SC",Arial,sans-serif;color:#101828;padding:16px;line-height:1.55}table{border-collapse:collapse}th,td{vertical-align:top}code{background:#f2f4f7;padding:1px 4px;border-radius:4px}a{color:#2563eb}</style></head><body>${data.html}</body></html>`;
        body.appendChild(frame);
      } catch (err) {
        if (!isActiveView(content)) return;
        const body = $("#overviewBody");
        if (body) body.innerHTML = `<div class="notice error">${esc(err.message)}</div>`;
      }
    }
    $("#overviewBook").addEventListener("change", (e) => {
      state.statsBookId = e.target.value;
      if (state.statsBookId === "cross-book") {
        kind = "cross";
        $$("[data-overview-kind]").forEach((b) => b.classList.toggle("active", b.dataset.overviewKind === "cross"));
      }
      load();
    });
    $$("[data-overview-kind]").forEach((btn) =>
      btn.addEventListener("click", () => {
        kind = btn.dataset.overviewKind;
        $$("[data-overview-kind]").forEach((b) => b.classList.toggle("active", b === btn));
        load();
      })
    );
    $("#artifactRefresh")?.addEventListener("click", () => renderRoute());
    await load();
  }

  // ---------------------------------------------------------------------------
  // Model evaluation: latest-result console, charts and per-cell inspector
  // ---------------------------------------------------------------------------
  const EVAL_KIND_LABELS = {
    qa: "QA",
    counterexample: "Counterexample",
    trueFalse: "True / False",
    singleChoice: "Single choice",
    multiChoice: "Multi choice",
  };
  const EVAL_KIND_ORDER = ["qa", "counterexample", "trueFalse", "singleChoice", "multiChoice"];
  // Model Eval defaults to objective questions (judgement + choice). QA and
  // counterexample question types remain available as opt-in console filters.
  const EVAL_DEFAULT_KINDS = ["trueFalse", "singleChoice", "multiChoice"];
  const EVAL_KIND_COLORS = { qa: "#2563eb", counterexample: "#f97316", trueFalse: "#12b76a", singleChoice: "#8b5cf6", multiChoice: "#0ea5e9" };
  const EVAL_FOCUS_LABELS = { all: "All", missed: "Missed" };
  const EVAL_MODEL_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#6366f1", "#ef4444"];
  const EVAL_VIEW_STORAGE = "eclModelEvalConsoleV2";
  const EVAL_VIEW_VERSION = 6;

  function evalSavedView() {
    try {
      const saved = JSON.parse(localStorage.getItem(EVAL_VIEW_STORAGE) || "null");
      if (!saved || typeof saved !== "object") return null;
      // Views saved before the objective-only default carry no version. Keep
      // their books, models, display and cell preferences, but reset the
      // question types so an old "all kinds" snapshot cannot override the
      // new judgement/choice default.
      if (saved.version !== EVAL_VIEW_VERSION && saved.view && typeof saved.view === "object") {
        const view = { ...saved.view, kinds: [...EVAL_DEFAULT_KINDS] };
        // v5: an evaluated question set may be replaced by a new iteration with
        // a different model roster (e.g. the old 4-model Ch14–15 run → the
        // 2-model Ch15–16 final run). Drop saved column selections from older
        // versions so 0-result columns cannot silently empty the common set.
        if (Number(saved.version || 0) < 5) view.models = null;
        return { ...saved, view };
      }
      return saved;
    } catch { return null; }
  }
  function evalStoreView(root, view) {
    try {
      localStorage.setItem(EVAL_VIEW_STORAGE, JSON.stringify({
        version: EVAL_VIEW_VERSION, root, view,
        scopeKey: evalScopeKey(state.evalDashboard || null),
        modelsWithData: (state.evalDashboard && state.evalDashboard.modelsWithResults) || [],
        savedAt: new Date().toISOString(),
      }));
    } catch { /* storage unavailable */ }
  }
  function evalDefaultView(root) {
    return { root, books: null, kinds: [...EVAL_DEFAULT_KINDS], models: null, display: "combined", groupBy: "book", focus: "all", search: "", cell: null, mode: "wrong", verdicts: ["correct", "wrong"], chapters: null, page: 1 };
  }
  function evalNormalizeView(raw, root) {
    const base = evalDefaultView(root);
    if (!raw || typeof raw !== "object") return base;
    const kinds = Array.isArray(raw.kinds) ? raw.kinds.filter((k) => EVAL_KIND_ORDER.includes(k)) : [];
    return {
      root,
      books: Array.isArray(raw.books) ? raw.books.filter(Boolean) : null,
      kinds: kinds.length ? [...new Set(kinds)] : [...EVAL_DEFAULT_KINDS],
      models: Array.isArray(raw.models) ? [...new Set(raw.models.filter(Boolean))] : null,
      display: raw.display === "separated" ? "separated" : "combined",
      groupBy: raw.groupBy === "kind" ? "kind" : "book",
      focus: Object.prototype.hasOwnProperty.call(EVAL_FOCUS_LABELS, raw.focus) ? raw.focus : "all",
      search: typeof raw.search === "string" ? raw.search : "",
      cell: raw.cell && raw.cell.questionId && raw.cell.modelKey ? { questionId: raw.cell.questionId, modelKey: raw.cell.modelKey } : null,
      mode: raw.mode === "benchmark" ? "benchmark" : "wrong",
      verdicts: Array.isArray(raw.verdicts) && raw.verdicts.length ? [...new Set(raw.verdicts.filter((v) => v === "correct" || v === "wrong"))] : ["correct", "wrong"],
      chapters: Array.isArray(raw.chapters) && raw.chapters.length ? [...new Set(raw.chapters.map(String))] : null,
      page: Math.max(1, Number(raw.page) || 1),
    };
  }
  // Model Eval console edits are staged on state.evalView and persisted at
  // once, but analytics, the results board, the benchmark list and the
  // inspector keep rendering the last refreshed snapshot
  // (state.evalRenderedView) until the console Refresh button is clicked.
  const EVAL_STAGED_VIEW_FIELDS = ["books", "kinds", "chapters", "models", "verdicts", "focus", "search", "display", "groupBy"];
  function evalCloneView(view) {
    return view ? JSON.parse(JSON.stringify(view)) : null;
  }
  function evalConsoleHasPending() {
    const view = state.evalView;
    const rendered = state.evalRenderedView;
    if (!view || !rendered) return false;
    return EVAL_STAGED_VIEW_FIELDS.some((key) => JSON.stringify(view[key] ?? null) !== JSON.stringify(rendered[key] ?? null));
  }
  function evalSyncConsolePending() {
    const pending = evalConsoleHasPending();
    const indicator = $("#evalConsolePending");
    if (indicator) indicator.hidden = !pending;
    const refresh = $("#evalConsoleRefresh");
    if (refresh) {
      refresh.classList.toggle("has-pending", pending);
      refresh.setAttribute("aria-label", pending ? "Refresh results and apply the pending console changes" : "Refresh results");
    }
  }
  function evalRenderConsole(content) {
    const host = $("#evalConsole");
    if (!host) return;
    host.innerHTML = evalConsoleHtml(state.evalView, state.evalDashboard, state.evalRenderedView || state.evalView);
    evalBindConsole(content);
  }
  function evalCommitConsoleEdit(content) {
    evalStoreView(state.evalView.root, state.evalView);
    evalRenderConsole(content);
  }
  function evalModelOptions(dash) {
    return [...new Set([...(state.evalRegistry || []).map((m) => m.key), ...((dash && dash.modelsWithResults) || [])])];
  }
  // Identifies the scoped evaluation snapshot. If a new eval replaces the
  // previous one, saved model columns from the old roster must not block it.
  function evalScopeKey(dash) {
    const books = (dash && dash.books) || [];
    return books.map((b) => `${b.bookId}:${(b.scope && b.scope.evalId) || (b.evalRuns && b.evalRuns[0] && b.evalRuns[0].evalId) || ""}`).sort().join("|");
  }
  function evalModelInfo(key) {
    return (state.evalRegistry || []).find((m) => m.key === key) || { key, name: key };
  }
  function evalModelLabel(key) { return evalModelInfo(key).name || key; }
  function evalModelShort(key) { return String(evalModelLabel(key)).replace(/\s*\(.*?\)\s*$/, ""); }
  function evalModelColor(key) {
    const keys = evalModelOptions(state.evalDashboard);
    let index = keys.indexOf(key);
    if (index < 0) {
      index = 0;
      for (const ch of String(key)) index = (index * 31 + ch.charCodeAt(0)) % 997;
    }
    return EVAL_MODEL_COLORS[index % EVAL_MODEL_COLORS.length];
  }
  function evalScoreText(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return "—";
    return Number.isInteger(n) ? `${n}.0` : String(n);
  }
  function evalVerdictLabel(row) {
    if (!row) return "Not evaluated";
    return row.verdict === "correct" ? "Correct" : row.verdict === "partial" ? "Partial" : "Wrong";
  }
  // Older evaluation artifacts can contain system-generated Chinese judge
  // rationales and error prefixes (deterministic objective-key checks, judge
  // failures, LLM client failures). Translate those known templates at display
  // time so Model Eval is English without rewriting stored artifacts or the
  // backend. Free-form model/judge prose is passed through untouched.
  function evalLocalizeReason(value) {
    const raw = String(value ?? "");
    if (!raw || !/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/.test(raw)) return raw;
    let text = raw;
    const templates = [
      [/^客观键精确比对：模型 ([\s\S]*?)；参考 ([\s\S]*?)。$/, "Objective key comparison: model $1; reference $2."],
      [/^无法从模型回答解析客观键（要求以 True\/False 或 Answer: X 开头）。$/, "Could not parse an objective key from the model answer (it must start with True/False or Answer: X)."],
      [/^评判调用失败，无法判定题目还是模型问题。$/, "The judge call failed, so it is unclear whether the question or the model is at fault."],
      [/^模型\/接口作答调用失败（连接或生成失败），不是题目缺陷。$/, "The model/API answer call failed (connection or generation failure); this is not a question defect."],
      [/^评判失败：/, "Judging failed: "],
      [/^评判生成失败：/, "Judge generation failed: "],
      [/^作答连接／生成失败：/, "Answer connection/generation failed: "],
      [/^作答失败：/, "Answer failed: "],
      [/^归因生成失败：/, "Error attribution failed: "],
      [/^生成失败：/, "Generation failed: "],
      [/^请求失败：/, "Request failed: "],
      [/^连接失败：/, "Connection failed: "],
      [/^解析失败：/, "Parsing failed: "],
      [/^校验失败：/, "Validation failed: "],
      [/^失败：/, "Failed: "],
      [/^错误：/, "Error: "],
      [/^异常：/, "Error: "],
      [/^原因：/, "Reason: "],
    ];
    for (const [pattern, replacement] of templates) text = text.replace(pattern, replacement);
    // Known Chinese detail phrases produced by the LLM client / evaluation
    // service inside otherwise system-generated error messages. Longest forms first.
    const phrases = [
      ["OpenCode CLI 模型未配置", "OpenCode CLI model is not configured"],
      ["OpenCode CLI 调用超时", "OpenCode CLI call timed out"],
      ["OpenCode CLI 空响应", "OpenCode CLI empty response"],
      ["OpenCode CLI 错误", "OpenCode CLI error"],
      ["OpenCode CLI 失败", "OpenCode CLI failed"],
      ["未找到 OpenCode CLI", "OpenCode CLI not found"],
      ["LLM 调用超时", "LLM call timed out"],
      ["LLM 调用失败", "LLM call failed"],
      ["模型未配置接口地址", "Model endpoint is not configured"],
      ["未填写接口地址", "Endpoint is not configured"],
      ["无法识别的响应", "Unrecognized response"],
      ["无可用接口地址形态", "No usable endpoint URL form found"],
      ["全部候选均无 HTTP 响应", "No HTTP response from any candidate URL"],
      ["连接接口失败", "Could not connect to the endpoint"],
      ["连接失败", "Connection failed"],
      ["空响应", "Empty response"],
      ["未知错误", "Unknown error"],
      ["（例如 ", " (e.g. "],
    ];
    for (const [from, to] of phrases) text = text.split(from).join(to);
    if (text === raw) return raw;
    // Clean up full-width punctuation left in translated system error details.
    return text
      .replace(/：/g, ": ")
      .replace(/；/g, "; ")
      .replace(/，/g, ", ")
      .replace(/。/g, ". ")
      .replace(/、/g, ", ")
      .replace(/（/g, " (")
      .replace(/）/g, ") ")
      .replace(/／/g, "/")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  function evalDashboardParams(view) {
    const params = { outputRoot: view.root };
    if (Array.isArray(view.books) && view.books.length) params.bookIds = view.books.join(",");
    params.kinds = view.kinds.join(",");
    return params;
  }
  async function evalFetchDashboard(view) {
    return api(`/api/eval/dashboard?${qs(evalDashboardParams(view))}`);
  }
  function evalAdoptDashboard(view, dash) {
    const catalog = (dash.books || []).map((b) => b.bookId);
    if (!Array.isArray(view.books) || !view.books.some((id) => catalog.includes(id))) {
      view.books = catalog.length ? [...catalog] : [];
    } else {
      view.books = view.books.filter((id) => catalog.includes(id));
      if (!view.books.length) view.books = [...catalog];
    }
    const allowedKinds = (Array.isArray(dash.kinds) && dash.kinds.length ? dash.kinds : EVAL_KIND_ORDER).filter((k) => EVAL_KIND_ORDER.includes(k));
    const validKinds = allowedKinds.filter((k) => view.kinds.includes(k));
    if (validKinds.length) {
      view.kinds = validKinds;
    } else {
      const defaultKinds = EVAL_DEFAULT_KINDS.filter((k) => allowedKinds.includes(k));
      view.kinds = defaultKinds.length ? defaultKinds : [...allowedKinds];
    }
    const options = evalModelOptions(dash);
    // Every configured model is a possible column from the start. Cells for
    // pairs that have not been evaluated stay blank until a run fills them.
    const withData = options.filter((key) => ((dash && dash.modelsWithResults) || []).includes(key));
    // If the scoped eval changed since this view was stored, old saved
    // subscriptions (e.g. Qwen3.5/Hy4 from the Ch14–15 run) have zero cells in
    // the new set and would make the common intersection empty. Reset once to
    // the models that actually have results in the new scope.
    const currentScopeKey = evalScopeKey(dash);
    const scopeChanged = Boolean(state.evalSavedScopeKey && currentScopeKey && state.evalSavedScopeKey !== currentScopeKey);
    if (scopeChanged) {
      state.evalSavedScopeKey = currentScopeKey;
      // A new scoped eval can drop a chapter (e.g. Introduction) or a question
      // excluded by the standalone contract; never carry old chapter filters into it.
      view.chapters = null;
      view.page = 1;
      view.verdicts = ["correct", "wrong"];
      view.focus = "all";
      view.cell = null;
    }
    const availableChapters = [...new Set((dash.questions || []).map((q) => evalQuestionChapter(q)).filter(Boolean))];
    if (Array.isArray(view.chapters) && view.chapters.length && view.chapters.some((ch) => !availableChapters.includes(ch))) {
      const kept = view.chapters.filter((ch) => availableChapters.includes(ch));
      view.chapters = kept.length && kept.length < availableChapters.length ? kept : null;
      view.page = 1;
    }
    if (view.models === null || scopeChanged) {
      view.models = withData.length ? [...withData] : [...options];
    } else {
      const kept = view.models.filter((k) => options.includes(k));
      view.models = kept.length ? kept : (withData.length ? [...withData] : [...options]);
    }
    return view;
  }
  async function evalFetchAdopted(view) {
    let dash = await evalFetchDashboard(view);
    evalAdoptDashboard(view, dash);
    const selected = (dash.selectedBooks || []).join("|");
    if (Array.isArray(view.books) && view.books.length && view.books.join("|") !== selected) {
      dash = await evalFetchDashboard(view);
      evalAdoptDashboard(view, dash);
    }
    return dash;
  }

  // Requirement: when several models are checked, results only count/show
  // questions that were tested by EVERY selected model (intersection, not union).
  function evalCommonQuestions(view, dash) {
    const latest = dash.latest || {};
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    if (!models.length) return [];
    return (dash.questions || []).filter((question) => {
      const cells = latest[question.questionId] || {};
      return models.every((m) => Boolean(cells[m]));
    });
  }
  function evalQuestionChapter(question) {
    return String((question && (question.sectionKey || question.chapter)) || "").split(".")[0];
  }
  function evalMatchesVerdicts(question, view, models, latest) {
    const wanted = Array.isArray(view.verdicts) && view.verdicts.length ? view.verdicts : ["correct", "wrong"];
    if (wanted.includes("correct") && wanted.includes("wrong")) return true;
    const cells = latest[question.questionId] || {};
    return models.some((m) => {
      const v = cells[m] && cells[m].verdict;
      if (wanted.includes("correct") && v === "correct") return true;
      if (wanted.includes("wrong") && (v === "wrong" || v === "partial")) return true;
      return false;
    });
  }
  function evalVisibleQuestions(view, dash, { ignoreFocus = false } = {}) {
    const latest = dash.latest || {};
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const query = String(view.search || "").trim().toLowerCase();
    return evalCommonQuestions(view, dash).filter((question) => {
      if (!view.books.includes(question.bookId) || !view.kinds.includes(question.kind)) return false;
      const chapter = evalQuestionChapter(question);
      if (Array.isArray(view.chapters) && view.chapters.length && !view.chapters.includes(chapter)) return false;
      const cells = latest[question.questionId] || {};
      if (!ignoreFocus && view.focus === "missed" && !models.some((m) => cells[m] && cells[m].verdict !== "correct")) return false;
      if (view.mode === "benchmark" && !evalMatchesVerdicts(question, view, models, latest)) return false;
      if (query) {
        const hay = [question.question, question.notation || "", question.questionId, question.bookId, question.chunkTitle, question.segmentId, EVAL_KIND_LABELS[question.kind] || question.kind].join(" ").toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  // Wrong-answer review board: start from the console-filtered questions and
  // keep only questions for which at least one selected model has a
  // non-correct (wrong or partial) latest result.
  function evalWrongCells(question, models, latest) {
    const cells = (latest || {})[question.questionId] || {};
    return models.map((modelKey) => ({ modelKey, row: cells[modelKey] })).filter((x) => x.row && x.row.verdict !== "correct");
  }
  function evalWrongQuestions(view, dash) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const latest = dash.latest || {};
    const filtered = evalVisibleQuestions(view, dash);
    const rank = (question) => evalWrongCells(question, models, latest).length;
    return filtered
      .map((question, index) => ({ question, index, wrongCount: rank(question) }))
      .filter((entry) => entry.wrongCount > 0)
      // Priority: more wrong models first (all models wrong at the top).
      // Explicit index tie-break keeps the default display order for equal counts.
      .sort((a, b) => b.wrongCount - a.wrongCount || a.index - b.index)
      .map((entry) => entry.question);
  }
  function evalWrongCardHtml(question, models, dash) {
    const wrong = evalWrongCells(question, models, dash.latest || {});
    if (!wrong.length) return "";
    const first = wrong[0].row;
    const selected = state.evalSelection.has(question.questionId);
    const questionHtml = first.stemHtml || first.questionHtml || `<p>${esc(question.question || "")}</p>`;
    const notationHtml = first.notationHtml || question.notationHtml || "";
    const referenceHtml = first.referenceAnswerHtml || `<p>${esc(first.referenceAnswer || question.referenceAnswer || "")}</p>`;
    const optionHtml = Array.isArray(first.optionHtml) ? first.optionHtml : [];
    const optionsBlock = optionHtml.length
      ? `<div class="eval-wrong-field"><div class="eval-wrong-label good">Options <span class="eval-wrong-legend-inline"><i class="eval-mini-dot correct"></i>Correct <i class="eval-mini-dot wrong"></i>Incorrect</span></div><div class="eval-wrong-options">${optionHtml.map((o) => `<div class="eval-wrong-option ${o.correct ? "correct" : "incorrect"}"><span class="eval-wrong-option-mark" aria-hidden="true">${o.correct ? "✓" : "✗"}</span><span class="eval-wrong-option-label">${esc(o.label)}.</span><div class="eval-wrong-option-text eval-math-text">${o.html || ""}</div></div>`).join("")}</div></div>`
      : "";
    const location = `#${question.chunkOrder ?? "—"} · ${question.chunkTitle || question.segmentId || question.bookId || ""}`;
    const modelCount = models.length;
    const evaluatedCount = models.filter((m) => (dash.latest?.[question.questionId] || {})[m]).length;
    const allWrong = modelCount > 0 && wrong.length === modelCount;
    const wrongBadge = allWrong
      ? `All evaluated models wrong · ${wrong.length} wrong answers`
      : `${wrong.length}/${modelCount} models wrong · ${wrong.length} wrong answers${evaluatedCount < modelCount ? ` · ${evaluatedCount} evaluated` : ""}`;
    const answers = wrong.map(({ modelKey, row }) => {
      const verdictClass = row.verdict === "partial" ? "partial" : "wrong";
      const verdictText = row.verdict === "partial" ? "Partial" : "Wrong";
      const choiceLabel = evalParsedAnswerLabel(row);
      const optionTruthHtml = Array.isArray(row.optionTruthHtml) ? row.optionTruthHtml : [];
      const modelReasoningHtml = row.modelReasoningHtml || "";
      const wrongReason = row.wrongReason || row.modelReason || "";
      const wrongReasonHtml = row.wrongReasonHtml || (wrongReason ? `<p>${esc(evalLocalizeReason(wrongReason))}</p>` : "");
      let detailHtml = "";
      if (row.kind === "trueFalse") {
        if (modelReasoningHtml) {
          detailHtml = `<div class="eval-wrong-judgment"><div class="eval-wrong-label">Model reasoning</div><div class="eval-wrong-reason eval-math-text">${modelReasoningHtml}</div></div>`;
        } else if (wrongReasonHtml) {
          detailHtml = `<div class="eval-wrong-judgment"><div class="eval-wrong-label">Reason</div><div class="eval-wrong-reason eval-math-text">${wrongReasonHtml}</div></div>`;
        }
      } else if (optionTruthHtml.length) {
        detailHtml = `<div class="eval-wrong-judgment"><div class="eval-wrong-label">Option judgments <span class="eval-wrong-legend-inline">model's own truth call · reason</span></div><div class="eval-optjudge-list">${optionTruthHtml.map((o) => `<div class="eval-optjudge ${o.truth ? "truth-true" : "truth-false"}"><span class="eval-optjudge-label">${esc(o.label)}</span><span class="eval-optjudge-verdict">${o.truth ? "True" : "False"}</span><div class="eval-optjudge-reason eval-math-text">${o.reasonHtml || ""}</div></div>`).join("")}</div></div>`;
      } else if (wrongReasonHtml) {
        detailHtml = `<div class="eval-wrong-judgment"><div class="eval-wrong-label">Reason</div><div class="eval-wrong-reason eval-math-text">${wrongReasonHtml}</div></div>`;
      }
      return `<div class="eval-wrong-modelanswer">
        <div class="eval-wrong-modelhead"><span class="eval-model-dot" style="background:${evalModelColor(modelKey)}"></span><strong>${esc(evalModelLabel(modelKey))}</strong><span class="eval-wrong-verdict ${verdictClass}">${verdictText}</span><span class="eval-wrong-score">score ${esc(evalScoreText(row.score))} / 1</span></div>
        <div class="eval-wrong-answerhead"><span class="eval-wrong-label bad">Model answer (wrong)</span><span class="eval-wrong-choice">${esc(choiceLabel)}</span></div>
        ${detailHtml}
      </div>`;
    }).join("");
    return `<article class="eval-wrong-card" data-eval-wrong-question="${esc(question.questionId)}">
      <div class="eval-wrong-head">
        <label class="eval-wrong-pick"><input type="checkbox" data-eval-pick="${esc(question.questionId)}" ${selected ? "checked" : ""} aria-label="Select question ${esc(question.questionId)}" /><span class="eval-kind-pill kind-${esc(question.kind)}">${esc(EVAL_KIND_LABELS[question.kind] || question.kind)}</span></label>
        <span class="eval-wrong-loc">${esc(location)}</span>
        <span class="eval-wrong-count${allWrong ? " all" : ""}">${esc(wrongBadge)}</span>
      </div>
      <div class="eval-wrong-field eval-wrong-question-field"><div class="eval-wrong-label">Question</div><div class="eval-math-text eval-wrong-question">${questionHtml}</div></div>
      ${notationHtml ? `<div class="eval-wrong-field"><div class="eval-wrong-label">Notation / 符号说明</div><div class="eval-math-text eval-wrong-notation">${notationHtml}</div></div>` : ""}
      ${optionsBlock}
      <div class="eval-wrong-field eval-wrong-correct-field"><div class="eval-wrong-label good">Correct answer</div><div class="eval-math-text eval-wrong-correct">${referenceHtml}</div></div>
      <div class="eval-wrong-answers">${answers}</div>
    </article>`;
  }

  const EVAL_BENCHMARK_PAGE_SIZE = 20;
  function evalParsedAnswerLabel(row) {
    if (!row) return "—";
    const kind = row.kind;
    const v = row.answerParsed !== undefined && row.answerParsed !== null ? row.answerParsed : row.modelAnswer;
    if (kind === "trueFalse") return v === true || String(v).toLowerCase() === "true" ? "True" : v === false || String(v).toLowerCase() === "false" ? "False" : String(v || "—");
    if (Array.isArray(v)) return v.join(", ") || "—";
    return String(v == null ? "—" : v);
  }
  function evalBenchmarkCardHtml(question, models, dash) {
    const cells = (dash.latest || {})[question.questionId] || {};
    const first = cells[models[0]] || {};
    const questionHtml = first.stemHtml || first.questionHtml || `<p>${esc(question.question || "")}</p>`;
    const notationHtml = first.notationHtml || question.notationHtml || "";
    const optionHtml = Array.isArray(first.optionHtml) ? first.optionHtml : [];
    const expected = first.expectedKey !== undefined ? first.expectedKey : question.expectedKey;
    const expectedLabel = typeof expected === "boolean" ? (expected ? "True" : "False") : Array.isArray(expected) ? expected.join(", ") : String(expected == null ? "—" : expected);
    const modelRows = models.map((modelKey) => {
      const row = cells[modelKey];
      if (!row) return `<div class="eval-bench-model blank"><span class="eval-model-dot" style="background:${evalModelColor(modelKey)}"></span><strong>${esc(evalModelShort(modelKey))}</strong><span class="eval-bench-verdict">Not evaluated</span></div>`;
      const verdict = row.verdict === "correct" ? "correct" : row.verdict === "partial" ? "partial" : "wrong";
      const verdictText = verdict === "correct" ? "Right" : verdict === "partial" ? "Partial" : "Wrong";
      return `<div class="eval-bench-model"><span class="eval-model-dot" style="background:${evalModelColor(modelKey)}"></span><strong>${esc(evalModelShort(modelKey))}</strong><span class="eval-bench-verdict ${verdict}">${verdictText}</span><span class="eval-bench-answer">${esc(evalParsedAnswerLabel(row))}</span>${row.wrongReason ? `<span class="eval-bench-reason" title="${esc(row.wrongReason)}">reason ▾</span>` : ""}</div>`;
    }).join("");
    const optionsBlock = optionHtml.length
      ? `<div class="eval-bench-options">${optionHtml.map((o) => `<div class="eval-bench-opt ${o.correct ? "correct" : ""}"><span class="eval-opt-label">${esc(o.label)}.</span><div class="eval-bench-opt-text">${o.html}</div>${o.correct ? `<span class="eval-opt-correct">correct</span>` : ""}</div>`).join("")}</div>`
      : "";
    const chapter = evalQuestionChapter(question);
    const loc = `Ch ${esc(chapter || "—")} · ${esc(question.sectionKey || "")} · ${esc(question.chunkTitle || question.segmentId || "")}`;
    return `<article class="eval-bench-card" data-eval-bench-question="${esc(question.questionId)}">
      <div class="eval-bench-head">
        <div class="eval-bench-head-left"><span class="eval-kind-pill kind-${esc(question.kind)}">${esc(EVAL_KIND_LABELS[question.kind] || question.kind)}</span><span class="eval-bench-loc">${loc}</span></div>
        <span class="eval-bench-correct">Correct: <strong>${esc(expectedLabel)}</strong></span>
      </div>
      <div class="eval-bench-question eval-math-text">${questionHtml}</div>
      ${notationHtml ? `<details class="eval-bench-notation"><summary>Variables &amp; assumptions / 变量与假设说明</summary><div class="eval-rich-text">${notationHtml}</div></details>` : ""}
      ${optionsBlock}
      <div class="eval-bench-models"><div class="eval-bench-models-title">Model answers</div>${modelRows}</div>
      ${first.referenceAnswerHtml ? `<details class="eval-bench-ref"><summary>Reference answer &amp; rationale</summary><div class="eval-rich-text">${first.referenceAnswerHtml}</div></details>` : ""}
    </article>`;
  }
  function evalBenchmarkBoardHtml(view, dash) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const all = evalVisibleQuestions(view, dash, { ignoreFocus: true });
    const total = all.length;
    const pages = Math.max(1, Math.ceil(total / EVAL_BENCHMARK_PAGE_SIZE));
    const page = Math.min(pages, Math.max(1, Number(view.page) || 1));
    view.page = page;
    const slice = all.slice((page - 1) * EVAL_BENCHMARK_PAGE_SIZE, page * EVAL_BENCHMARK_PAGE_SIZE);
    const cards = slice.map((q) => evalBenchmarkCardHtml(q, models, dash)).join("");
    const pager = total > EVAL_BENCHMARK_PAGE_SIZE
      ? `<div class="eval-pager"><button type="button" class="btn sm" data-eval-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>← Prev</button><span>Page ${page} / ${pages} · ${fmtNum(total)} questions</span><button type="button" class="btn sm" data-eval-page="${page + 1}" ${page >= pages ? "disabled" : ""}>Next →</button></div>`
      : "";
    return `<section class="eval-benchmark" aria-label="Question benchmark">
      <div class="eval-bench-head-row"><div><div class="eval-section-kicker">Benchmark · all judgement &amp; choice questions</div><h2 class="eval-section-h">Question benchmark</h2><p class="eval-section-p">${fmtNum(total)} questions tested by every selected model under the current filters. Right + Wrong = all tested questions.</p></div>${pager}</div>
      ${cards ? `<div class="eval-bench-list">${cards}</div>` : `<div class="empty eval-board-empty">No questions match this view. Adjust the console filters.</div>`}
      ${total > EVAL_BENCHMARK_PAGE_SIZE ? pager : ""}
    </section>`;
  }

  function evalStats(questions, models, latest) {
    const dist = { correct: 0, partial: 0, wrong: 0, blank: 0 };
    const byModel = models.map((modelKey) => ({ modelKey, total: 0, correct: 0, partial: 0, wrong: 0, score: 0, averageScore: null, coverage: 0 }));
    const byKindMap = new Map();
    const modelMap = new Map(byModel.map((row) => [row.modelKey, row]));
    let evaluated = 0;
    let evaluatedQuestions = 0;
    for (const question of questions) {
      const cells = latest[question.questionId] || {};
      if (!byKindMap.has(question.kind)) byKindMap.set(question.kind, { kind: question.kind, total: 0, correct: 0, partial: 0, wrong: 0, score: 0, evaluated: 0, averageScore: null });
      const byKind = byKindMap.get(question.kind);
      let questionCells = 0;
      for (const modelKey of models) {
        const row = cells[modelKey];
        if (!row) { dist.blank++; continue; }
        evaluated++; questionCells++;
        const bucket = row.verdict === "correct" ? "correct" : row.verdict === "partial" ? "partial" : "wrong";
        dist[bucket]++;
        byKind.total++;
        byKind[bucket]++;
        byKind.evaluated++;
        byKind.score += Number(row.score) || 0;
        const bucketModel = modelMap.get(modelKey);
        if (bucketModel) {
          bucketModel.total++;
          bucketModel[bucket]++;
          bucketModel.score += Number(row.score) || 0;
        }
      }
    }
    for (const row of byModel) {
      row.averageScore = row.total ? Math.round(row.score / row.total * 1000) / 10 : null;
      row.coverage = questions.length ? row.total / questions.length : 0;
    }
    // A question is "evaluated" when every selected model has a result for it
    // (the common-tested intersection already guarantees this for listed questions).
    for (const question of questions) {
      const cells = latest[question.questionId] || {};
      if (models.every((m) => cells[m])) evaluatedQuestions++;
    }
    const byKind = EVAL_KIND_ORDER.map((kind) => byKindMap.get(kind)).filter(Boolean);
    for (const row of byKind) row.averageScore = row.evaluated ? Math.round(row.score / row.evaluated * 1000) / 10 : null;
    const total = questions.length * models.length;
    const scoreSum = byModel.reduce((sum, row) => sum + row.score, 0);
    return {
      questions: questions.length,
      evaluatedQuestions,
      total,
      evaluated,
      coverage: total ? evaluated / total : 0,
      mean: evaluated ? Math.round(scoreSum / evaluated * 1000) / 10 : null,
      dist,
      byModel,
      byKind,
    };
  }

  function evalDonutSvg(stats) {
    const r = 58;
    const c = 2 * Math.PI * r;
    const items = [
      { key: "correct", color: "#12b76a" },
      { key: "partial", color: "#f79009" },
      { key: "wrong", color: "#f04438" },
      { key: "blank", color: "#dbe3ef" },
    ];
    let offset = 0;
    const rings = stats.total ? items.map((item) => {
      const value = stats.dist[item.key] || 0;
      if (!value) return "";
      const length = c * value / stats.total;
      const ring = `<circle cx="86" cy="86" r="${r}" fill="none" stroke="${item.color}" stroke-width="18" stroke-dasharray="${length} ${c - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 86 86)"></circle>`;
      offset += length;
      return ring;
    }).join("") : "";
    return `<svg class="eval-donut-svg" viewBox="0 0 172 172" role="img" aria-label="Score distribution">
      <circle cx="86" cy="86" r="${r}" fill="none" stroke="#edf1f7" stroke-width="18"></circle>${rings}
      <text x="86" y="81" text-anchor="middle" class="eval-donut-main">${stats.total ? `${Math.round(stats.coverage * 100)}%` : "—"}</text>
      <text x="86" y="99" text-anchor="middle" class="eval-donut-sub">${stats.total ? "evaluated" : "no questions"}</text>
    </svg>`;
  }

  function evalBarRow(label, value, meta, color) {
    const pct = value == null ? 0 : Math.max(0, Math.min(100, Number(value)));
    return `<div class="eval-bar-row">
      <div class="eval-bar-head"><span class="eval-bar-label">${esc(label)}</span><span class="eval-bar-value">${value == null ? "—" : `${esc(value)}%`}</span></div>
      <div class="eval-bar-track"><div class="eval-bar-fill" style="width:${pct}%;background:${color}"></div></div>
      ${meta ? `<div class="eval-bar-meta">${esc(meta)}</div>` : ""}
    </div>`;
  }

  function evalChapterChartData(questions, models, latest) {
    const map = new Map();
    for (const q of questions) {
      const chapter = evalQuestionChapter(q) || "Other";
      if (!map.has(chapter)) map.set(chapter, { chapter, total: 0, byModel: new Map() });
      const entry = map.get(chapter);
      entry.total++;
      for (const m of models) if (!entry.byModel.has(m)) entry.byModel.set(m, { correct: 0, answered: 0 });
      const cells = latest[q.questionId] || {};
      for (const m of models) {
        const row = cells[m];
        if (!row) continue;
        const bucket = entry.byModel.get(m);
        bucket.answered++;
        if (row.verdict === "correct") bucket.correct++;
      }
    }
    return [...map.values()]
      .sort((a, b) => (Number(a.chapter) || 999) - (Number(b.chapter) || 999) || String(a.chapter).localeCompare(String(b.chapter)))
      .map((entry) => ({
        chapter: entry.chapter,
        total: entry.total,
        byModel: Object.fromEntries(models.map((m) => {
          const b = entry.byModel.get(m) || { correct: 0, answered: 0 };
          return [m, { correct: b.correct, answered: b.answered, accuracy: b.answered ? Math.round(b.correct / b.answered * 1000) / 10 : null }];
        })),
      }));
  }

  function evalChapterChartSvg(data, models) {
    if (!data.length || !models.length) return `<div class="empty eval-chart-empty-mini">No chapter results in this selection.</div>`;
    const W = 1040, H = 332, left = 54, right = 22, top = 30, bottom = 68;
    const plotW = W - left - right, plotH = H - top - bottom;
    const groupW = plotW / data.length;
    const innerPad = Math.max(12, groupW * 0.12);
    const usable = Math.max(40, groupW - innerPad * 2);
    const gap = Math.min(8, Math.max(3, usable * 0.05));
    const barW = Math.max(10, Math.min(36, (usable - gap * (models.length - 1)) / Math.max(1, models.length)));
    const barsW = barW * models.length + gap * (models.length - 1);
    const showValueLabels = models.length <= 4 && barW >= 14;
    let svg = "";
    for (const tick of [0, 25, 50, 75, 100]) {
      const y = top + plotH * (1 - tick / 100);
      svg += `<line x1="${left}" x2="${W - right}" y1="${y}" y2="${y}" stroke="${tick === 0 ? "#cbd5e1" : "#e8edf5"}" stroke-width="${tick === 0 ? 1.2 : 1}" ${tick === 0 ? "" : 'stroke-dasharray="3 5"'}></line>`;
      svg += `<text x="${left - 10}" y="${y + 3.5}" text-anchor="end" class="eval-chapter-ylabel">${tick}%</text>`;
    }
    data.forEach((entry, ci) => {
      const gx = left + ci * groupW;
      const startX = gx + (groupW - barsW) / 2;
      models.forEach((m, mi) => {
        const val = entry.byModel[m] ? entry.byModel[m].accuracy : null;
        const answered = entry.byModel[m] ? entry.byModel[m].answered : 0;
        const correct = entry.byModel[m] ? entry.byModel[m].correct : 0;
        if (val == null || !answered) return;
        const h = Math.max(2, plotH * Math.max(0, Math.min(100, val)) / 100);
        const x = startX + mi * (barW + gap);
        const y = top + plotH - h;
        const color = evalModelColor(m);
        const tip = `Ch ${entry.chapter} · ${evalModelShort(m)}: ${val.toFixed(1)}% (${correct}/${answered})`;
        svg += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" rx="${Math.min(5, barW / 3).toFixed(2)}" fill="${color}" opacity="0.94"><title>${esc(tip)}</title></rect>`;
        if (showValueLabels) svg += `<text x="${(x + barW / 2).toFixed(2)}" y="${(Math.max(12, y - 6)).toFixed(2)}" text-anchor="middle" class="eval-chapter-val">${val.toFixed(1)}%</text>`;
      });
      svg += `<text x="${(gx + groupW / 2).toFixed(2)}" y="${top + plotH + 24}" text-anchor="middle" class="eval-chapter-xlabel">Ch ${esc(entry.chapter)}</text>`;
      svg += `<text x="${(gx + groupW / 2).toFixed(2)}" y="${top + plotH + 40}" text-anchor="middle" class="eval-chapter-n">n=${entry.total}</text>`;
    });
    return `<svg class="eval-chapter-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Accuracy by chapter for each selected model"><title>Accuracy by major chapter</title><desc>Grouped bars: the percentage of correct answers for each selected model in each major chapter; lower bars mean a higher error rate.</desc>${svg}</svg>`;
  }

  function evalChapterChartCard(group, view, dash) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const data = evalChapterChartData(group.questions || [], models, dash.latest || {});
    const legend = models.map((m) => `<span class="eval-chapter-legend-item"><span class="eval-legend-dot" style="background:${evalModelColor(m)}"></span>${esc(evalModelShort(m))}</span>`).join("");
    return `<div class="eval-chart-card eval-chapter-card">
      <div class="eval-chart-head"><div><div class="eval-chart-title">Accuracy by chapter</div><div class="eval-chart-sub">Correct share per model and major chapter · lower bars = higher error rate · n = questions in chapter</div></div><div class="eval-chapter-legend">${legend}</div></div>
      ${evalChapterChartSvg(data, models)}
    </div>`;
  }

  function evalAnalyticsBlock(group, view, dash, { compact = false } = {}) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const stats = evalStats(group.questions || [], models, dash.latest || {});
    const legendItems = [
      ["correct", "Correct", "#12b76a"],
      ["partial", "Partial", "#f79009"],
      ["wrong", "Wrong", "#f04438"],
      ["blank", "Not evaluated", "#cbd5e1"],
    ];
    const legend = legendItems.map(([key, label, color]) => `<div class="eval-legend-item"><span class="eval-legend-dot" style="background:${color}"></span><span>${label}</span><strong>${fmtNum(stats.dist[key])}</strong><span class="muted">${stats.total ? `${Math.round(stats.dist[key] / stats.total * 100)}%` : "—"}</span></div>`).join("");
    const donutCard = `<div class="eval-chart-card">
      <div class="eval-chart-head"><div><div class="eval-chart-title">Score distribution</div><div class="eval-chart-sub">Verdict mix across evaluated model cells</div></div><span class="eval-chart-tag">Verdict mix</span></div>
      <div class="eval-donut-wrap">${evalDonutSvg(stats)}<div class="eval-legend">${legend}</div></div>
    </div>`;
    const modelBars = stats.byModel.length ? stats.byModel.map((row) => evalBarRow(
      evalModelShort(row.modelKey),
      row.averageScore,
      row.total ? `${fmtNum(row.total)} evaluated · ${fmtNum(row.correct)} correct · ${fmtNum(row.partial)} partial · ${fmtNum(row.wrong)} wrong` : "No results yet",
      evalModelColor(row.modelKey)
    )).join("") : `<div class="eval-empty-mini">Select at least one model to compare results.</div>`;
    const modelCard = `<div class="eval-chart-card">
      <div class="eval-chart-head"><div><div class="eval-chart-title">Average score by model</div><div class="eval-chart-sub">Mean score across evaluated cells</div></div><span class="eval-chart-tag">0–100%</span></div>
      <div class="eval-bars">${modelBars}</div>
    </div>`;
    const kindBars = stats.byKind.length ? stats.byKind.map((row) => evalBarRow(
      EVAL_KIND_LABELS[row.kind] || row.kind,
      row.averageScore,
      row.evaluated ? `${fmtNum(row.evaluated)} of ${fmtNum(row.total)} cells evaluated` : "No results yet",
      EVAL_KIND_COLORS[row.kind] || "#3b82f6"
    )).join("") : `<div class="eval-empty-mini">No question types selected.</div>`;
    const kindCard = `<div class="eval-chart-card">
      <div class="eval-chart-head"><div><div class="eval-chart-title">Average score by question type</div><div class="eval-chart-sub">Which formats are strongest?</div></div><span class="eval-chart-tag">By format</span></div>
      <div class="eval-bars">${kindBars}</div>
    </div>`;
    return `<div class="eval-analytics-block ${compact ? "compact" : ""}">
      ${group.label ? `<div class="eval-group-heading"><div><div class="eval-section-kicker">${esc(group.kicker || "Overview")}</div><div class="eval-group-title">${esc(group.label)}</div></div><div class="eval-group-sub">${esc(group.subtitle || "")}</div></div>` : ""}
      <div class="eval-chart-grid ${compact ? "compact" : ""}">${donutCard}${modelCard}${compact ? "" : kindCard}</div>
      ${compact ? "" : evalChapterChartCard(group, view, dash)}
    </div>`;
  }

  function evalAnalyticsHtml(view, dash) {
    if (!(view.models || []).length) {
      return `<div class="card eval-chart-empty"><div class="eval-empty-title">No models selected</div><div class="eval-empty-copy">Pick at least one model in the console to draw charts and compare results.</div></div>`;
    }
    const all = evalVisibleQuestions(view, dash);
    if (!all.length) {
      return `<div class="card eval-chart-empty"><div class="eval-empty-title">No common tested questions</div><div class="eval-empty-copy">Every selected model must have a result for a question for it to be counted. Select fewer models or wait for missing evaluations to finish.</div></div>`;
    }
    const group = {
      label: "Portfolio overview",
      kicker: "Current selection",
      subtitle: `${view.books.length} book${view.books.length === 1 ? "" : "s"} · ${view.kinds.length} question type${view.kinds.length === 1 ? "" : "s"} · common to every selected model`,
      questions: all,
    };
    return `<div class="eval-analytics-top"><div class="eval-section-title-row"><div><h2 class="eval-section-h">Analytics</h2><div class="eval-section-p">Latest result per question × model.</div></div><div class="eval-top-actions"><button class="btn sm" id="evalReloadButton">Refresh</button></div></div>${evalAnalyticsBlock(group, view, dash, { compact: false })}</div>`;
  }

  function evalConsoleHtml(view, dash, renderedView = state.evalRenderedView || view) {
    const catalog = dash.books || [];
    const modelOptions = evalModelOptions(dash);
    const selectedBooks = view.books || [];
    const kindCount = (kind) => catalog.filter((b) => selectedBooks.includes(b.bookId)).reduce((sum, b) => sum + (b.counts?.[kind] || 0), 0);
    const bookChips = catalog.length ? catalog.map((book) => {
      const active = selectedBooks.includes(book.bookId);
      return `<button type="button" class="eval-chip ${active ? "active" : ""}" data-eval-book="${esc(book.bookId)}" aria-pressed="${active}"><span class="eval-chip-mark">${active ? "✓" : ""}</span><span>${esc(book.bookId)}</span><span class="eval-chip-count">${fmtNum(book.total)}</span></button>`;
    }).join("") : `<span class="eval-console-empty">No evaluable books in this workspace yet.</span>`;
    const kindChips = EVAL_KIND_ORDER.map((kind) => {
      const active = view.kinds.includes(kind);
      return `<button type="button" class="eval-chip ${active ? "active" : ""}" data-eval-kind="${esc(kind)}" aria-pressed="${active}"><span class="eval-chip-mark">${active ? "✓" : ""}</span><span>${esc(EVAL_KIND_LABELS[kind])}</span><span class="eval-chip-count">${fmtNum(kindCount(kind))}</span></button>`;
    }).join("");
    const modelChips = modelOptions.length ? modelOptions.map((key) => {
      const active = (view.models || []).includes(key);
      const color = evalModelColor(key);
      const count = (dash.questions || []).filter((q) => (dash.latest?.[q.questionId] || {})[key]).length;
      return `<button type="button" class="eval-chip ${active ? "active" : ""}" data-eval-model-col="${esc(key)}" aria-pressed="${active}"><span class="eval-chip-dot" style="background:${color}"></span><span>${esc(evalModelShort(key))}</span><span class="eval-chip-count">${fmtNum(count)}</span></button>`;
    }).join("") : `<span class="eval-console-empty">No models configured.</span>`;
    const seg = (value, current, attr, label) => `<button type="button" class="eval-seg ${value === current ? "active" : ""}" data-${attr}="${esc(value)}">${esc(label)}</button>`;
    const chapterList = [...new Set((dash.questions || []).map((q) => evalQuestionChapter(q)).filter(Boolean))].sort((a, b) => (Number(a) || 999) - (Number(b) || 999) || a.localeCompare(b));
    const selectedChapters = Array.isArray(view.chapters) && view.chapters.length ? view.chapters : chapterList;
    const chapterChips = chapterList.map((ch) => {
      const active = selectedChapters.includes(ch);
      const count = (dash.questions || []).filter((q) => evalQuestionChapter(q) === ch && (view.kinds || []).includes(q.kind)).length;
      return `<button type="button" class="eval-chip ${active ? "active" : ""}" data-eval-chapter="${esc(ch)}" aria-pressed="${active}"><span class="eval-chip-mark">${active ? "✓" : ""}</span><span>Ch ${esc(ch)}</span><span class="eval-chip-count">${fmtNum(count)}</span></button>`;
    }).join("");
    const verdictList = [["correct", "Right"], ["wrong", "Wrong"]];
    const selectedVerdicts = Array.isArray(view.verdicts) && view.verdicts.length ? view.verdicts : ["correct", "wrong"];
    const verdictChips = verdictList.map(([key, label]) => {
      const active = selectedVerdicts.includes(key);
      return `<button type="button" class="eval-chip ${active ? "active" : ""}" data-eval-verdict="${key}" aria-pressed="${active}"><span class="eval-chip-mark">${active ? "✓" : ""}</span><span>${label}</span></button>`;
    }).join("");
    // The tested-question count describes the currently rendered board, not
    // the staged console selection, so it only changes after Refresh.
    const commonCount = evalVisibleQuestions(renderedView, dash).length;
    const pending = evalConsoleHasPending();
    return `<section class="eval-console" aria-label="Evaluation console">
      <div class="eval-console-head"><div><div class="eval-console-kicker">Evaluation Console</div><div class="eval-console-title">Shape the result view</div></div>
        <div class="eval-console-head-right">
          <div class="eval-console-meta"><span class="eval-live-dot"></span>Latest result per question × model · current question set · <strong id="evalCommonCount">${fmtNum(commonCount)}</strong> questions tested by all selected models</div>
          <div class="eval-console-actions">
            <span class="eval-console-pending" id="evalConsolePending" role="status"${pending ? "" : " hidden"}><span class="eval-console-pending-dot"></span>Unapplied changes · press Refresh to apply</span>
            <button type="button" class="btn sm eval-console-refresh${pending ? " has-pending" : ""}" id="evalConsoleRefresh" aria-label="${pending ? "Refresh results and apply the pending console changes" : "Refresh results"}">Refresh</button>
          </div>
        </div>
      </div>
      <div class="eval-console-row"><div class="eval-console-label">Books <span>Select one or more</span></div><div class="eval-console-options">${bookChips}</div></div>
      <div class="eval-console-row"><div class="eval-console-label">Question types <span>Multi-select · judgement &amp; choice by default</span></div><div class="eval-console-options">${kindChips}</div></div>
      <div class="eval-console-row"><div class="eval-console-label">Chapters <span>Select one or more</span></div><div class="eval-console-options">${chapterChips}</div></div>
      <div class="eval-console-row"><div class="eval-console-label">Models <span>Tested &amp; shown</span></div><div class="eval-console-options">${modelChips}</div></div>
      ${view.mode === "benchmark" ? `<div class="eval-console-row"><div class="eval-console-label">Answers <span>Right / Wrong · both = all tested</span></div><div class="eval-console-options">${verdictChips}</div></div>` : ""}
      <div class="eval-console-controls">
        ${view.mode === "benchmark" ? "" : `<div class="eval-console-group"><span class="eval-console-label small-label">Display</span><div class="eval-segmented">${seg("combined", view.display, "eval-display", "Merged")}${seg("separated", view.display, "eval-display", "Separated")}</div></div>
        ${view.display === "separated" ? `<div class="eval-console-group"><span class="eval-console-label small-label">Group by</span><div class="eval-segmented">${seg("book", view.groupBy, "eval-groupby", "Book")}${seg("kind", view.groupBy, "eval-groupby", "Question type")}</div></div>` : ""}
        <div class="eval-console-group"><span class="eval-console-label small-label">Focus</span><div class="eval-segmented">${Object.entries(EVAL_FOCUS_LABELS).map(([key, label]) => seg(key, view.focus, "eval-focus", label)).join("")}</div></div>`}
        <div class="eval-console-search"><span class="eval-console-label small-label">Search</span><input id="evalSearch" type="search" value="${esc(view.search)}" placeholder="Question, chunk, segment…" aria-label="Search questions" /></div>
      </div>
    </section>`;
  }

  function evalInspectorHtml(view, dash) {
    const cell = view.cell;
    const question = cell ? (dash.questions || []).find((q) => q.questionId === cell.questionId) : null;
    if (!question) {
      return `<div class="eval-inspector-empty"><div class="eval-inspector-icon">⌁</div><div class="eval-empty-title">Inspect a result</div><div class="eval-empty-copy">Select any filled cell to read the question, model answer, reference answer and wrong-answer reason. Blank cells are waiting for an evaluation.</div></div>`;
    }
    const modelKey = cell.modelKey;
    const row = (dash.latest?.[question.questionId] || {})[modelKey] || null;
    const color = evalModelColor(modelKey);
    const location = [question.bookId, `#${question.chunkOrder} · ${question.segmentId}`].filter(Boolean).join(" · ");
    const questionHtml = `<div class="eval-inspector-section"><div class="eval-inspector-label">Question</div><div class="eval-rich-text">${esc(question.question || "")}</div><div class="eval-inspector-foot">${esc(location)} · ${esc(EVAL_KIND_LABELS[question.kind] || question.kind)}</div></div>`;
    const inspectorNotationHtml = (row && row.notationHtml) || question.notationHtml || "";
    const notationBlock = inspectorNotationHtml ? `<div class="eval-inspector-section"><div class="eval-inspector-label">Notation / 符号说明</div><div class="eval-rich-text">${inspectorNotationHtml}</div></div>` : "";
    if (!row) {
      return `<div class="eval-inspector-head"><div><div class="eval-inspector-kicker">Selected cell</div><div class="eval-inspector-title">${esc(evalModelLabel(modelKey))}</div></div><span class="eval-cell-state blank">Blank</span></div>
        <div class="eval-inspector-meta"><span class="eval-model-dot" style="background:${color}"></span>${esc(evalModelLabel(modelKey))} <span class="muted">· not evaluated for this question yet</span></div>
        <div class="eval-blank-note">This cell is still blank. Run an evaluation below to fill it; the latest result will replace this placeholder.</div>
        ${questionHtml}
        ${notationBlock}`;
    }
    const badgeClass = row.verdict === "correct" ? "correct" : row.verdict === "partial" ? "partial" : "wrong";
    const errorHtml = row.error ? `<div class="eval-inspector-error"><strong>Run error</strong><br>${esc(evalLocalizeReason(row.error))}</div>` : "";
    const inspectorReason = row.wrongReason || row.modelReason || "";
    const inspectorReasonHtml = inspectorReason ? `<div class="eval-inspector-section"><div class="eval-inspector-label">Reason</div><div class="eval-rationale">${esc(evalLocalizeReason(inspectorReason))}</div></div>` : "";
    return `<div class="eval-inspector-head"><div><div class="eval-inspector-kicker">Selected result</div><div class="eval-inspector-title">${esc(evalModelLabel(modelKey))}</div></div><span class="eval-score-pill ${badgeClass}">${esc(evalScoreText(row.score))} · ${esc(evalVerdictLabel(row))}</span></div>
      <div class="eval-inspector-meta"><span class="eval-model-dot" style="background:${color}"></span>${esc(modelKey)} <span class="muted">· ${esc(row.gradingMethod || "evaluated")}${row.latencyMs != null ? ` · ${fmtNum(row.latencyMs)} ms` : ""}</span></div>
      ${errorHtml}
      ${inspectorReasonHtml}
      ${questionHtml}
      ${notationBlock}
      <div class="eval-inspector-section"><div class="eval-inspector-label">Model answer</div><div class="eval-answer-text">${esc(row.modelAnswer || "Empty response")}</div></div>
      <div class="eval-inspector-section"><div class="eval-inspector-label">Reference answer</div><div class="eval-reference-text">${esc(row.referenceAnswer || question.referenceAnswer || "")}</div></div>
      <div class="eval-inspector-foot">Source: <span class="mono">${esc(row.evalId || "—")}</span>${row.createdAt ? ` · ${esc(fmtDate(row.createdAt))}` : ""}</div>`;
  }

  function evalMatrixHtml(group, view, dash) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const latest = dash.latest || {};
    const headModels = models.map((modelKey) => `<th class="eval-model-head" style="--model-color:${evalModelColor(modelKey)}"><div class="eval-model-head-inner"><span class="eval-model-dot" style="background:${evalModelColor(modelKey)}"></span><span class="eval-model-name">${esc(evalModelShort(modelKey))}</span></div><span class="eval-model-id">${esc(evalModelInfo(modelKey).modelId || modelKey)}</span></th>`).join("");
    const rows = group.questions.map((question) => {
      const cells = latest[question.questionId] || {};
      const selected = state.evalSelection.has(question.questionId);
      const scoreCells = models.map((modelKey) => {
        const row = cells[modelKey];
        const active = view.cell && view.cell.questionId === question.questionId && view.cell.modelKey === modelKey;
        const key = `${question.questionId}@@${modelKey}`;
        if (!row) {
          return `<td class="eval-matrix-cell"><button type="button" class="eval-cell blank ${active ? "selected" : ""}" data-eval-cell="${esc(key)}" title="Not evaluated yet"><span class="eval-cell-dash">—</span><span class="eval-cell-cap">Not evaluated</span></button></td>`;
        }
        const verdict = row.verdict === "correct" ? "correct" : row.verdict === "partial" ? "partial" : "wrong";
        return `<td class="eval-matrix-cell"><button type="button" class="eval-cell filled ${verdict} ${active ? "selected" : ""}" data-eval-cell="${esc(key)}" title="${esc(evalVerdictLabel(row))} · ${esc(row.score)}"><span class="eval-cell-score">${esc(evalScoreText(row.score))}</span><span class="eval-cell-cap">${esc(evalVerdictLabel(row))}${row.error ? " · error" : ""}</span></button></td>`;
      }).join("");
      const loc = `#${esc(question.chunkOrder || "—")} · ${esc(question.segmentId || "—")}`;
      return `<tr class="eval-matrix-row">
        <td class="eval-col-pick"><input type="checkbox" data-eval-pick="${esc(question.questionId)}" ${selected ? "checked" : ""} aria-label="Select question ${esc(question.questionId)}" /></td>
        <td class="eval-q-cell"><div class="eval-q-top"><span class="eval-kind-pill kind-${esc(question.kind)}">${esc(EVAL_KIND_LABELS[question.kind] || question.kind)}</span><span class="eval-q-loc">${loc}</span><span class="eval-q-book">${esc(question.bookId || "")}</span></div><div class="eval-q-stem" title="${esc(question.question || "")}">${esc(question.question || "")}</div>${question.notationHtml || question.notation ? `<details class="eval-q-notation"><summary>Notation / 符号说明</summary><div class="eval-math-text">${question.notationHtml || esc(question.notation)}</div></details>` : ""}</td>
        ${scoreCells}
      </tr>`;
    }).join("");
    if (!models.length) return `<div class="eval-empty-mini">Select at least one model to display result columns.</div>`;
    return `<div class="table-wrap eval-matrix-wrap"><table class="eval-matrix"><thead><tr><th class="eval-col-pick"><span class="eval-th-tip" title="Choose questions for the next evaluation">Pick</span></th><th class="eval-col-q">Question</th>${headModels}</tr></thead><tbody>${rows || `<tr><td colspan="${models.length + 2}"><div class="empty">No questions match the current focus and search.</div></td></tr>`}</tbody></table></div>`;
  }

  function evalBoardGroups(view, questions, dash) {
    if (view.display !== "separated") {
      return [{ key: "all", label: "All selected questions", kicker: "Latest results", questions }];
    }
    if (view.groupBy === "kind") {
      return view.kinds.map((kind) => ({ key: kind, label: EVAL_KIND_LABELS[kind], kicker: "Separated by question type", questions: questions.filter((q) => q.kind === kind) })).filter((g) => g.questions.length);
    }
    return view.books.map((bookId) => ({ key: bookId, label: bookId, kicker: "Separated by book", questions: questions.filter((q) => q.bookId === bookId) })).filter((g) => g.questions.length);
  }

  function evalBoardHtml(view, dash) {
    const models = (view.models || []).filter((m) => evalModelOptions(dash).includes(m));
    const visible = evalWrongQuestions(view, dash);
    const groups = evalBoardGroups(view, visible, dash);
    const totalSelected = state.evalSelection.size;
    const grouped = view.display === "separated";
    const wrongCellCount = visible.reduce((n, q) => n + evalWrongCells(q, models, dash.latest || {}).length, 0);
    const sections = !visible.length ? "" : groups.map((group) => {
      const groupWrongCells = group.questions.reduce((n, q) => n + evalWrongCells(q, models, dash.latest || {}).length, 0);
      return `<section class="eval-result-section">
        ${grouped ? `<div class="eval-result-group-head"><div><div class="eval-section-kicker">${esc(group.kicker || "")}</div><div class="eval-result-group-title">${esc(group.label)}</div></div><div class="eval-result-group-meta">${fmtNum(group.questions.length)} wrong questions · ${fmtNum(groupWrongCells)} wrong answers</div></div>` : ""}
        <div class="eval-wrong-list">${group.questions.map((q) => evalWrongCardHtml(q, models, dash)).join("")}</div>
      </section>`;
    }).join("");
    return `<section class="eval-board" aria-label="Latest evaluation results">
      <div class="eval-board-head"><div><div class="eval-section-kicker">Results board · wrong answers only</div><h2 class="eval-section-h">Latest evaluation results</h2><p class="eval-section-p">Non-correct answers under the current filters; all-wrong questions first.</p></div>
        <div class="eval-board-actions"><div class="eval-legend-inline"><span><i class="eval-mini-dot wrong"></i>Wrong</span><span><i class="eval-mini-dot partial"></i>Partial</span></div><div class="row"><span class="eval-selected-count"><strong id="evalSelectedCount">${fmtNum(totalSelected)}</strong> selected</span><button class="btn sm primary" id="evalBoardRefresh" type="button">Refresh</button><button class="btn sm" id="evalSelectAll" type="button">Select all</button><button class="btn sm" id="evalSelectNone" type="button">Clear</button></div><div class="eval-board-counts">${fmtNum(visible.length)} wrong questions · ${fmtNum(wrongCellCount)} wrong answers · sorted by wrong-model count</div></div></div>
      <div class="eval-results-main" id="evalResultsMain">${sections || `<div class="empty eval-board-empty">No wrong answers match this view. Adjust the console filters or click Refresh.</div>`}</div>
    </section>`;
  }

  function evalRunCardHtml(view, dash) {
    const modelOptions = evalModelOptions(dash);
    const runModels = state.evalRunModels || new Set();
    const settings = state.evalRunSettings || {};
    const selectedCount = state.evalSelection.size;
    const running = evalHasRunning(dash, view);
    const regModels = (state.evalRegistry || []);
    const modelBoxes = regModels.map((model) => `<label class="eval-run-model"><input type="checkbox" data-eval-run-model="${esc(model.key)}" ${runModels.has(model.key) ? "checked" : ""} /><span class="eval-run-model-copy"><strong>${esc(evalModelShort(model.key))}</strong><span>${esc(model.modelId || model.key)}</span></span></label>`).join("");
    const judgeOptions = modelOptions.map((key) => `<option value="${esc(key)}" ${((settings.judgeModel || state.evalDefaultModel) === key) ? "selected" : ""}>${esc(evalModelLabel(key))}</option>`).join("");
    return `<section class="card eval-run-card" aria-label="Run evaluation settings">
      <div class="eval-run-head"><div><div class="eval-section-kicker">Run settings</div><h2 class="eval-section-h">Run a new evaluation</h2><p class="eval-section-p">Evaluate selected questions with the chosen models.</p></div><div class="eval-run-scope"><div class="eval-run-scope-value" id="evalRunTargetCount">${fmtNum(selectedCount)}</div><div class="eval-run-scope-label">questions selected</div></div></div>
      ${running ? `<div class="eval-running-banner"><span class="eval-spinner"></span><span>Evaluation in progress. Completed cells appear automatically.</span></div>` : ""}
      <div class="eval-run-grid">
        <div class="eval-run-field eval-run-models-field"><label class="eval-run-label">Answer models</label><div class="eval-run-model-grid">${modelBoxes || `<span class="muted small">No configured models.</span>`}</div></div>
        <div class="eval-run-fields">
          <div class="field"><label for="evalJudge">Judge model</label><select id="evalJudge">${judgeOptions}</select></div>
          <div class="field"><label for="evalTemperature">Temperature</label><input id="evalTemperature" type="number" min="0" max="2" step="0.1" value="${esc(settings.temperature ?? 0.2)}" /></div>
          <div class="field"><label for="evalAnswerMode">Answer mode</label><select id="evalAnswerMode"><option value="source" ${(settings.answerMode || "source") === "source" ? "selected" : ""}>Source-grounded (source + logic context)</option><option value="closed-book" ${settings.answerMode === "closed-book" ? "selected" : ""}>Closed-book (question only)</option></select></div>
          <div class="field"><label for="evalMaxTokens">Max output tokens</label><input id="evalMaxTokens" type="number" min="256" step="256" value="${esc(settings.answerMaxTokens ?? 4096)}" /></div>
        </div>
      </div>
      <div class="eval-run-actions"><button class="btn primary" id="evalStart" type="button" ${(!selectedCount || !runModels.size) ? "disabled" : ""}>Start evaluation</button><span class="eval-run-note">Uses the answer model checkboxes above and the questions checked in the board.</span></div>
      <details class="eval-workspace"><summary>Workspace & output root</summary><div class="eval-workspace-row"><label for="evalOutputRoot">Output root</label><input id="evalOutputRoot" value="${esc(view.root)}" /><button class="btn sm" id="evalReloadRoot" type="button">Load workspace</button></div></details>
    </section>`;
  }

  function evalHasRunning(dash, view) {
    for (const book of dash.books || []) {
      if (!(view.books || []).includes(book.bookId)) continue;
      for (const run of book.evalRuns || []) if (["running", "pending"].includes(run.status)) return true;
    }
    return false;
  }

  function evalSyncRunUi(content) {
    const count = state.evalSelection.size;
    const target = $("#evalRunTargetCount");
    if (target) target.textContent = fmtNum(count);
    const selected = $("#evalSelectedCount");
    if (selected) selected.textContent = fmtNum(count);
    const button = $("#evalStart");
    if (button) button.disabled = !(count && state.evalRunModels && state.evalRunModels.size);
  }

  function evalSelectCell(content, questionId, modelKey) {
    const view = state.evalView;
    const cell = { questionId, modelKey };
    view.cell = cell;
    if (state.evalRenderedView) state.evalRenderedView.cell = { ...cell };
    evalStoreView(view.root, view);
    $$(".eval-cell").forEach((button) => button.classList.toggle("selected", button.dataset.evalCell === `${questionId}@@${modelKey}`));
    const inspector = $("#evalInspector");
    if (inspector) inspector.innerHTML = evalInspectorHtml(state.evalRenderedView || view, state.evalDashboard);
  }

  // Console controls edit the staged view only: they persist it and redraw the
  // console itself. Analytics, the board and any inspector keep the last
  // refreshed snapshot until the console Refresh button fetches and re-renders.
  function evalBindConsole(content) {
    const commit = () => {
      state.evalView.page = 1;
      evalCommitConsoleEdit(content);
    };
    $$("[data-eval-book]").forEach((button) => button.addEventListener("click", () => {
      const view = state.evalView;
      const key = button.dataset.evalBook;
      if (view.books.includes(key)) {
        if (view.books.length === 1) { toast("Keep at least one book selected.", "error"); return; }
        view.books = view.books.filter((id) => id !== key);
      } else view.books = [...view.books, key];
      commit();
    }));
    $$("[data-eval-kind]").forEach((button) => button.addEventListener("click", () => {
      const view = state.evalView;
      const key = button.dataset.evalKind;
      if (view.kinds.includes(key)) {
        if (view.kinds.length === 1) { toast("Keep at least one question type selected.", "error"); return; }
        view.kinds = view.kinds.filter((id) => id !== key);
      } else view.kinds = [...view.kinds, key];
      commit();
    }));
    $$("[data-eval-chapter]").forEach((button) => button.addEventListener("click", () => {
      const view = state.evalView;
      const key = button.dataset.evalChapter;
      const all = [...new Set((state.evalDashboard?.questions || []).map((q) => evalQuestionChapter(q)).filter(Boolean))];
      let sel = Array.isArray(view.chapters) && view.chapters.length ? [...view.chapters] : [...all];
      if (sel.includes(key)) {
        if (sel.length === 1) { toast("Keep at least one chapter selected.", "error"); return; }
        sel = sel.filter((id) => id !== key);
      } else sel.push(key);
      view.chapters = sel.length === all.length ? null : sel;
      commit();
    }));
    $$("[data-eval-verdict]").forEach((button) => button.addEventListener("click", () => {
      const view = state.evalView;
      const key = button.dataset.evalVerdict;
      let sel = Array.isArray(view.verdicts) && view.verdicts.length ? [...view.verdicts] : ["correct", "wrong"];
      if (sel.includes(key)) {
        if (sel.length === 1) { toast("Keep Right or Wrong selected.", "error"); return; }
        sel = sel.filter((id) => id !== key);
      } else sel.push(key);
      view.verdicts = sel;
      commit();
    }));
    $$("[data-eval-model-col]").forEach((button) => button.addEventListener("click", () => {
      const view = state.evalView;
      const key = button.dataset.evalModelCol;
      if (view.models.includes(key)) {
        if (view.models.length === 1) { toast("Keep at least one model column visible.", "error"); return; }
        view.models = view.models.filter((id) => id !== key);
      } else view.models = [...view.models, key];
      commit();
    }));
    $$("[data-eval-display]").forEach((button) => button.addEventListener("click", () => {
      state.evalView.display = button.dataset.evalDisplay === "separated" ? "separated" : "combined";
      commit();
    }));
    $$("[data-eval-groupby]").forEach((button) => button.addEventListener("click", () => {
      state.evalView.groupBy = button.dataset.evalGroupby === "kind" ? "kind" : "book";
      commit();
    }));
    $$("[data-eval-focus]").forEach((button) => button.addEventListener("click", () => {
      state.evalView.focus = button.dataset.evalFocus;
      commit();
    }));
    const syncSearch = (event) => {
      const view = state.evalView;
      view.search = String(event.target.value || "").trim();
      view.page = 1;
      evalStoreView(view.root, view);
      evalSyncConsolePending();
    };
    $("#evalSearch")?.addEventListener("input", syncSearch);
    $("#evalSearch")?.addEventListener("change", syncSearch);
    $("#evalSearch")?.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); event.target.blur(); } });
    $("#evalConsoleRefresh")?.addEventListener("click", () => { void evalLoadAndRender(content).catch((err) => toast(err.message, "error")); });
  }

  function evalBindModelEval(content) {
    evalBindConsole(content);
    $$("[data-eval-page]").forEach((button) => button.addEventListener("click", () => {
      const page = Number(button.dataset.evalPage);
      if (!Number.isFinite(page) || page < 1) return;
      state.evalView.page = page;
      if (state.evalRenderedView) state.evalRenderedView.page = page;
      evalStoreView(state.evalView.root, state.evalView);
      evalRenderShell(content);
    }));
    $("#evalReloadButton")?.addEventListener("click", () => { void evalLoadAndRender(content).catch((err) => toast(err.message, "error")); });
    $("#evalBoardRefresh")?.addEventListener("click", async () => {
      try { await evalLoadAndRender(content); toast("Results refreshed", "ok"); } catch (err) { toast(err.message, "error"); }
    });
    $$("[data-eval-cell]").forEach((button) => button.addEventListener("click", () => {
      const [questionId, modelKey] = button.dataset.evalCell.split("@@");
      evalSelectCell(content, questionId, modelKey);
    }));
    $$("[data-eval-pick]").forEach((box) => box.addEventListener("change", () => {
      if (box.checked) state.evalSelection.add(box.dataset.evalPick); else state.evalSelection.delete(box.dataset.evalPick);
      evalSyncRunUi(content);
    }));
    $$("[data-eval-run-model]").forEach((box) => box.addEventListener("change", () => {
      if (!state.evalRunModels) state.evalRunModels = new Set();
      if (box.checked) state.evalRunModels.add(box.dataset.evalRunModel); else state.evalRunModels.delete(box.dataset.evalRunModel);
      evalSyncRunUi(content);
    }));
    ["evalJudge", "evalTemperature", "evalAnswerMode", "evalMaxTokens"].forEach((id) => {
      $(`#${id}`)?.addEventListener("change", () => {
        if (!state.evalRunSettings) state.evalRunSettings = {};
        if (id === "evalJudge") state.evalRunSettings.judgeModel = $("#evalJudge").value;
        if (id === "evalTemperature") state.evalRunSettings.temperature = Number($("#evalTemperature").value);
        if (id === "evalAnswerMode") state.evalRunSettings.answerMode = $("#evalAnswerMode").value;
        if (id === "evalMaxTokens") state.evalRunSettings.answerMaxTokens = Math.max(256, Number($("#evalMaxTokens").value) || 4096);
      });
    });
    $("#evalSelectAll")?.addEventListener("click", () => {
      state.evalSelection = new Set(evalWrongQuestions(state.evalRenderedView || state.evalView, state.evalDashboard).map((q) => q.questionId));
      $$("[data-eval-pick]").forEach((box) => { box.checked = true; });
      evalSyncRunUi(content);
    });
    $("#evalSelectNone")?.addEventListener("click", () => {
      state.evalSelection = new Set();
      $$("[data-eval-pick]").forEach((box) => { box.checked = false; });
      evalSyncRunUi(content);
    });
    $("#evalReloadRoot")?.addEventListener("click", async () => {
      const nextRoot = String($("#evalOutputRoot")?.value || "").trim();
      if (!nextRoot) { toast("Output root is required.", "error"); return; }
      state.evalOutputRoot = nextRoot;
      const prev = state.evalView || evalDefaultView(nextRoot);
      state.evalView = { ...evalDefaultView(nextRoot), root: nextRoot, kinds: prev.kinds, display: prev.display, groupBy: prev.groupBy, focus: "all", search: "" };
      state.evalRenderedView = null;
      state.evalSelectionSig = "";
      try { await evalLoadAndRender(content); } catch (err) { toast(err.message, "error"); }
    });
    $("#evalStart")?.addEventListener("click", () => { void evalStartNewRun(content); });
  }

  async function evalStartNewRun(content) {
    const view = state.evalView;
    const dash = state.evalDashboard;
    const selectedModels = [...(state.evalRunModels || new Set())];
    const selectedIds = [...state.evalSelection];
    if (!selectedIds.length) { toast("Select at least one question in the board.", "error"); return; }
    if (!selectedModels.length) { toast("Select at least one answer model in Run settings.", "error"); return; }
    const settings = {
      judgeModel: $("#evalJudge")?.value || state.evalDefaultModel,
      temperature: Number($("#evalTemperature")?.value ?? 0.2),
      answerMode: $("#evalAnswerMode")?.value || "source",
      answerMaxTokens: Math.max(256, Number($("#evalMaxTokens")?.value) || 4096),
    };
    state.evalRunSettings = settings;
    const chosen = (dash.questions || []).filter((q) => selectedIds.includes(q.questionId));
    const byBook = new Map();
    for (const q of chosen) {
      if (!byBook.has(q.bookId)) byBook.set(q.bookId, []);
      byBook.get(q.bookId).push(q);
    }
    if (!byBook.size) { toast("No selected questions remain in this view.", "error"); return; }
    // Make evaluated models visible immediately as columns, even before their
    // first cell arrives: those cells render as blanks and then fill in.
    view.models = [...new Set([...(view.models || []), ...selectedModels])];
    evalStoreView(view.root, view);
    const button = $("#evalStart");
    if (button) { button.disabled = true; button.textContent = "Starting…"; }
    let started = 0;
    try {
      for (const [bookId, questions] of byBook.entries()) {
        const book = (dash.books || []).find((b) => b.bookId === bookId);
        const runId = questions[0]?.sourceRun || book?.sourceRun || questions[0]?.runId || "";
        await api("/api/eval/runs", {
          method: "POST",
          body: {
            outputRoot: view.root,
            bookId,
            runId,
            questionIds: questions.map((q) => q.questionId),
            models: selectedModels,
            judgeModel: settings.judgeModel,
            temperature: settings.temperature,
            answerMode: settings.answerMode,
            answerMaxTokens: settings.answerMaxTokens,
          },
        });
        started++;
      }
      toast(`Started ${started} evaluation${started === 1 ? "" : "s"}. Results will fill the board automatically.`, "ok");
      await evalLoadAndRender(content);
    } catch (err) {
      toast(err.message, "error");
      if (button) { button.disabled = false; button.textContent = "Start evaluation"; }
    }
  }

  function evalSchedulePoll(content) {
    if (state.evalPoll) { clearInterval(state.evalPoll); state.evalPoll = null; }
    if (!evalHasRunning(state.evalDashboard || {}, state.evalRenderedView || state.evalView || {})) return;
    state.evalPoll = setInterval(async () => {
      if (!isActiveView(content)) { clearInterval(state.evalPoll); state.evalPoll = null; return; }
      // Background polling must never apply staged console edits on its own;
      // wait until the user clicks Refresh.
      if (evalConsoleHasPending()) return;
      try { await evalLoadAndRender(content, { poll: true }); } catch { /* keep polling */ }
    }, 3000);
  }

  function evalDsPostHtml(a, q) {
    if (!a) {
      return `<div class="card" style="margin-bottom:14px"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><b>Wrong-answer analysis · DS first → Qwen confirmation</b><span class="tag">v2.3</span><span class="muted">not run for this evaluation yet — <code>node scripts/analyze-ds-errors.js --eval-id=${esc(state.evalDashboard?.books?.[0]?.evalRuns?.[0]?.evalId || "<eval-id>")} --with-qwen</code></span></div></div>`;
    }
    const f = a.byFault || {};
    const bad = (a.items || []).filter((x) => x.fault === "question" || x.fault === "both" || x.stale);
    const badges = [["model", f.model || 0], ["question", f.question || 0], ["both", f.both || 0], ["unclassified", f.unclassified || 0]].map(([k, n]) => `<span class="tag" style="margin-right:6px">${esc(k)} ${esc(String(n))}</span>`).join("");
    const flagged = (a.items || []).filter((x) => x.needs_manual_review || (x.audit_conflicts || []).length);
    const reviewBadge = flagged.length ? `<span class="tag" style="margin-right:6px;background:#fef3c7;border-color:#f59e0b">arbitrated conflicts ${flagged.length}</span>` : "";
    const dsClean = (f.question || 0) === 0 && (f.both || 0) === 0 && (f.unclassified || 0) === 0 && !(a.staleCount || 0) && !(a.auditIncompleteCount || 0);
    const list = bad.map((x) => `<li><code>${esc(String(x.questionId).split("::").slice(-3).join("::"))}</code> · <b>${esc(x.fault)}</b>${x.stale ? ' · <span style="color:#b45309">stale — needs re-evaluation</span>' : ""}${x.question_audit?.reason ? ` — ${esc(String(x.question_audit.reason).slice(0, 180))}` : ""}</li>`).join("");
    const flaggedList = flagged.map((x) => `<li><code>${esc(String(x.questionId).split("::").slice(-3).join("::"))}</code> · <b>${esc(x.fault)}</b>${(x.audit_conflicts || []).length ? ` — ${esc(x.audit_conflicts.join("; ").slice(0, 200))}` : " — arbitration overruled first-pass audit"}</li>`).join("");
    const qBadge = q
      ? `<span class="tag" style="margin-right:6px;background:${q.allLlmErrors ? "#dcfce7" : "#fef3c7"};border-color:${q.allLlmErrors ? "#16a34a" : "#f59e0b"}">Qwen: ${esc(String(q.confirmedLlmErrors))}/${esc(String(q.totalQwenWrong))} LLM errors${q.allLlmErrors ? " · all confirmed" : ` · ${q.unconfirmed} unresolved`}</span>`
      : dsClean ? `<span class="tag" style="margin-right:6px;background:#eff6ff;border-color:#60a5fa">DS clean · Qwen stage pending</span>` : `<span class="tag" style="margin-right:6px">Qwen stage locked</span>`;
    let qBlock = "";
    if (q) {
      const unresolved = (q.unresolved || []).map((u) => `<li><code>${esc(String(u.questionId).split("::").slice(-3).join("::"))}</code> · <b>${esc(u.issue_type || "unclear")}</b> — ${esc(String(u.reason || "").slice(0, 220))}</li>`).join("");
      qBlock = `<div class="muted" style="margin:10px 0 4px"><b>Stage 2 — Qwen4 wrong-answer confirmation:</b> ${esc(String(q.confirmedLlmErrors))}/${esc(String(q.totalQwenWrong))} confirmed LLM errors (reused from clean DS audit: ${esc(String(q.reusedFromDsCleanAudit || 0))}; independently reviewed: ${esc(String(q.independentlyReviewed || 0))}); ${esc(String(q.unconfirmed || 0))} returned to the DS loop.</div>${unresolved ? `<ul style="margin:6px 0 0 18px;line-height:1.6">${unresolved}</ul>` : (q.allLlmErrors ? `<div class="muted" style="margin-top:4px">All Qwen wrong answers are LLM errors — no further question/key defect found in this pass.</div>` : "")}`;
    } else {
      qBlock = dsClean
        ? `<div class="muted" style="margin:10px 0 0">DS pass is clean. Run the gated Qwen stage to confirm whether every Qwen wrong answer is an LLM error: <code>node scripts/analyze-qwen-wrong-answers.js --eval-id=${esc(a.evalId || "<eval-id>")}</code>.</div>`
        : `<div class="muted" style="margin:10px 0 0">Qwen stage is <b>locked</b>: optimize DS wrong answers first (question=0, both=0, stale=0, unclassified=0). The DS analysis is rerun after repairs/re-evaluation.</div>`;
    }
    return `<div class="card" style="margin-bottom:14px"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><b>Wrong-answer analysis · DS first → Qwen confirmation</b><span class="tag">${esc(a.schemaVersion || "v2")}</span>${badges}${reviewBadge}${qBadge}<span class="muted" style="margin-left:auto">${esc(a.method || "")}</span></div>${bad ? `<div class="muted" style="margin:8px 0 4px">Snapshot staleness check → blind question/key audit → adversarial critic → independent DS answer audit → arbitration (Stage 1). ${a.staleCount ? `<b>${a.staleCount}</b> stale snapshot(s) require re-evaluation before counting as a current model error.` : ""}</div><ul style="margin:6px 0 0 18px;line-height:1.6">${list}</ul>` : ""}${flagged.length ? `<div class="muted" style="margin:10px 0 4px"><b>${flagged.length}</b> row(s) had conflicting audit signals; arbitration resolved them (not flattened): audit failures never count as valid, and disagreements are kept in <code>audit_conflicts</code>. Audit-incomplete rows: <b>${a.auditIncompleteCount || 0}</b>.</div><ul style="margin:6px 0 0 18px;line-height:1.6">${flaggedList}</ul>` : ""}${qBlock}</div>`;
  }

  function evalRenderShell(content) {
    const view = state.evalView;
    const renderedView = state.evalRenderedView || view;
    const dash = state.evalDashboard;
    const registry = state.evalRegistry || [];
    if (!(state.evalRunSettings)) state.evalRunSettings = {
      judgeModel: state.evalDefaultModel || registry[0]?.key || "",
      temperature: 0.2,
      answerMode: "source",
      answerMaxTokens: 4096,
    };
    if (!state.evalRunModels) state.evalRunModels = new Set([state.evalDefaultModel].filter(Boolean));
    const visible = evalVisibleQuestions(renderedView, dash);
    const selectedCount = state.evalSelection.size;
    const runningCount = (dash.books || []).filter((b) => renderedView.books.includes(b.bookId)).reduce((sum, b) => sum + (b.evalRuns || []).filter((r) => ["running", "pending"].includes(r.status)).length, 0);
    const actions = `<div class="eval-head-actions"><span class="eval-head-pill">${fmtNum(dash.evaluationRunCount)} run${dash.evaluationRunCount === 1 ? "" : "s"} merged</span>${runningCount ? `<span class="eval-head-pill running"><span class="eval-spinner"></span>${fmtNum(runningCount)} running</span>` : `<span class="eval-head-pill live"><span class="eval-live-dot"></span>Latest results</span>`}</div>`;
    const matrixScroll = $(".eval-matrix-wrap")?.scrollTop || 0;
    const scrollY = window.scrollY;
    const isBenchmark = view.mode === "benchmark";
    const tabs = `<div class="eval-mode-tabs"><a class="eval-mode-tab ${isBenchmark ? "" : "active"}" href="#/workflow/eval">Wrong-answer review</a><a class="eval-mode-tab ${isBenchmark ? "active" : ""}" href="#/workflow/eval/benchmark">Benchmark · all questions</a></div>`;
    content.innerHTML = `${pageHead(isBenchmark ? "Model Eval · Benchmark" : "Model Eval · Results Console", isBenchmark ? "All judgement & choice questions. Filter by chapter, question type, model and Right/Wrong; Right + Wrong shows every question tested by all selected models." : "Latest result per question × model for the current round. Filters drive analytics and the wrong-answer board.", actions)}
      <div class="eval-page-stack">
        ${tabs}
        ${isBenchmark ? "" : `<div id="evalAnalytics">${evalAnalyticsHtml(renderedView, dash)}</div>`}
        <div id="evalConsole">${evalConsoleHtml(view, dash, renderedView)}</div>
        <div id="evalBoard">${isBenchmark ? evalBenchmarkBoardHtml(renderedView, dash) : evalBoardHtml(renderedView, dash)}</div>
        ${isBenchmark ? "" : `<div id="evalRunSettings">${evalRunCardHtml(renderedView, dash)}</div>`}
      </div>`;
    evalBindModelEval(content);
    const matrix = $(".eval-matrix-wrap");
    if (matrix) matrix.scrollTop = matrixScroll;
    window.scrollTo(0, scrollY);
    if (view.page !== renderedView.page) {
      view.page = renderedView.page;
      evalStoreView(view.root, view);
    }
    state.evalLastRenderedAt = Date.now();
  }

  async function evalLoadAndRender(content, { poll = false } = {}) {
    if (!state.evalView) return;
    if (!poll && !state.evalDashboard) {
      const loading = $("#evalBoard");
      if (loading) loading.innerHTML = `<div class="card"><div class="empty">Loading evaluation dashboard…</div></div>`;
    }
    let dash;
    try {
      dash = await evalFetchAdopted(state.evalView);
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Model Eval · Results Console", "Unable to load the evaluation dashboard.")}<div class="notice error">${esc(err.message)}</div><div class="row" style="margin-top:12px"><button class="btn" id="evalRetryLoad">Retry</button></div>`;
      $("#evalRetryLoad")?.addEventListener("click", () => { void pageModelEval(content); });
      return;
    }
    if (!isActiveView(content)) return;
    state.evalDashboard = dash;
    const view = state.evalView;
    evalAdoptDashboard(view, dash);
    const visible = evalWrongQuestions(view, dash);
    const visibleIds = visible.map((q) => q.questionId);
    const signature = JSON.stringify([view.root, view.books, view.kinds, view.focus, view.search, view.models, visibleIds]);
    if (state.evalSelectionSig !== signature) {
      state.evalSelection = new Set(visibleIds);
      state.evalSelectionSig = signature;
    } else {
      state.evalSelection = new Set([...state.evalSelection].filter((id) => visibleIds.includes(id)));
    }
    const cellValid = view.cell && dash.questions.some((q) => q.questionId === view.cell.questionId) && (view.models || []).includes(view.cell.modelKey);
    if (!cellValid) {
      let fallback = null;
      for (const q of visible) {
        for (const m of view.models || []) {
          if ((dash.latest?.[q.questionId] || {})[m]) { fallback = { questionId: q.questionId, modelKey: m }; break; }
        }
        if (fallback) break;
      }
      view.cell = fallback;
    }
    evalStoreView(view.root, view);
    // Snapshot the adopted view used for this render; later console edits are
    // staged against it until the user refreshes.
    state.evalRenderedView = evalCloneView(view);
    evalRenderShell(content);
    evalSchedulePoll(content);
  }

  async function pageModelEval(content, mode = "wrong") {
    setTitle(mode === "benchmark" ? "Benchmark" : "Model Eval");
    if (state.evalPoll) { clearInterval(state.evalPoll); state.evalPoll = null; }
    const saved = evalSavedView();
    state.evalSavedScopeKey = (saved && saved.scopeKey) || null;
    const root = (saved && saved.root) || state.evalOutputRoot || getOutputRoot();
    if (!root) {
      content.innerHTML = `${pageHead("Model Eval · Results Console", "Configure an output root to load evaluation results.")}<div class="notice warn">Output root is required. Set it in Run settings after loading a workspace, or configure the Input & Workspace page.</div>`;
      return;
    }
    state.evalOutputRoot = root;
    let modelsPayload;
    try {
      modelsPayload = await api("/api/models");
    } catch (err) {
      content.innerHTML = `${pageHead("Model Eval · Results Console", "Model registry could not be loaded.")}<div class="notice error">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    state.evalRegistry = modelsPayload.models || [];
    state.evalDefaultModel = modelsPayload.defaultModel || state.evalRegistry[0]?.key || "";
    const sameRoot = state.evalView && state.evalView.root === root;
    if (!sameRoot) {
      const rawView = saved ? { ...saved.view, root } : null;
      state.evalView = evalNormalizeView(rawView, root);
    }
    state.evalView.mode = mode === "benchmark" ? "benchmark" : "wrong";
    if (mode === "benchmark") state.evalView.focus = "all";
    if (!state.evalRunModels) state.evalRunModels = new Set([state.evalDefaultModel].filter(Boolean));
    const validRunModels = new Set(evalModelOptions(state.evalDashboard || {}));
    state.evalRunModels = new Set([...state.evalRunModels].filter((k) => validRunModels.size ? validRunModels.has(k) : true));
    if (!state.evalRunModels.size) state.evalRunModels = new Set([state.evalDefaultModel].filter(Boolean));
    await evalLoadAndRender(content);
  }

  // ---------------------------------------------------------------------------
  // Statistics
  // ---------------------------------------------------------------------------
  async function pageStatistics(content) {
    setTitle("Statistics");
    let runs = [];
    try {
      runs = await refreshRuns();
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Statistics", "Output root is not configured.", `<a class="btn" href="#/config/input">Configure</a>`)}<div class="notice warn">${esc(err.message)}</div>`;
      return;
    }
    if (!isActiveView(content)) return;
    if (!state.statsRunId || !runs.some((r) => r.runId === state.statsRunId)) state.statsRunId = runs.length ? runs[0].runId : null;
    if (!state.statsRunId) {
      content.innerHTML = `${pageHead("Statistics", "No runs available.")}<div class="empty">Start a run first.</div>`;
      return;
    }
    const data = await api(`/api/runs/${encodeURIComponent(state.statsRunId)}/statistics?${qs({ outputRoot: getOutputRoot() })}`);
    if (!isActiveView(content)) return;
    const books = Object.keys(data.books || {});
    if (!state.statsBookId || !books.includes(state.statsBookId)) state.statsBookId = books[0] || null;
    const current = state.statsBookId ? data.books[state.statsBookId] : data.overall;
    const dg = (current && current.dataGeneration) || {};
    const cls = (current && current.classification) || {};
    const lengths = (current && current.lengths) || {};
    content.innerHTML = `${pageHead("Statistics", "Data comes from the workflow-generated statistics.json files. Charts are the SVG artifacts produced by the workflow.", `<select id="statsRun" style="min-width:260px">${runs.map((r) => `<option value="${esc(r.runId)}" ${r.runId === state.statsRunId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)}</option>`).join("")}</select><select id="statsBook" style="min-width:180px">${books.map((b) => `<option value="${esc(b)}" ${b === state.statsBookId ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`)}<div class="grid grid-4">
      <div class="stat"><div class="stat-label">Chunks</div><div class="stat-value">${fmtNum(dg.chunks)}</div></div><div class="stat"><div class="stat-label">Knowledge</div><div class="stat-value">${fmtNum(dg.knowledgePoints)}</div><div class="stat-sub">${fmtNum(dg.knowledgeAccepted)} accepted</div></div><div class="stat"><div class="stat-label">Questions</div><div class="stat-value">${fmtNum((dg.basicQuestions || 0) + (dg.singleQuestions || 0) + (dg.crossQuestions || 0))}</div><div class="stat-sub">Basic ${fmtNum(dg.basicQuestions)} · Single ${fmtNum(dg.singleQuestions)} · Counterexample ${fmtNum(dg.counterexampleQuestions)} · Cross ${fmtNum(dg.crossQuestions)}</div><div class="stat-sub">Counterexample detected ${fmtNum(dg.counterexampleAnswersDetected)}/${fmtNum(dg.counterexampleAnswersEvaluated)}</div></div><div class="stat"><div class="stat-label">Final QA</div><div class="stat-value">${fmtNum(dg.finalQA)}</div><div class="stat-sub">Answers ${fmtNum(dg.answers)} · Thinking ${fmtNum(dg.thinking)}</div></div>
    </div>
    <div class="card" style="margin-top:14px"><div class="card-title">Classification</div><div class="card-sub">${esc(cls.counting || "")}</div><div class="grid grid-2"><div><strong class="small">Top-level</strong><div class="json-box">${esc(JSON.stringify(cls.topLevel || {}, null, 2))}</div></div><div><strong class="small">Second-level</strong><div class="json-box">${esc(JSON.stringify(cls.secondLevel || {}, null, 2))}</div></div></div></div>
    <div class="card" style="margin-top:14px"><div class="card-title">Length statistics</div><div class="grid grid-3">${["question", "answer", "thinking"].map((kind) => { const l = lengths[kind] || {}; const c = l.chars || {}; const t = l.tokensEstimated || {}; return `<div><strong class="small">${kind}</strong><div class="json-box">${esc(JSON.stringify({ chars: c, tokensEstimated: t }, null, 2))}</div></div>`; }).join("")}</div></div>
    ${data.charts && data.charts.books && data.charts.books[state.statsBookId] ? `<div class="chart-grid" style="margin-top:14px">${data.charts.books[state.statsBookId].map((url) => `<img src="${esc(url + (state.token ? `&token=${encodeURIComponent(state.token)}` : ""))}" alt="statistics chart">`).join("")}</div>` : ""}
    <details style="margin-top:14px"><summary>Raw statistics JSON</summary><div class="json-box">${esc(JSON.stringify({ books: data.books, cross: data.cross, overall: data.overall }, null, 2))}</div></details>`;
    $("#statsRun").addEventListener("change", (e) => {
      state.statsRunId = e.target.value;
      state.statsBookId = null;
      renderRoute();
    });
    $("#statsBook").addEventListener("change", (e) => {
      state.statsBookId = e.target.value;
      renderRoute();
    });
  }

  // ---------------------------------------------------------------------------
  // System
  // ---------------------------------------------------------------------------
  async function pageSystem(content, kind) {
    setTitle(kind === "logs" ? "Logs" : kind === "environment" ? "Environment" : "About");
    if (kind === "environment") {
      const env = await api("/api/system/environment");
      const status = await api("/api/system/status");
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Environment", "Runtime information and allowed filesystem roots for the local Web service.")}<div class="grid grid-2"><div class="card"><div class="card-title">Runtime</div><dl class="kv"><dt>Repo root</dt><dd class="mono small">${esc(env.repoRoot)}</dd><dt>Working directory</dt><dd class="mono small">${esc(env.cwd)}</dd><dt>Node</dt><dd>${esc(env.node)}</dd><dt>Platform</dt><dd>${esc(env.platform)}</dd><dt>Data directory</dt><dd class="mono small">${esc(env.dataDir)}</dd><dt>Web host / port</dt><dd>${esc(status.web.host)} / ${esc(status.web.port)}</dd><dt>Auth</dt><dd>${status.web.authRequired ? "bearer token required" : "local loopback only"}</dd></dl></div><div class="card"><div class="card-title">Allowed roots</div><div class="json-box">${esc(JSON.stringify(env.allowedRoots, null, 2))}</div><div class="hint" style="margin-top:8px">API and artifact paths must resolve inside these roots. Set <code>ECL_ALLOWED_ROOTS</code> to add more.</div></div></div><div class="card" style="margin-top:14px"><div class="card-title">Taxonomy files</div><div class="json-box">${esc(JSON.stringify(env.taxonomyFiles, null, 2))}</div></div>`;
      return;
    }
    if (kind === "about") {
      const version = await api("/api/system/version");
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("About", "Standalone Earth Corpus LangGraphy + Web Control Center.")}<div class="card"><div class="card-title">Earth Corpus LangGraphy</div><div class="card-sub">Version ${esc(version.version)} · Node ${esc(version.node)} · LangGraph ${esc(version.langgraph || "—")}</div><p>The workflow keeps the ten-stage task scheduler: Markdown cleaning, chapter-aware chunking, deterministic titles, single-chunk knowledge/questions, exhaustive cross-chunk pairing and synthesis, classification, per-question answers, thinking, validation and final statistics.</p><p>CLI and Web share one <code>WorkflowService</code>, one task store, one run-state file and one event log. The Web server never shells out to the CLI for workflow execution.</p><p>Runtime is standalone: business modules, prompts and taxonomy are bundled in this repository.</p></div>`;
      return;
    }
    let lines = [];
    try {
      const data = await api("/api/system/logs");
      lines = data.lines || [];
    } catch (err) {
      lines = [`Unable to read server logs: ${err.message}`];
    }
    if (!isActiveView(content)) return;
    content.innerHTML = `${pageHead("Logs", "Web server log. Run logs are available from the Run Monitor and per-run logs API.", `<button class="btn" id="serverLogsRefresh">Refresh</button>`)}<div class="log-view">${esc(lines.slice(-500).join("\n") || "No Web server log lines yet.")}</div>`;
    $("#serverLogsRefresh").addEventListener("click", () => renderRoute());
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  function parseRoute() {
    const raw = (location.hash || "#/dashboard").replace(/^#/, "") || "/dashboard";
    const parts = raw.split("/").filter(Boolean);
    return { raw, parts };
  }

  function closeEvents() {
    if (state.eventSource) {
      state.eventSource.close();
      state.eventSource = null;
    }
    if (state.evalPoll) {
      clearInterval(state.evalPoll);
      state.evalPoll = null;
    }
  }

  async function renderRoute() {
    closeEvents();
    const { raw, parts } = parseRoute();
    state.route = raw;
    markActiveNav(raw);
    const content = $("#content");
    if (!content) return;
    const viewEpoch = ++activeViewEpoch;
    content.dataset.viewEpoch = String(viewEpoch);
    content.innerHTML = `<div class="empty">Loading…</div>`;
    try {
      if (parts[0] === "dashboard" || !parts.length) return await pageDashboard(content);
      if (parts[0] === "workflow" && parts[1] === "preview") return await pagePreview(content);
      if (parts[0] === "workflow" && parts[1] === "graph") return await pageGraphy(content);
      if (parts[0] === "workflow" && parts[1] === "graphy") return await pageGraphy(content);
      if (parts[0] === "workflow" && parts[1] === "runtime-graph") return await pageGraph(content);
      if (parts[0] === "workflow" && parts[1] === "nodes") return await pageNodeInfo(content);
      if (parts[0] === "workflow" && parts[1] === "logic-preview") return await pageLogicPreview(content);
      if (parts[0] === "workflow" && parts[1] === "local-preview") return await pageLocalPreview(content);
      if (parts[0] === "workflow" && parts[1] === "chunk-review") return await pageChunkReview(content);
      if (parts[0] === "workflow" && parts[1] === "artifact-preview") return await pageArtifactPreview(content);
      if (parts[0] === "workflow" && parts[1] === "textbook-errors") return await pageTextbookErrors(content);
      if (parts[0] === "workflow" && parts[1] === "eval") return await pageModelEval(content, parts[2] === "benchmark" ? "benchmark" : "wrong");
      if (parts[0] === "config") {
        const map = { input: pageInput, chunk: pageChunk, knowledge: pageKnowledge, question: pageQuestion, cross: pageCross, models: pageModels, assignments: pageAssignments, prompts: pagePrompts, taxonomy: pageTaxonomy };
        if (map[parts[1]]) return await map[parts[1]](content);
      }
      if (parts[0] === "runs" && parts[1] === "active") return await pageRuns(content, true);
      if (parts[0] === "runs" && parts[1] === "history") return await pageRuns(content, false);
      if (parts[0] === "runs" && parts[1]) return await pageRunMonitor(content, decodeURIComponent(parts[1]));
      if (parts[0] === "artifacts" && parts[1] === "questions") { location.hash = "#/workflow/eval/benchmark"; return; }
      if (parts[0] === "artifacts" && parts[1]) return await pageArtifacts(content, parts[1]);
      if (parts[0] === "statistics") return await pageStatistics(content);
      if (parts[0] === "lean") { location.hash = "#/workflow/local-preview"; return; } // Lean review now lives in Local Stage Preview
      if (parts[0] === "system") {
        const kind = parts[1] || "about";
        if (["environment", "logs", "about"].includes(kind)) return await pageSystem(content, kind);
      }
      content.innerHTML = `${pageHead("Not found", `Unknown route: ${esc(raw)}`, `<a class="btn" href="#/dashboard">Dashboard</a>`)}`;
    } catch (err) {
      if (!isActiveView(content)) return;
      content.innerHTML = `${pageHead("Error", esc(errorMessage(err)), `<button class="btn" onclick="location.reload()">Reload</button>`)}<div class="notice error">${esc(errorMessage(err))}</div>`;
    }
  }

  async function boot() {
    try {
      await loadConfig();
    } catch (err) {
      $("#app").innerHTML = `<div class="boot">Unable to load configuration: ${esc(errorMessage(err))}</div>`;
      return;
    }
    renderShell();
    updateTopbar();
    await renderRoute();
  }

  boot();
})();

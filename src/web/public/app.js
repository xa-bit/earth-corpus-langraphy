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
    nodeInfoSelected: "",
    statsRunId: null,
    statsBookId: null,
    stats: null,
  };

  try {
    state.sidebarCollapsed = localStorage.getItem("eclSidebarCollapsed") === "1";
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
        { href: "#/workflow/artifact-preview", label: "Artifact Preview" },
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
        { href: "#/artifacts/questions", label: "Questions" },
        { href: "#/artifacts/answers", label: "Answers" },
        { href: "#/artifacts/thinking", label: "Thinking" },
        { href: "#/artifacts/overview", label: "Overview" },
      ],
    },
    {
      label: "Analytics",
      items: [{ href: "#/statistics", label: "Statistics" }, { href: "#/workflow/eval", label: "Model Eval" }],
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
      ${pageHead("Chunk Settings", "Chapter-boundary chunking is deterministic. The bundled md-chunks-factual policy keeps large chapters separate; target size is a guide, actual splits are driven by min/max.")}
      ${sectionNav()}
      <div class="card">
        <div class="form-grid">
          ${field("Target chunk size", "chunkTarget", "number", c.targetChunkSize ?? 3000, "Recorded as a guide in the manifest.")}
          ${field("Maximum chunk size", "chunkMax", "number", c.maxChunkSize ?? 4500, "Actual upper bound for the chunker.")}
          ${field("Minimum chunk size", "chunkMin", "number", c.minChunkSize ?? 1500, "Actual lower target for the chunker.")}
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
    content.innerHTML = `${pageHead("Workflow Graph", "Project-specific graphy view. The two question-generation routes are now completely separated: Route A covers chunk-local Basic/Single questions; Route B covers cross-chunk question generation. Use the tabs inside the selector page (or the dedicated links below) to browse either standalone graph, its structure details and evidence. Run-backed task status lives in the separate Runtime DAG view.", `<a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow-within.html">Route A · Chunk 内问题</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow-cross.html">Route B · 跨 Chunk 问题</a><a class="btn" target="_blank" rel="noopener" href="/graphy/output/workflow.html">Open selector</a><a class="btn" href="#/workflow/nodes">Node Info</a><a class="btn" href="#/workflow/runtime-graph">Run Instance DAG</a>`)}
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
      ${pageHead("Local Stage Preview", `原版左右对照预览：左侧是按起分段落分组的原文（或知识点引用的原文），右侧是对应的叙事分工、问题（QA / 判断题 / 单选题 / 多选题）以及 Thinking、Answer；同一组左右使用相同的交替高亮色，公式渲染为 MathML，未生成的项保留占位符。有 <strong>Chunk 内问题</strong> 和 <strong>跨 chunk 问题</strong> 两个页签。`, `<button class="btn" id="localPreviewRefresh">Refresh</button><a class="btn" href="#/workflow/artifact-preview">Artifact Preview</a>`)}
      <div class="card">
        <div class="row" style="align-items:end;gap:12px;flex-wrap:wrap">
          <div class="field" style="flex:1;min-width:340px"><label for="localPreviewOutputRoot">Output Root</label><div class="row"><input id="localPreviewOutputRoot" value="${esc(root)}" /><button class="btn" id="localPreviewLoadRoot">加载目录</button></div></div>
          <div class="field" style="min-width:280px"><label for="localPreviewBook">Book</label><select id="localPreviewBook">${data.books.map(bookOption).join("")}</select></div>
          <div class="field" style="min-width:250px"><label for="localPreviewRun">Run</label><select id="localPreviewRun" ${(book.runs || []).length ? "" : "disabled"}>${(book.runs || []).map((r) => `<option value="${esc(r.runId)}" ${r.runId === book.runId ? "selected" : ""}>${esc(r.runId)} · ${esc(r.status)}</option>`).join("") || `<option value="">无 run</option>`}</select></div>
          <div class="field" style="min-width:360px;flex:1"><label for="localPreviewChunk">Chunk</label><select id="localPreviewChunk" ${book.chunks && book.chunks.length ? "" : "disabled"}>${(book.chunks || []).map((c) => `<option value="${esc(c.chunkId)}" ${chunk && c.chunkId === chunk.chunkId ? "selected" : ""}>#${esc(c.order)} · ${esc(c.title || "(无标题)")} · ${c.hasChunkLogic ? "叙事✓ · " : ""}K ${fmtNum(c.knowledgeCount)} / Q ${fmtNum(c.questionCount)}</option>`).join("") || `<option value="">尚无 chunks</option>`}</select></div>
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
  // Model evaluation: select book questions, score models and inspect mistakes
  // ---------------------------------------------------------------------------
  const EVAL_KIND_LABELS = { qa: "问题 QA", counterexample: "问题反例", trueFalse: "判断题", singleChoice: "单选题", multiChoice: "多选题" };

  function evalDetailHtml(data) {
    const cfg = data.config || {};
    const summary = data.summary || { byModel: [], byKind: [], overall: {} };
    const filters = state.evalFilters;
    const progress = summary.totalExpected ? Math.round(summary.completed / summary.totalExpected * 100) : 0;
    const resultRows = (data.results || []).map((row) => `<tr>
      <td><span class="mono small">${esc(row.modelKey)}</span></td><td>${esc(EVAL_KIND_LABELS[row.kind] || row.kind)}</td>
      <td><span class="mono small">#${esc(row.chunkOrder || "—")} · ${esc(row.segmentId || "—")}</span></td>
      <td>${badge(row.verdict)}<div class="small muted">${esc(row.gradingMethod || "")}</div></td><td><strong>${esc(row.score)}</strong></td>
      <td style="min-width:320px"><details><summary>${esc(String(row.question || "").slice(0, 150))}</summary>
        <div class="grid" style="margin-top:10px"><div><strong class="small">题目</strong><pre style="white-space:pre-wrap;font:inherit">${esc(row.question)}</pre></div>
        <div><strong class="small">模型回答</strong><pre style="white-space:pre-wrap;font:inherit">${esc(row.modelAnswer || "（空／调用失败）")}</pre></div>
        <div><strong class="small">参考答案</strong><pre style="white-space:pre-wrap;font:inherit">${esc(row.referenceAnswer)}</pre></div>
        <div><strong class="small">评判理由</strong><p>${esc(row.reason)}</p><p class="small muted">耗时 ${fmtNum(row.latencyMs)} ms${row.detectedPremise == null ? "" : ` · 识别隐藏错误前提：${row.detectedPremise ? "是" : "否"}`}${row.error ? ` · ${esc(row.error)}` : ""}</p></div></div>
      </details></td></tr>`).join("");
    return `<div class="card" style="margin-top:14px" data-eval-detail>
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="card-title">测评 ${esc(cfg.evalId)}</div><div class="card-sub mono">${esc(cfg.bookId)} · ${esc(cfg.runId)} · ${esc(cfg.answerMode)} · T=${esc(cfg.temperature)} · judge=${esc(cfg.judgeModel)}</div></div><div class="row">${badge(cfg.status)}${cfg.status === "running" ? `<button class="btn danger" id="evalCancel">取消</button>` : ""}<button class="btn" id="evalRefresh">刷新</button><button class="btn" id="evalExport">导出当前筛选 JSON</button></div></div>
      <div style="height:8px;background:#edf2f7;border-radius:999px;margin:12px 0"><div style="height:100%;width:${progress}%;background:#2563eb;border-radius:999px"></div></div>
      <div class="small muted">已完成 ${fmtNum(summary.completed)} / ${fmtNum(summary.totalExpected)} · ${progress}% · 当前筛选 ${fmtNum(data.filteredResults)} 条</div>
      <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>模型</th><th>已答</th><th>正确</th><th>部分正确</th><th>错误</th><th>连接／评判异常</th><th>平均得分</th><th>总耗时</th></tr></thead><tbody>${(summary.byModel || []).map((row) => `<tr><td class="mono">${esc(row.modelKey)}</td><td>${fmtNum(row.total)}</td><td>${fmtNum(row.correct)}</td><td>${fmtNum(row.partial)}</td><td>${fmtNum(row.wrong)}</td><td>${fmtNum(row.errors)}</td><td><strong>${row.averageScore == null ? "—" : `${row.averageScore}%`}</strong></td><td>${fmtNum(Math.round((row.totalLatencyMs || 0) / 1000))} s</td></tr>`).join("")}</tbody></table></div>
      <details style="margin-top:10px"><summary>按模型 × 题型统计</summary><div class="table-wrap"><table><thead><tr><th>模型</th><th>题型</th><th>数量</th><th>正确 / 部分 / 错误</th><th>平均得分</th></tr></thead><tbody>${(summary.byKind || []).map((row) => `<tr><td class="mono">${esc(row.modelKey)}</td><td>${esc(EVAL_KIND_LABELS[row.kind] || row.kind)}</td><td>${row.total}</td><td>${row.correct} / ${row.partial} / ${row.wrong}</td><td>${row.averageScore == null ? "—" : `${row.averageScore}%`}</td></tr>`).join("")}</tbody></table></div></details>
      <div class="row" style="align-items:flex-end;flex-wrap:wrap;margin-top:16px">
        <div class="field"><label>模型</label><select id="evalFilterModel"><option value="">全部</option>${(cfg.models || []).map((key) => `<option value="${esc(key)}" ${filters.model === key ? "selected" : ""}>${esc(key)}</option>`).join("")}</select></div>
        <div class="field"><label>题型</label><select id="evalFilterKind"><option value="">全部</option>${Object.entries(EVAL_KIND_LABELS).map(([key, label]) => `<option value="${key}" ${filters.kind === key ? "selected" : ""}>${label}</option>`).join("")}</select></div>
        <div class="field"><label>判定</label><select id="evalFilterVerdict"><option value="">全部</option>${["correct", "partial", "wrong"].map((key) => `<option value="${key}" ${filters.verdict === key ? "selected" : ""}>${key}</option>`).join("")}</select></div>
        <div class="field" style="min-width:220px"><label>搜索题目／作答</label><input id="evalFilterQuery" value="${esc(filters.query)}" /></div>
        <label class="small" style="padding-bottom:10px"><input type="checkbox" id="evalWrongOnly" ${filters.wrongOnly ? "checked" : ""} /> 只看非满分（错题／部分正确）</label>
        <button class="btn primary" id="evalApplyFilters">应用筛选</button>
      </div>
      <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>模型</th><th>题型</th><th>位置</th><th>判定／评分方式</th><th>分数</th><th>作答对照（点击展开）</th></tr></thead><tbody>${resultRows || `<tr><td colspan="6"><div class="empty">当前筛选下暂无作答记录。</div></td></tr>`}</tbody></table></div>
    </div>`;
  }

  async function showEvalRun(content, evalId, quiet = false) {
    if (!evalId) return;
    const root = state.evalOutputRoot || getOutputRoot();
    try {
      const data = await api(`/api/eval/runs/${encodeURIComponent(evalId)}?${qs({ outputRoot: root, bookId: state.evalBook, ...state.evalFilters })}`);
      if (!isActiveView(content)) return;
      state.evalCurrentId = evalId;
      const target = $("#evalRunDetail");
      if (target) target.innerHTML = evalDetailHtml(data);
      if (state.evalPoll) { clearInterval(state.evalPoll); state.evalPoll = null; }
      if (data.config.status === "running") {
        state.evalPoll = setInterval(() => {
          if (!isActiveView(content)) { clearInterval(state.evalPoll); state.evalPoll = null; return; }
          void showEvalRun(content, evalId, true);
        }, 2500);
      }
      $("#evalRefresh")?.addEventListener("click", () => showEvalRun(content, evalId));
      $("#evalCancel")?.addEventListener("click", async () => {
        try {
          await api(`/api/eval/runs/${encodeURIComponent(evalId)}/cancel`, { method: "POST", body: { outputRoot: root } });
          toast("已请求取消；当前调用结束后停止。", "ok");
          await showEvalRun(content, evalId);
        } catch (err) { toast(err.message, "error"); }
      });
      $("#evalExport")?.addEventListener("click", () => downloadText(`${evalId}-results.json`, JSON.stringify(data, null, 2), "application/json"));
      $("#evalApplyFilters")?.addEventListener("click", () => {
        state.evalFilters = {
          model: $("#evalFilterModel").value,
          kind: $("#evalFilterKind").value,
          verdict: $("#evalFilterVerdict").value,
          query: $("#evalFilterQuery").value.trim(),
          wrongOnly: $("#evalWrongOnly").checked,
        };
        void showEvalRun(content, evalId);
      });
    } catch (err) {
      if (!quiet) toast(err.message, "error");
    }
  }

  async function pageModelEval(content) {
    setTitle("Model Eval");
    if (state.evalPoll) { clearInterval(state.evalPoll); state.evalPoll = null; }
    const root = state.evalOutputRoot || getOutputRoot();
    if (!root) {
      content.innerHTML = `${pageHead("Model Eval · 模型测评", "请先配置 Output Root。")}<div class="notice warn">Output Root is required.</div>`;
      return;
    }
    state.evalOutputRoot = root;
    const modelsPayload = await api("/api/models");
    let payload = await api(`/api/eval/questions?${qs({ outputRoot: root })}`);
    const books = payload.books || [];
    if (!state.evalBook || !books.some((book) => book.bookId === state.evalBook)) {
      state.evalBook = (books.find((book) => book.runs?.length) || books[0])?.bookId || "";
      state.evalRun = "";
    }
    if (state.evalBook) {
      const bookNode = books.find((book) => book.bookId === state.evalBook);
      if (!state.evalRun || !bookNode?.runs?.some((run) => run.runId === state.evalRun)) state.evalRun = bookNode?.runs?.[0]?.runId || "";
      payload = await api(`/api/eval/questions?${qs({ outputRoot: root, bookId: state.evalBook, runId: state.evalRun, chunkIds: state.evalChunkIds, limit: state.evalLimit || "" })}`);
    }
    const runsPayload = state.evalBook ? await api(`/api/eval/runs?${qs({ outputRoot: root, bookId: state.evalBook })}`) : { runs: [] };
    state.evalQuestions = payload.questions || [];
    state.evalRuns = runsPayload.runs || [];
    const selectionKey = `${state.evalBook}/${state.evalRun}/${state.evalChunkIds}/${state.evalLimit}`;
    if (state.evalSelectionKey !== selectionKey) {
      state.evalSelected = new Set(state.evalQuestions.map((question) => question.questionId));
      state.evalSelectionKey = selectionKey;
    } else {
      state.evalSelected = new Set([...state.evalSelected].filter((id) => state.evalQuestions.some((question) => question.questionId === id)));
    }
    const models = modelsPayload.models || [];
    const defaultModel = modelsPayload.defaultModel || state.config.defaultModel || models[0]?.key || "";
    const bookNode = books.find((book) => book.bookId === state.evalBook);
    const questionRows = state.evalQuestions.map((question) => `<tr><td><input type="checkbox" data-eval-question="${esc(question.questionId)}" ${state.evalSelected.has(question.questionId) ? "checked" : ""} /></td><td class="mono small">#${esc(question.chunkOrder)} · ${esc(question.segmentId)}</td><td>${esc(EVAL_KIND_LABELS[question.kind] || question.kind)}</td><td style="white-space:pre-wrap">${esc(question.question)}</td></tr>`).join("");
    content.innerHTML = `${pageHead("Model Eval · 模型测评与错题分析", "按书收集已接受的五类题；支持选题、多模型、温度、附原文／闭卷、评判模型、实时进度、取消和错题对照。")}
      <div class="card"><div class="card-title">1. 选择题目</div><div class="row" style="align-items:flex-end;flex-wrap:wrap">
        <div class="field" style="flex:1;min-width:330px"><label>Output Root</label><input id="evalOutputRoot" value="${esc(root)}" /></div>
        <div class="field" style="min-width:260px"><label>Book</label><select id="evalBook">${books.map((book) => `<option value="${esc(book.bookId)}" ${book.bookId === state.evalBook ? "selected" : ""}>${esc(book.bookId)}</option>`).join("") || `<option value="">无书籍</option>`}</select></div>
        <div class="field" style="min-width:240px"><label>Run</label><select id="evalRun">${(bookNode?.runs || []).map((run) => `<option value="${esc(run.runId)}" ${run.runId === state.evalRun ? "selected" : ""}>${esc(run.runId)} · ${esc(run.status)}</option>`).join("") || `<option value="">无 run</option>`}</select></div>
        <div class="field"><label>Chunk（如 47,48；空为全部）</label><input id="evalChunkIds" value="${esc(state.evalChunkIds)}" /></div>
        <div class="field" style="width:120px"><label>题数上限（0 不限）</label><input id="evalLimit" type="number" min="0" value="${esc(state.evalLimit)}" /></div>
        <button class="btn primary" id="evalLoadQuestions">加载题目</button>
      </div><div class="small muted" style="margin-top:8px">共 ${fmtNum(payload.total)} 道可测评题，已选 <strong id="evalSelectedCount">${state.evalSelected.size}</strong> 道；缺少参考答案而跳过 ${fmtNum(payload.missingAnswers)} 道。</div></div>
      <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><div class="card-title">2. 勾选本次测评题</div><div class="row"><button class="btn" id="evalSelectAll">全选</button><button class="btn" id="evalSelectNone">清空</button></div></div><div class="table-wrap" style="max-height:430px;overflow:auto"><table><thead><tr><th>选择</th><th>位置</th><th>题型</th><th>题目</th></tr></thead><tbody>${questionRows || `<tr><td colspan="4"><div class="empty">没有匹配的分段九项产物题。</div></td></tr>`}</tbody></table></div></div>
      <div class="card" style="margin-top:14px"><div class="card-title">3. 配置并启动</div><div class="row" style="align-items:flex-end;flex-wrap:wrap">
        <div class="field" style="min-width:320px"><label>作答模型（多选）</label><div class="row" style="flex-wrap:wrap">${models.map((model) => `<label class="small"><input type="checkbox" data-eval-model="${esc(model.key)}" ${model.key === defaultModel ? "checked" : ""} /> ${esc(model.name || model.key)} <span class="muted mono">${esc(model.modelId || "")}</span></label>`).join("")}</div></div>
        <div class="field" style="min-width:210px"><label>评判模型（QA／反例）</label><select id="evalJudge">${models.map((model) => `<option value="${esc(model.key)}" ${model.key === defaultModel ? "selected" : ""}>${esc(model.name || model.key)}</option>`).join("")}</select></div>
        <div class="field"><label>作答温度</label><input id="evalTemperature" type="number" min="0" max="2" step="0.1" value="0.2" /></div>
        <div class="field"><label>作答模式</label><select id="evalAnswerMode"><option value="source">附原文与逻辑链</option><option value="closed-book">闭卷，仅问题</option></select></div>
        <div class="field"><label>最大输出 tokens</label><input id="evalMaxTokens" type="number" min="256" step="256" value="4096" /></div>
        <button class="btn primary" id="evalStart">开始测评</button>
      </div><p class="small muted">客观题优先精确比对答案键，无法解析时再调用评判模型；QA／反例由评判模型按 0 / 0.5 / 1 分。反例隐藏标注只进入评判上下文。</p></div>
      <div class="card" style="margin-top:14px"><div class="card-title">本书历史测评</div><div class="table-wrap"><table><thead><tr><th>测评 ID</th><th>状态</th><th>源 run</th><th>模型</th><th>进度</th><th>创建时间</th><th>操作</th></tr></thead><tbody>${state.evalRuns.map((run) => `<tr><td class="mono small">${esc(run.evalId)}</td><td>${badge(run.status)}</td><td class="mono small">${esc(run.runId)}</td><td class="small">${esc((run.models || []).join(", "))}</td><td>${fmtNum(run.summary?.completed)} / ${fmtNum(run.summary?.totalExpected)}</td><td class="small">${esc(fmtDate(run.createdAt))}</td><td><button class="btn" data-eval-open="${esc(run.evalId)}">查看</button></td></tr>`).join("") || `<tr><td colspan="7"><div class="empty">本书尚无测评记录。</div></td></tr>`}</tbody></table></div></div>
      <div id="evalRunDetail"></div>`;

    $("#evalLoadQuestions").addEventListener("click", () => {
      state.evalOutputRoot = $("#evalOutputRoot").value.trim();
      state.evalBook = $("#evalBook").value;
      state.evalRun = $("#evalRun").value;
      state.evalChunkIds = $("#evalChunkIds").value.trim();
      state.evalLimit = Math.max(0, Number($("#evalLimit").value) || 0);
      void pageModelEval(content);
    });
    $("#evalBook").addEventListener("change", (event) => { state.evalBook = event.target.value; state.evalRun = ""; state.evalCurrentId = ""; void pageModelEval(content); });
    $("#evalRun").addEventListener("change", (event) => { state.evalRun = event.target.value; state.evalCurrentId = ""; void pageModelEval(content); });
    $$('[data-eval-question]').forEach((box) => box.addEventListener("change", () => {
      if (box.checked) state.evalSelected.add(box.dataset.evalQuestion); else state.evalSelected.delete(box.dataset.evalQuestion);
      $("#evalSelectedCount").textContent = state.evalSelected.size;
    }));
    $("#evalSelectAll").addEventListener("click", () => { state.evalSelected = new Set(state.evalQuestions.map((question) => question.questionId)); void pageModelEval(content); });
    $("#evalSelectNone").addEventListener("click", () => { state.evalSelected = new Set(); $$('[data-eval-question]').forEach((box) => { box.checked = false; }); $("#evalSelectedCount").textContent = "0"; });
    $("#evalStart").addEventListener("click", async () => {
      const selectedModels = $$('[data-eval-model]:checked').map((box) => box.dataset.evalModel);
      if (!state.evalSelected.size || !selectedModels.length) { toast("请至少选择一道题和一个作答模型。", "error"); return; }
      const button = $("#evalStart"); button.disabled = true; button.textContent = "启动中…";
      try {
        const run = await api("/api/eval/runs", { method: "POST", body: {
          outputRoot: state.evalOutputRoot, bookId: state.evalBook, runId: state.evalRun,
          questionIds: [...state.evalSelected], models: selectedModels, judgeModel: $("#evalJudge").value,
          temperature: Number($("#evalTemperature").value), answerMode: $("#evalAnswerMode").value,
          answerMaxTokens: Number($("#evalMaxTokens").value),
        } });
        state.evalCurrentId = run.evalId;
        state.evalFilters = { model: "", kind: "", verdict: "", wrongOnly: false, query: "" };
        toast(`测评 ${run.evalId} 已启动。`, "ok");
        await showEvalRun(content, run.evalId);
      } catch (err) { toast(err.message, "error"); }
      finally { button.disabled = false; button.textContent = "开始测评"; }
    });
    $$('[data-eval-open]').forEach((button) => button.addEventListener("click", () => {
      state.evalFilters = { model: "", kind: "", verdict: "", wrongOnly: false, query: "" };
      void showEvalRun(content, button.dataset.evalOpen);
    }));
    if (state.evalCurrentId && state.evalRuns.some((run) => run.evalId === state.evalCurrentId)) await showEvalRun(content, state.evalCurrentId, true);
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
      if (parts[0] === "workflow" && parts[1] === "artifact-preview") return await pageArtifactPreview(content);
      if (parts[0] === "workflow" && parts[1] === "eval") return await pageModelEval(content);
      if (parts[0] === "config") {
        const map = { input: pageInput, chunk: pageChunk, knowledge: pageKnowledge, question: pageQuestion, cross: pageCross, models: pageModels, assignments: pageAssignments, prompts: pagePrompts, taxonomy: pageTaxonomy };
        if (map[parts[1]]) return await map[parts[1]](content);
      }
      if (parts[0] === "runs" && parts[1] === "active") return await pageRuns(content, true);
      if (parts[0] === "runs" && parts[1] === "history") return await pageRuns(content, false);
      if (parts[0] === "runs" && parts[1]) return await pageRunMonitor(content, decodeURIComponent(parts[1]));
      if (parts[0] === "artifacts" && parts[1]) return await pageArtifacts(content, parts[1]);
      if (parts[0] === "statistics") return await pageStatistics(content);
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

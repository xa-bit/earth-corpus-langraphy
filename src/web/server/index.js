#!/usr/bin/env node
"use strict";

const fs = require("fs");
const http = require("http");
const path = require("path");
const { createWebSettings } = require("./settings");
const { createSecurity } = require("./security");
const { Router, json, error, parseQuery, readJsonBody, serveFile } = require("./http");
const { registerApi, redactText } = require("./api");
const { createWorkflowService } = require("../../workflow/service/workflow-service");
const { getDataDir } = require("../../workflow/services/config-store");
const pkg = require("../../../package.json");

const PUBLIC_DIR = path.join(__dirname, "..", "public");

function appendWebLog(line) {
  try {
    const dir = path.join(getDataDir(), "logs");
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, "web.log"), `${new Date().toISOString()} ${redactText(line)}\n`, "utf8");
  } catch {
    /* logging must not break the server */
  }
}

function help() {
  process.stdout.write(`Earth Corpus LangGraphy — Web Control Center ${pkg.version}

Usage:
  npm start                 Start the Web Control Center
  npm run web               Start the Web Control Center
  npm run web -- --help
  npm run web -- --port 3000 --host 127.0.0.1

Environment:
  ECL_WEB_HOST              Default 127.0.0.1
  ECL_WEB_PORT              Default 3000
  ECL_WEB_TOKEN             Required for non-loopback access
  ECL_DATA_DIR              Local settings/model/prompt data (default ./data)
  ECL_ALLOWED_ROOTS         Comma- or colon-separated file roots
  DEEPSEEK_API_KEY          API key for the bundled DeepSeek model entries
  OPENCODE_API_KEY          API key for the bundled OpenCode model entry

CLI and Web share the same workflow service and run state.
`);
}

function createWebServer({
  webSettings = createWebSettings(),
  service = null,
  dataDir,
} = {}) {
  if (dataDir) process.env.ECL_DATA_DIR = dataDir;
  if (!service) service = createWorkflowService({ dataDir });
  const security = createSecurity({
    repoRoot: webSettings.repoRoot,
    allowedRoots: webSettings.allowedRoots,
    token: webSettings.token,
  });
  const router = new Router();
  registerApi(router, { service, security, settings: webSettings });
  const server = http.createServer(async (req, res) => {
    const started = Date.now();
    const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const method = req.method || "GET";
    try {
      if (method === "OPTIONS") {
        res.writeHead(204, {
          "access-control-allow-origin": "http://localhost",
          "access-control-allow-headers": "content-type, authorization, x-web-token",
          "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
        });
        res.end();
        return;
      }
      if (url.pathname.startsWith("/api/")) {
        // The browser needs SSE and image requests to work without custom
        // headers, so the token may also be supplied in the query string.
        const queryToken = url.searchParams.get("token") || "";
        if (security.tokenRequired && !security.isTokenValid(req, queryToken)) {
          error(res, 401, "Unauthorized: provide ECL_WEB_TOKEN via Authorization: Bearer or X-Web-Token.");
          return;
        }
        let body = {};
        if (!["GET", "HEAD"].includes(method)) {
          try {
            body = await readJsonBody(req, webSettings.maxBodyBytes);
          } catch (err) {
            error(res, 400, err.message);
            return;
          }
        }
        const matched = router.match(method, url.pathname);
        if (!matched) {
          error(res, 404, `API route not found: ${method} ${url.pathname}`);
          return;
        }
        await matched.handler({
          req,
          res,
          params: matched.params,
          query: parseQuery(url),
          body,
          service,
          security,
          settings: webSettings,
        });
        appendWebLog(`${method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`);
        return;
      }
      if (method !== "GET" && method !== "HEAD") {
        error(res, 405, "Method not allowed.");
        return;
      }
      if (url.pathname === "/" || url.pathname === "/index.html") {
        serveFile(res, path.join(PUBLIC_DIR, "index.html"));
        return;
      }
      if (url.pathname === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
      }
      if (url.pathname.startsWith("/assets/")) {
        const name = decodeURIComponent(url.pathname.slice("/assets/".length));
        if (!name || name.includes("/") || name.includes("\\") || name.includes("..")) {
          error(res, 400, "Invalid asset path.");
          return;
        }
        serveFile(res, path.join(PUBLIC_DIR, name));
        return;
      }
      if (url.pathname.startsWith("/graphy/")) {
        // Static snapshot imported from the local graphy project. This is a
        // copied artifact under PUBLIC_DIR, not a live sibling-project route.
        const graphyRoot = path.join(PUBLIC_DIR, "graphy");
        const rel = decodeURIComponent(url.pathname.slice("/graphy/".length));
        const file = path.resolve(graphyRoot, rel);
        if (file !== graphyRoot && !file.startsWith(graphyRoot + path.sep)) {
          error(res, 400, "Invalid graphy asset path.");
          return;
        }
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
          res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
          res.end("Not found");
          return;
        }
        serveFile(res, file);
        return;
      }
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
    } catch (err) {
      appendWebLog(`ERROR ${method} ${url.pathname}: ${err.stack || err.message}`);
      if (!res.headersSent) error(res, 500, redactText(err.message));
      else {
        try {
          res.end();
        } catch {
          /* ignore */
        }
      }
    }
  });
  return { server, router, security, service, webSettings };
}

function startWebServer({ webSettings = createWebSettings(), service = null, dataDir } = {}) {
  if (webSettings.help) {
    help();
    return Promise.resolve(null);
  }
  if (!webSettings.loopback && !webSettings.token) {
    return Promise.reject(
      new Error("Refusing to bind a non-loopback host without ECL_WEB_TOKEN. Set a token or use 127.0.0.1.")
    );
  }
  const { server } = createWebServer({ webSettings, service, dataDir });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(webSettings.port, webSettings.host, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : webSettings.port;
      const displayHost = webSettings.host === "127.0.0.1" ? "127.0.0.1" : webSettings.host;
      process.stdout.write(
        [
          "Earth Corpus LangGraphy",
          "Web Control Center",
          "",
          "Local URL:",
          `http://${displayHost}:${port}`,
          "",
          webSettings.loopback ? "Bound to loopback only." : "Network access is enabled; bearer-token authentication is required.",
          "",
        ].join("\n")
      );
      appendWebLog(`Server started http://${displayHost}:${port}`);
      resolve({ server, port, url: `http://${displayHost}:${port}`, webSettings, service });
    });
  });
}

if (require.main === module) {
  startWebServer()
    .then((started) => {
      if (!started) return;
      const shutdown = async () => {
        appendWebLog("Server stopping");
        await new Promise((resolve) => started.server.close(resolve));
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);
    })
    .catch((err) => {
      process.stderr.write(`Web server failed to start: ${err.message}\n`);
      process.exitCode = 1;
    });
}

module.exports = { createWebServer, startWebServer, appendWebLog };

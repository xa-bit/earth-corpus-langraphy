"use strict";

const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("../../workflow/services/env");
const { parseAllowedRoots } = require("./security");

const PIPELINE_ROOT = path.resolve(__dirname, "..", "..", "..");
const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1"]);

function parseWebArgs(argv = []) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--host" || token === "--port" || token === "--token") {
      const key = token.slice(2);
      out[key] = argv[++i];
    } else if (token.startsWith("--host=") || token.startsWith("--port=") || token.startsWith("--token=")) {
      const idx = token.indexOf("=");
      out[token.slice(2, idx)] = token.slice(idx + 1);
    } else if (token === "--help" || token === "-h") {
      out.help = true;
    }
  }
  return out;
}

function createWebSettings({ argv = process.argv.slice(2), env = process.env } = {}) {
  loadEnvFile();
  let fileConfig = {};
  try {
    fileConfig = JSON.parse(fs.readFileSync(path.join(PIPELINE_ROOT, "config", "web.json"), "utf8"));
  } catch {
    fileConfig = {};
  }
  const args = parseWebArgs(argv);
  const host = String(args.host || env.ECL_WEB_HOST || fileConfig.host || "127.0.0.1");
  const port = Number(args.port || env.ECL_WEB_PORT || fileConfig.port || 3000);
  const token = String(args.token || env.ECL_WEB_TOKEN || "");
  const maxBodyBytes = Number(fileConfig.maxBodyBytes) || 1048576;
  const envRoots = parseAllowedRoots(env.ECL_ALLOWED_ROOTS || "");
  const fileRoots = Array.isArray(fileConfig.allowedRoots)
    ? fileConfig.allowedRoots.map((p) => path.resolve(PIPELINE_ROOT, String(p)))
    : [];
  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 3000,
    token,
    maxBodyBytes,
    allowedRoots: [...new Set([...fileRoots, ...envRoots])],
    repoRoot: PIPELINE_ROOT,
    loopback: LOOPBACK.has(host),
    help: !!args.help,
  };
}

module.exports = { createWebSettings, parseWebArgs };

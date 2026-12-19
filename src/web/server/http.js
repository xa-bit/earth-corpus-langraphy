"use strict";

const fs = require("fs");
const path = require("path");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
};

function json(res, status, body, headers = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(text),
    ...headers,
  });
  res.end(text);
}

function error(res, status, message, extra = {}) {
  json(res, status, { ok: false, error: String(message), ...extra });
}

function parseQuery(url) {
  const out = {};
  const query = url.searchParams;
  for (const [k, v] of query.entries()) out[k] = v;
  return out;
}

function readRawBody(req, maxBytes = 1048576) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error(`Request body exceeds ${maxBytes} bytes.`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJsonBody(req, maxBytes = 1048576) {
  const contentType = String(req.headers["content-type"] || "");
  if (req.method === "GET" || req.method === "HEAD") return {};
  if (contentType && !/application\/json/i.test(contentType)) {
    throw new Error("Request body must be application/json.");
  }
  const raw = await readRawBody(req, maxBytes);
  if (!raw.length) return {};
  try {
    const parsed = JSON.parse(raw.toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("JSON body must be an object.");
    }
    return parsed;
  } catch (err) {
    throw new Error(`Invalid JSON body: ${err.message}`);
  }
}

function serveFile(res, file, extraHeaders = {}) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    "content-type": MIME[ext] || "application/octet-stream",
    "content-length": fs.statSync(file).size,
    "cache-control": "no-cache",
    ...extraHeaders,
  });
  fs.createReadStream(file).pipe(res);
}

function compilePattern(pattern) {
  const keys = [];
  const regexText = String(pattern)
    .split("/")
    .map((part) => {
      if (part.startsWith(":")) {
        keys.push(part.slice(1));
        return "([^/]+)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { re: new RegExp(`^${regexText}/?$`), keys };
}

class Router {
  constructor() {
    this.routes = [];
  }
  add(method, pattern, handler) {
    const { re, keys } = compilePattern(pattern);
    this.routes.push({ method: method.toUpperCase(), re, keys, handler });
    return this;
  }
  get(pattern, handler) {
    return this.add("GET", pattern, handler);
  }
  post(pattern, handler) {
    return this.add("POST", pattern, handler);
  }
  put(pattern, handler) {
    return this.add("PUT", pattern, handler);
  }
  delete(pattern, handler) {
    return this.add("DELETE", pattern, handler);
  }
  match(method, pathname) {
    for (const route of this.routes) {
      if (route.method !== method) continue;
      const m = route.re.exec(pathname);
      if (!m) continue;
      const params = {};
      route.keys.forEach((key, i) => {
        params[key] = decodeURIComponent(m[i + 1] || "");
      });
      return { handler: route.handler, params };
    }
    return null;
  }
}

module.exports = { json, error, parseQuery, readJsonBody, readRawBody, serveFile, Router };

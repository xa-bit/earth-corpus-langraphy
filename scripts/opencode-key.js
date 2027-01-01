#!/usr/bin/env node
"use strict";

/**
 * Local OpenCode Go key registry + switcher.
 *
 * There can be multiple OpenCode Go keys (they share per-workspace/weekly
 * quotas); this script keeps them in gitignored data/opencode-keys.local.json,
 * switches the active key, and syncs:
 *   - .env: OPENCODE_API_KEY
 *   - data/models.local.json: inline apiKey on OPENCODE_API_KEY / opencode-go models
 *   - OpenCode CLI auth: switches the active credential when a matching
 *     credential is present (credential IDs are recorded in the registry).
 *
 * It never prints a full key (only sha256 prefix + last 4 chars).
 *
 * Usage:
 *   node scripts/opencode-key.js list
 *   node scripts/opencode-key.js current
 *   node scripts/opencode-key.js use <label>
 *   node scripts/opencode-key.js register --label=<label> --key-file=<path> [--note=...] [--use]
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const REGISTRY = path.join(ROOT, "data", "opencode-keys.local.json");
const ENV_FILE = path.join(ROOT, ".env");
const LOCAL_MODELS = path.join(ROOT, "data", "models.local.json");
const BASE_MODELS = path.join(ROOT, "config", "models.json");
const OPENCODE_CLI = process.env.OPENCODE_CLI_PATH || "/Applications/OpenCode.app/Contents/Resources/opencode-cli";

const str = (v) => String(v == null ? "" : v).trim();
const fingerprint = (key) => crypto.createHash("sha256").update(str(key)).digest("hex").slice(0, 12);
const last4 = (key) => str(key).slice(-4);
const masked = (key) => `${fingerprint(key)}…${last4(key)} (len ${str(key).length})`;

function arg(name, fallback = "") {
  const pre = `--${name}=`;
  const hit = process.argv.find((x) => x.startsWith(pre));
  return hit ? hit.slice(pre.length) : fallback;
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJsonPrivate(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  try { fs.chmodSync(file, 0o600); } catch {}
}

function loadRegistry() {
  const r = readJson(REGISTRY, null);
  if (!r || !Array.isArray(r.keys)) return { version: 1, active: "", keys: [] };
  return r;
}
function saveRegistry(r) { writeJsonPrivate(REGISTRY, r); }
function activeEntry(r) { return r.keys.find((k) => k.label === r.active) || null; }
function validateKey(key) {
  const k = str(key);
  if (!/^oc_sk_[A-Za-z0-9_-]+$/.test(k) || k.length < 30 || k.length > 120) throw new Error("key does not look like an OpenCode key");
  return k;
}

function updateEnvFile(key) {
  let env = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, "utf8") : "";
  const line = `OPENCODE_API_KEY=${key}`;
  const re = /^OPENCODE_API_KEY=.*$/m;
  if (re.test(env)) env = env.replace(re, line);
  else env += (env.endsWith("\n") || env.length === 0 ? "" : "\n") + line + "\n";
  fs.writeFileSync(ENV_FILE, env, { encoding: "utf8", mode: 0o600 });
  try { fs.chmodSync(ENV_FILE, 0o600); } catch {}
}

function updateLocalModels(r, activeKey) {
  const local = readJson(LOCAL_MODELS, { models: {}, default: "deepseek-v4.1-flash", disabledModels: [] });
  const base = readJson(BASE_MODELS, { models: {} }).models || {};
  const knownKeys = new Set(r.keys.map((k) => k.key));
  let changed = 0;
  for (const [modelKey, entry] of Object.entries(local.models || {})) {
    if (!entry || typeof entry !== "object") continue;
    const baseEntry = base[modelKey] || {};
    const provider = entry.provider || baseEntry.provider || "";
    const env = entry.apiKeyEnv || baseEntry.apiKeyEnv || "";
    const usesOpencode = env === "OPENCODE_API_KEY" || ["opencode-go", "opencode-cli"].includes(provider) || (entry.apiKey && knownKeys.has(entry.apiKey));
    if (usesOpencode) {
      if (entry.apiKey !== activeKey) { entry.apiKey = activeKey; changed++; }
      // Avoid depending on ambient env: models.local inline key is authoritative
      // for this local profile; keeping apiKeyEnv documents where it comes from.
    }
  }
  writeJsonPrivate(LOCAL_MODELS, local);
  return { changed, defaultModel: local.default };
}

function syncOpenCodeAuth(r, activeEntryValue) {
  if (!fs.existsSync(OPENCODE_CLI)) return { ok: false, detail: "opencode-cli not found" };
  let exported = [];
  try {
    exported = JSON.parse(execFileSync(OPENCODE_CLI, ["auth", "export"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  } catch (e) { return { ok: false, detail: "auth export failed" }; }
  const match = (exported || []).find((c) => c && c.integrationID === "opencode-go" && c.value && c.value.key === activeEntryValue);
  if (!match) return { ok: false, detail: "no matching OpenCode Go credential registered in OpenCode CLI auth" };
  if (match.active) return { ok: true, detail: `already active (${match.id})` };
  try {
    execFileSync(OPENCODE_CLI, ["auth", "switch", "opencode-go", match.id], { stdio: ["ignore", "ignore", "pipe"], timeout: 20000 });
    return { ok: true, detail: `switched ${match.id}` };
  } catch (e) {
    return { ok: false, detail: `auth switch failed: ${str(e.message).slice(0, 160)}` };
  }
}

function applyActive(r, label) {
  const entry = r.keys.find((k) => k.label === label);
  if (!entry) throw new Error(`unknown key label: ${label} (have: ${r.keys.map((k) => k.label).join(", ") || "none"})`);
  r.active = entry.label;
  saveRegistry(r);
  updateEnvFile(entry.key);
  const m = updateLocalModels(r, entry.key);
  const auth = syncOpenCodeAuth(r, entry.key);
  return { label: entry.label, fingerprint: fingerprint(entry.key), modelsChanged: m.changed, defaultModel: m.defaultModel, opencodeAuth: auth };
}

function printList(r) {
  console.log(`registry: ${path.relative(ROOT, REGISTRY)}`);
  console.log(`active: ${r.active || "(none)"}`);
  for (const k of r.keys) {
    console.log(`${k.label === r.active ? "*" : " "} ${k.label}\t${masked(k.key)}\tcred=${k.opencodeCredentialId || "?"}\tnote=${k.note || ""}`);
  }
}

function main() {
  const cmd = process.argv[2] || "list";
  const r = loadRegistry();
  if (cmd === "list" || cmd === "status") { printList(r); return; }
  if (cmd === "current") {
    const a = activeEntry(r);
    if (!a) { console.log("no active key"); process.exitCode = 1; return; }
    console.log(JSON.stringify({ active: a.label, fingerprint: fingerprint(a.key), last4: last4(a.key), opencodeCredentialId: a.opencodeCredentialId || null, note: a.note || "" }, null, 2));
    return;
  }
  if (cmd === "use") {
    const label = process.argv[3];
    if (!label) throw new Error("usage: node scripts/opencode-key.js use <label>");
    console.log(JSON.stringify(applyActive(r, label), null, 2));
    return;
  }
  if (cmd === "register") {
    const label = arg("label");
    const keyFile = arg("key-file");
    if (!label || !keyFile) throw new Error("usage: node scripts/opencode-key.js register --label=<label> --key-file=<path> [--note=...] [--use]");
    const key = validateKey(fs.readFileSync(keyFile, "utf8"));
    const existing = r.keys.find((k) => k.label === label);
    if (existing) {
      if (existing.key !== key) throw new Error(`label ${label} already exists with a different key`);
    } else {
      r.keys.push({ label, key, note: arg("note"), addedAt: new Date().toISOString(), opencodeCredentialId: arg("credential-id") || null });
    }
    saveRegistry(r);
    console.log(`registered ${label}: ${masked(key)}`);
    if (process.argv.includes("--use")) console.log(JSON.stringify(applyActive(r, label), null, 2));
    return;
  }
  throw new Error(`unknown command: ${cmd} (use list|current|use|register)`);
}

try { main(); } catch (e) { console.error(`ERROR: ${e.message}`); process.exitCode = 1; }

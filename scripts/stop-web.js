#!/usr/bin/env node
"use strict";
/**
 * Stop the local Web server WITHOUT lsof.
 *
 * Why: on macOS lsof enumerates every process/open file and can block in an
 * uninterruptible kernel wait ("U" state) on a hung external volume. Then
 * `kill -9 $(lsof -ti :3000)` never even reaches kill. This script finds the
 * Node server via pgrep/ps (no filesystem-scan) and verifies the port with a
 * plain TCP connect.
 */
const { execFileSync } = require("child_process");
const net = require("net");
const path = require("path");

const arg = (name, fallback) => {
  const eq = process.argv.find((x) => x.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : fallback;
};
const port = Number(arg("port", "3000")) || 3000;
const timeoutMs = Number(arg("timeout", "4000")) || 4000;

function pids() {
  // Use ps (fast, no filesystem enumeration). Filter to actual `node` processes whose args run
  // src/start.js or src/web/server/index.js, so wrapper shells containing the pattern are not matched.
  let text = "";
  try { text = execFileSync("ps", ["-axww", "-o", "pid=,comm=,args="], { encoding: "utf8", timeout: 3000 }); } catch { return []; }
  const out = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*(\d+)\s+(\S+)\s+(.*)$/);
    if (!m) continue;
    const pid = Number(m[1]), comm = path.basename(m[2]), args = m[3];
    if (!/^node/.test(comm) || pid <= 1 || pid === process.pid) continue;
    if (/(?:^|\/)node\s+(?:.*\/)?(?:src\/start\.js|src\/web\/server\/index\.js)(?:\s|$)/.test(args)) out.push(pid);
  }
  return [...new Set(out)];
}

function portOpen(p) {
  return new Promise((resolve) => {
    const s = net.connect({ host: "127.0.0.1", port: p });
    let done = false;
    const finish = (v) => { if (!done) { done = true; try { s.destroy(); } catch {} resolve(v); } };
    s.setTimeout(800);
    s.once("connect", () => finish(true));
    s.once("timeout", () => finish(false));
    s.once("error", () => finish(false));
  });
}

function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

(async () => {
  const found = pids();
  if (!found.length) {
    const open = await portOpen(port);
    console.log(open ? `No Node server process matched, but port ${port} is still in use by another process.` : `Web server already stopped (port ${port} is free).`);
    process.exit(open ? 1 : 0);
  }
  console.log(`Stopping Web server PID(s): ${found.join(", ")}`);
  for (const pid of found) { try { process.kill(pid, "SIGTERM"); } catch {} }
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && found.some(alive)) await sleep(150);
  for (const pid of found.filter(alive)) { console.log(`PID ${pid} still alive after SIGTERM; sending SIGKILL`); try { process.kill(pid, "SIGKILL"); } catch {} }
  const hardDeadline = Date.now() + 1500;
  while (Date.now() < hardDeadline && found.some(alive)) await sleep(100);
  const stuck = found.filter(alive);
  const open = await portOpen(port);
  if (open || stuck.length) {
    console.error(`Could not fully stop: openPort=${open}, alivePIDs=${stuck.join(", ") || "none"}`);
    console.error("If a PID is in state U (uninterruptible wait), a hung mount/disk is blocking the kernel; see docs/troubleshooting-lsof-hang.md.");
    process.exit(1);
  }
  console.log(`Web server stopped; port ${port} is free.`);
})().catch((e) => { console.error(e.message || e); process.exit(1); });

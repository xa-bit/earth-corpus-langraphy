"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Minimal .env reader (KEY=VALUE, comments, optional quotes). Existing process
 * environment variables win. This keeps standalone deployments usable without
 * a runtime dotenv dependency.
 */
function loadEnvFile(file) {
  const target = file || path.resolve(__dirname, "..", "..", "..", ".env");
  if (!fs.existsSync(target)) return false;
  const lines = fs.readFileSync(target, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return true;
}

module.exports = { loadEnvFile };

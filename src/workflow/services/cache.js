"use strict";

const fs = require("fs");
const path = require("path");
const { ensureDir, hashText, readJson, writeJson, exists } = require("./store");

class LlmCache {
  constructor({ dir, force = false, enabled = true }) {
    this.dir = dir;
    this.force = force === true;
    this.enabled = enabled !== false;
    if (this.enabled) ensureDir(dir);
  }

  keyFor({ role, prompt, system, model, temperature, maxTokens, cacheSalt }) {
    return hashText(
      JSON.stringify({
        version: 1,
        role,
        system: system || "",
        prompt: String(prompt || ""),
        modelKey: model.key,
        endpoint: model.endpoint,
        modelId: model.modelId || model.modelName,
        temperature,
        maxTokens,
        cacheSalt: cacheSalt || "",
      })
    );
  }

  get(key) {
    if (!this.enabled || this.force) return null;
    const file = path.join(this.dir, `${key}.json`);
    if (!exists(file)) return null;
    const entry = readJson(file, null);
    if (!entry || typeof entry.content !== "string") return null;
    return entry;
  }

  set(key, value) {
    if (!this.enabled) return;
    const file = path.join(this.dir, `${key}.json`);
    writeJson(file, value);
  }
}

module.exports = { LlmCache };

"use strict";

const { readJson, writeJson, ensureDir } = require("./store");
const { taskTypeInfo, TASK_TYPES } = require("../engine/task-types");
const path = require("path");

const TERMINAL = new Set(["succeeded", "failed", "skipped", "blocked"]);
const NOW = () => new Date().toISOString();

class TaskStore {
  constructor(file, options = {}) {
    this.file = file;
    this.maxAttempts = Number(options.maxAttempts) || 3;
    ensureDir(path.dirname(file));
    const saved = readJson(file, null);
    this.tasks = new Map();
    if (saved && Array.isArray(saved.tasks)) {
      for (const task of saved.tasks) this.tasks.set(task.id, task);
    }
    // A process killed mid-task leaves `running`; resume treats those as pending.
    let reset = 0;
    if (options.recoverRunning !== false) {
      for (const task of this.tasks.values()) {
        if (task.status === "running") {
          task.status = "pending";
          task.recoveredFromRunning = true;
          reset++;
        }
      }
    }
    if (reset) this.save();
  }

  save() {
    writeJson(this.file, {
      schemaVersion: 1,
      updatedAt: NOW(),
      tasks: [...this.tasks.values()],
    });
  }

  has(id) {
    return this.tasks.has(id);
  }

  get(id) {
    return this.tasks.get(id);
  }

  all() {
    return [...this.tasks.values()];
  }

  add(task) {
    if (this.tasks.has(task.id)) return this.tasks.get(task.id);
    const info = taskTypeInfo(task.type);
    const record = {
      id: task.id,
      type: task.type,
      step: task.step ?? info.step,
      worker: info.worker,
      bookId: task.bookId || null,
      spaceId: task.spaceId || task.bookId || null,
      payload: task.payload || {},
      deps: Array.isArray(task.deps) ? [...new Set(task.deps)] : [],
      depPolicy: task.depPolicy || "all_success",
      status: "pending",
      attempts: 0,
      maxAttempts: Number(task.maxAttempts) || this.maxAttempts,
      createdAt: NOW(),
      updatedAt: NOW(),
      startedAt: null,
      finishedAt: null,
      error: null,
      result: null,
      notes: task.notes || null,
    };
    this.tasks.set(record.id, record);
    this.save();
    return record;
  }

  addMany(tasks) {
    const created = [];
    let changed = false;
    for (const task of tasks) {
      if (this.tasks.has(task.id)) {
        created.push(this.tasks.get(task.id));
        continue;
      }
      const info = taskTypeInfo(task.type);
      const record = {
        id: task.id,
        type: task.type,
        step: task.step ?? info.step,
        worker: info.worker,
        bookId: task.bookId || null,
        spaceId: task.spaceId || task.bookId || null,
        payload: task.payload || {},
        deps: Array.isArray(task.deps) ? [...new Set(task.deps)] : [],
        depPolicy: task.depPolicy || "all_success",
        status: "pending",
        attempts: 0,
        maxAttempts: Number(task.maxAttempts) || this.maxAttempts,
        createdAt: NOW(),
        updatedAt: NOW(),
        startedAt: null,
        finishedAt: null,
        error: null,
        result: null,
        notes: task.notes || null,
      };
      this.tasks.set(record.id, record);
      created.push(record);
      changed = true;
    }
    if (changed) this.save();
    return created;
  }

  update(id, patch) {
    const task = this.tasks.get(id);
    if (!task) throw new Error(`Task not found: ${id}`);
    Object.assign(task, patch, { updatedAt: NOW() });
    this.save();
    return task;
  }

  markRunning(id) {
    const task = this.tasks.get(id);
    if (!task) throw new Error(`Task not found: ${id}`);
    task.status = "running";
    task.attempts += 1;
    task.startedAt = NOW();
    task.finishedAt = null;
    task.updatedAt = NOW();
    task.error = null;
    this.save();
    return task;
  }

  markSucceeded(id, result) {
    const task = this.tasks.get(id);
    task.status = "succeeded";
    task.finishedAt = NOW();
    task.updatedAt = NOW();
    task.error = null;
    task.result = result || null;
    this.save();
    return task;
  }

  /**
   * Records a failure. Retryable failures return to `pending` until
   * maxAttempts, otherwise the task becomes terminal `failed`.
   */
  markFailed(id, error, options = {}) {
    const task = this.tasks.get(id);
    const message = error && error.message ? error.message : String(error);
    task.error = {
      message,
      code: error && error.code ? error.code : null,
      stage: options.stage || null,
      at: NOW(),
    };
    task.updatedAt = NOW();
    const retryable = options.retryable !== false;
    if (retryable && task.attempts < task.maxAttempts) {
      task.status = "pending";
      task.recoveredFromRunning = false;
    } else {
      task.status = "failed";
      task.finishedAt = NOW();
    }
    this.save();
    return task;
  }

  markSkipped(id, reason, result) {
    const task = this.tasks.get(id);
    task.status = "skipped";
    task.finishedAt = NOW();
    task.updatedAt = NOW();
    task.error = reason ? { message: reason, code: "SKIPPED", at: NOW() } : null;
    task.result = result || null;
    this.save();
    return task;
  }

  markBlocked(id, reason) {
    const task = this.tasks.get(id);
    task.status = "blocked";
    task.finishedAt = NOW();
    task.updatedAt = NOW();
    task.error = { message: reason || "dependency failed", code: "DEPENDENCY_FAILED", at: NOW() };
    this.save();
    return task;
  }

  isTerminal(status) {
    return TERMINAL.has(status);
  }

  /**
   * Mark pending tasks blocked when an all-success dependency is terminal but
   * not succeeded. Iterate until stable because blocking one task can block
   * transitive dependants.
   */
  resolveBlocked() {
    let changed = true;
    let count = 0;
    while (changed) {
      changed = false;
      for (const task of this.tasks.values()) {
        if (task.status !== "pending") continue;
        const depStates = task.deps.map((id) => this.tasks.get(id)?.status || "missing");
        if (depStates.some((s) => s === "missing")) {
          this.markBlocked(task.id, `missing dependency: ${task.deps.join(", ")}`);
          changed = true;
          count++;
          continue;
        }
        if (task.depPolicy === "all_success" && depStates.some((s) => this.isTerminal(s) && s !== "succeeded")) {
          this.markBlocked(task.id, `dependency did not succeed: ${task.deps.join(", ")}`);
          changed = true;
          count++;
        }
      }
    }
    return count;
  }

  nextReady(max = Infinity, predicate = () => true, options = {}) {
    this.resolveBlocked();
    const ready = [];
    const limits = options.limits || {};
    const counts = {};
    for (const task of this.tasks.values()) {
      if (task.status !== "pending") continue;
      if (!predicate(task)) continue;
      const depStates = task.deps.map((id) => this.tasks.get(id)?.status || "missing");
      if (depStates.some((s) => s === "missing")) continue;
      let ok = false;
      if (task.depPolicy === "all_success") {
        ok = depStates.every((s) => s === "succeeded");
      } else {
        // all_terminal: run when every dependency has reached any terminal state.
        ok = depStates.every((s) => this.isTerminal(s));
      }
      if (!ok) continue;
      const limitKey = options.limitKey ? options.limitKey(task) : task.worker;
      const limit = Number(limits[limitKey]) || 0;
      if (limit > 0 && (counts[limitKey] || 0) >= limit) continue;
      ready.push(task);
      if (limit > 0) counts[limitKey] = (counts[limitKey] || 0) + 1;
      if (ready.length >= max) break;
    }
    return ready;
  }

  hasOpenTasks(predicate = () => true) {
    for (const task of this.tasks.values()) {
      if (!predicate(task)) continue;
      if (task.status === "pending" || task.status === "running") return true;
    }
    return false;
  }

  descendants(ids) {
    const start = new Set(ids);
    const children = new Map();
    for (const task of this.tasks.values()) {
      for (const dep of task.deps) {
        if (!children.has(dep)) children.set(dep, []);
        children.get(dep).push(task.id);
      }
    }
    const out = new Set();
    const stack = [...start];
    while (stack.length) {
      const id = stack.pop();
      for (const child of children.get(id) || []) {
        if (!out.has(child)) {
          out.add(child);
          stack.push(child);
        }
      }
    }
    return out;
  }

  resetTasks(ids, options = {}) {
    const all = new Set(ids);
    if (options.includeDescendants !== false) {
      for (const id of this.descendants([...all])) all.add(id);
    }
    let changed = 0;
    for (const id of all) {
      const task = this.tasks.get(id);
      if (!task) continue;
      if (options.onlyTerminal && !this.isTerminal(task.status) && task.status !== "running") continue;
      task.status = "pending";
      task.attempts = 0;
      task.startedAt = null;
      task.finishedAt = null;
      task.error = null;
      task.result = null;
      task.updatedAt = NOW();
      changed++;
    }
    if (changed) this.save();
    return [...all].filter((id) => this.tasks.has(id));
  }

  resetRetryable() {
    let count = 0;
    for (const task of this.tasks.values()) {
      if (task.status === "failed" || task.status === "blocked") {
        task.status = "pending";
        task.attempts = 0;
        task.error = null;
        task.result = null;
        task.updatedAt = NOW();
        count++;
      }
    }
    if (count) this.save();
    return count;
  }

  summary() {
    const byStatus = {};
    const byType = {};
    const byStep = {};
    let retries = 0;
    let errors = 0;
    for (const task of this.tasks.values()) {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1;
      byType[task.type] = (byType[task.type] || 0) + 1;
      byStep[String(task.step)] = (byStep[String(task.step)] || 0) + 1;
      retries += Math.max(0, (task.attempts || 0) - 1);
      if (task.error) errors++;
    }
    return {
      total: this.tasks.size,
      byStatus,
      byType,
      byStep,
      retries,
      errors,
      open: this.hasOpenTasks(),
    };
  }

  find(predicate) {
    return [...this.tasks.values()].filter(predicate);
  }

  tasksOfType(type) {
    return this.find((t) => t.type === type);
  }

  deleteTasks(ids) {
    let removed = 0;
    for (const id of ids) {
      if (this.tasks.delete(id)) removed++;
    }
    if (removed) this.save();
    return removed;
  }
}

module.exports = { TaskStore, TASK_TYPES, TERMINAL };

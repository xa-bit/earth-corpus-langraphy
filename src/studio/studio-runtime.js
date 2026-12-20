"use strict";

const fs = require("fs");
const path = require("path");
const {
  createRunSession,
  finalizeStudioSession,
  failRunSession,
} = require("../workflow/engine/engine");
const {
  STUDIO_REQUEST_FILE,
  requestFromState,
  requestFromFile,
  writeRequestFile,
  runOptionsFromRequest,
} = require("./studio-input");
const { readRunState, isInterruptedRunState } = require("./studio-config");

class StudioRuntimeManager {
  constructor() {
    this.runtimes = new Map();
    this.creationLock = Promise.resolve();
  }

  runDir(outputRoot, runId) {
    return path.join(path.resolve(outputRoot), ".langgraphy", "runs", String(runId));
  }

  activeRuns() {
    return [...this.runtimes.values()].map((runtime) => ({
      runtimeKey: runtime.runtimeKey,
      runId: runtime.ctx.runId,
      threadId: runtime.threadId,
      outputRoot: runtime.ctx.outputRoot,
      rehydrated: runtime.rehydrated,
    }));
  }

  cleanupThread(threadId) {
    if (!threadId) return;
    for (const runtime of [...this.runtimes.values()]) {
      if (runtime.threadId !== threadId) continue;
      if (runtime.finalizing) {
        this.release(runtime);
        continue;
      }
      this.onAbort(runtime);
    }
  }

  findActive({ runtimeKeyHint, runIdHint, threadId }) {
    if (runtimeKeyHint) {
      const runtime = this.runtimes.get(runtimeKeyHint);
      if (runtime) {
        if (threadId && runtime.threadId && runtime.threadId !== threadId) {
          throw new Error(
            `Studio runtime ${runtimeKeyHint} belongs to thread ${runtime.threadId}, not ${threadId}.`
          );
        }
        return runtime;
      }
    }
    if (runIdHint) {
      for (const runtime of this.runtimes.values()) {
        if (runtime.ctx.runId !== runIdHint) continue;
        if (threadId && runtime.threadId && runtime.threadId !== threadId) {
          throw new Error(
            `Run ${runIdHint} is already active in Studio thread ${runtime.threadId}; use a different runId or wait for it to finish.`
          );
        }
        return runtime;
      }
    }
    if (threadId) {
      for (const runtime of this.runtimes.values()) {
        if (runtime.threadId !== threadId) continue;
        if (runIdHint && runtime.ctx.runId !== runIdHint) {
          throw new Error(
            `Studio thread ${threadId} already has an active run ${runtime.ctx.runId}; wait for it to finish or use a new thread.`
          );
        }
        return runtime;
      }
    }
    return null;
  }

  async withCreationLock(fn) {
    const previous = this.creationLock;
    let release;
    this.creationLock = new Promise((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  async getRuntime(state = {}, config = {}, context = {}) {
    const configurable = (config && config.configurable) || {};
    const payload = context.payload || {};
    const threadId = String(configurable.thread_id || state.threadId || payload.threadId || "");
    const runtimeKeyHint = String(state.runtimeKey || payload.runtimeKey || "");
    const runIdHint = String(state.runId || payload.runId || "");
    const outputRootHint = String(state.outputRoot || payload.outputRoot || "");

    const found = this.findActive({ runtimeKeyHint, runIdHint, threadId });
    if (found) return found;

    return this.withCreationLock(async () => {
      const again = this.findActive({ runtimeKeyHint, runIdHint, threadId });
      if (again) return again;
      return this.createFromContext({
        state,
        config,
        context,
        threadId,
        runtimeKeyHint,
        runIdHint,
        outputRootHint,
      });
    });
  }

  async createFromContext({
    state,
    config,
    context,
    threadId,
    runtimeKeyHint,
    runIdHint,
    outputRootHint,
  }) {
    const node = context.node || "coordinator";
    const configurable = (config && config.configurable) || {};
    // The Agent Server can expose an explicit checkpoint id, while the LangGraph
    // runtime marks an actual time-travel/resume run with __pregel_resuming.
    // Internal __pregel_checkpoint_id identifies the current step and is present
    // on new runs too, so it must not be used here.
    const checkpointResume = Boolean(configurable.checkpoint_id || configurable.__pregel_resuming);
    const signal = config && config.signal;
    const runDir = runIdHint && outputRootHint ? this.runDir(outputRootHint, runIdHint) : null;
    const persistedRequest = runDir ? requestFromFile(runDir) : null;
    let request;
    let rehydrate;
    let runtimeKey;
    let source;

    if (node === "worker") {
      if (!persistedRequest) {
        throw new Error(
          `Studio worker rehydration failed: missing ${STUDIO_REQUEST_FILE} for run ${runIdHint || "(unknown)"} under ${outputRootHint || "(unknown output root)"}.`
        );
      }
      request = persistedRequest;
      rehydrate = true;
      runtimeKey = runtimeKeyHint || this.keyFor(threadId, runIdHint);
      source = "worker-rehydrate";
    } else if (node === "finalize") {
      let stateRequest = null;
      try {
        stateRequest = requestFromState(state);
      } catch {
        stateRequest = null;
      }
      request = stateRequest || persistedRequest;
      if (!request) {
        throw new Error(`Studio finalize rehydration failed: no checkpoint request or ${STUDIO_REQUEST_FILE} is available.`);
      }
      rehydrate = true;
      runtimeKey = runtimeKeyHint || this.keyFor(threadId, runIdHint || request.runId);
      source = "finalize-rehydrate";
    } else {
      const runState = readRunState(outputRootHint, runIdHint);
      rehydrate = checkpointResume || isInterruptedRunState(runState);
      if (rehydrate) {
        let stateRequest = null;
        try {
          stateRequest = requestFromState(state);
        } catch {
          stateRequest = null;
        }
        request = stateRequest || persistedRequest;
        if (!request) {
          throw new Error(`Studio run rehydration failed: no checkpoint request or ${STUDIO_REQUEST_FILE} is available.`);
        }
      } else {
        request = requestFromState(state);
      }
      runtimeKey = rehydrate
        ? runtimeKeyHint || this.keyFor(threadId, runIdHint || request.runId)
        : undefined;
      source = rehydrate ? "coordinator-rehydrate" : "new";
    }

    return this.createRuntime({
      request,
      threadId,
      runtimeKey,
      signal,
      rehydrate,
      source,
    });
  }

  keyFor(threadId, runId) {
    return `studio:${threadId || "local"}:${runId || "pending"}`;
  }

  async createRuntime({ request, threadId, runtimeKey, signal, rehydrate, source }) {
    const { userConfig, cliOptions } = runOptionsFromRequest(request);
    if (signal && signal.aborted) {
      throw new Error("Studio run was aborted before workflow initialization.");
    }
    const session = await createRunSession({
      cliOptions,
      userConfig,
      quiet: true,
      modeHint: request.mode,
      rehydrate,
      allowSameProcessLock: rehydrate,
      writeManifest: !rehydrate,
      emitRunEvent: !rehydrate,
      clearControl: !rehydrate,
    });
    if (session.inspectResult) {
      session.releaseLock();
      throw new Error("Studio does not run inspect mode inside the scheduler graph. Use the CLI/Web inspect command.");
    }
    const resolvedRuntimeKey =
      runtimeKey || `studio:${threadId || "local"}:${session.ctx.runId}:${session.invocationId}`;
    const requestFile = path.join(session.ctx.runDir, STUDIO_REQUEST_FILE);
    if (!rehydrate || !fs.existsSync(requestFile)) {
      writeRequestFile(session.ctx.runDir, request);
    }

    const runtime = {
      runtimeKey: resolvedRuntimeKey,
      threadId: String(threadId || ""),
      session,
      ctx: session.ctx,
      scope: session.scope,
      request,
      rehydrated: rehydrate,
      source,
      active: true,
      released: false,
      aborted: false,
      finalizing: false,
      signal: null,
      abortListener: null,
      finalize: async () => {
        runtime.finalizing = true;
        try {
          const result = await finalizeStudioSession(session);
          return result.snapshot;
        } finally {
          this.release(runtime);
        }
      },
      fail: async (error) => {
        try {
          return failRunSession(session.ctx, error);
        } finally {
          this.release(runtime);
        }
      },
      release: () => this.release(runtime),
    };

    if (signal) {
      runtime.signal = signal;
      runtime.abortListener = () => this.onAbort(runtime);
      signal.addEventListener("abort", runtime.abortListener, { once: true });
      if (signal.aborted) {
        this.onAbort(runtime);
        throw new Error("Studio run was aborted during workflow initialization.");
      }
    }

    const existing = this.findActive({
      runtimeKeyHint: resolvedRuntimeKey,
      runIdHint: runtime.ctx.runId,
      threadId: runtime.threadId,
    });
    if (existing && existing !== runtime) {
      this.release(runtime);
      throw new Error(
        `Run ${runtime.ctx.runId} is already active in Studio thread ${existing.threadId}; refusing duplicate runtime.`
      );
    }
    this.runtimes.set(resolvedRuntimeKey, runtime);
    return runtime;
  }

  onAbort(runtime) {
    if (!runtime || runtime.released || runtime.aborted) return;
    runtime.aborted = true;
    if (runtime.finalizing) {
      this.release(runtime);
      return;
    }
    try {
      const snapshot = runtime.ctx.buildStateSnapshot("running");
      runtime.ctx.persistRunState(snapshot, {
        status: "paused",
        control: "interrupted",
        interruption: "studio-cancel",
      });
      runtime.ctx.events?.emit({
        type: "run.paused",
        runId: runtime.ctx.runId,
        status: "paused",
        control: "interrupted",
      });
    } catch {
      /* best effort: the Studio run itself was cancelled */
    }
    this.release(runtime);
  }

  release(runtime) {
    if (!runtime || runtime.released) return;
    runtime.released = true;
    runtime.active = false;
    if (runtime.signal && runtime.abortListener) {
      try {
        runtime.signal.removeEventListener("abort", runtime.abortListener);
      } catch {
        /* ignore */
      }
    }
    if (this.runtimes.get(runtime.runtimeKey) === runtime) {
      this.runtimes.delete(runtime.runtimeKey);
    }
    try {
      runtime.session.releaseLock();
    } catch {
      /* release is idempotent best effort */
    }
  }
}

module.exports = { StudioRuntimeManager };

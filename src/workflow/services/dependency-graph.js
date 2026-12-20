"use strict";

const { NODE_SPECS } = require("../engine/workflow-graph");
const { TASK_TYPES } = require("../engine/task-types");

const TERMINAL = new Set(["succeeded", "failed", "skipped", "blocked"]);

function cleanFilter(value) {
  return value === undefined || value === null || value === "" ? null : String(value);
}

function stepValue(task) {
  const info = TASK_TYPES[task.type] || {};
  const value = Number(task.step ?? info.step);
  return Number.isFinite(value) ? value : null;
}

function payloadValue(payload, key) {
  const value = payload && typeof payload === "object" ? payload[key] : null;
  return value === undefined || value === null || value === "" ? null : String(value);
}

function baseNode(task) {
  const spec = NODE_SPECS[task.type] || {};
  const info = TASK_TYPES[task.type] || {};
  const payload = task.payload && typeof task.payload === "object" ? task.payload : {};
  const questionId = payloadValue(payload, "questionId");
  const chunkId = payloadValue(payload, "chunkId");
  const pairId = payloadValue(payload, "pairId");
  const crossKnowledgeId = payloadValue(payload, "crossKnowledgeId");
  const bookId = payloadValue(payload, "bookId") || task.bookId || null;
  const spaceId = task.spaceId || task.bookId || bookId || null;
  return {
    id: task.id,
    type: task.type,
    typeLabel: spec.label || task.type,
    label: spec.label || task.type,
    description: spec.description || "",
    step: stepValue(task),
    worker: task.worker || info.worker || null,
    bookId,
    spaceId,
    status: task.status || "pending",
    attempts: Number(task.attempts) || 0,
    maxAttempts: Number(task.maxAttempts) || 0,
    depPolicy: task.depPolicy || "all_success",
    payload,
    scope: questionId || chunkId || pairId || crossKnowledgeId || bookId || task.spaceId || task.id,
    questionId,
    questionType: payloadValue(payload, "questionType"),
    chunkId,
    pairId,
    crossKnowledgeId,
    deps: Array.isArray(task.deps) ? [...new Set(task.deps)] : [],
    error: task.error
      ? typeof task.error === "string"
        ? task.error
        : task.error.message || null
      : null,
    errorCode: task.error && task.error.code ? task.error.code : null,
    createdAt: task.createdAt || null,
    updatedAt: task.updatedAt || null,
    startedAt: task.startedAt || null,
    finishedAt: task.finishedAt || null,
    context: false,
    selected: false,
    missing: false,
  };
}

function missingNode(id) {
  return {
    id,
    type: "missing",
    typeLabel: "Missing dependency",
    label: "Missing dependency",
    description: "This dependency ID is referenced by a task but is not present in tasks.json.",
    step: null,
    worker: null,
    bookId: null,
    spaceId: null,
    status: "missing",
    attempts: 0,
    maxAttempts: 0,
    depPolicy: null,
    payload: {},
    scope: id,
    questionId: null,
    questionType: null,
    chunkId: null,
    pairId: null,
    crossKnowledgeId: null,
    deps: [],
    error: null,
    errorCode: null,
    createdAt: null,
    updatedAt: null,
    startedAt: null,
    finishedAt: null,
    context: true,
    selected: false,
    missing: true,
  };
}

function waitingInfo(task, tasksById) {
  const deps = Array.isArray(task.deps) ? task.deps : [];
  const states = deps.map((id) => ({
    id,
    status: tasksById.has(id) ? tasksById.get(id).status || "pending" : "missing",
  }));
  const missing = states.filter((s) => s.status === "missing").map((s) => s.id);
  const waiting = states
    .filter((s) => s.status !== "missing" && !TERMINAL.has(s.status))
    .map((s) => s.id);
  const terminalFailure = states
    .filter((s) => TERMINAL.has(s.status) && s.status !== "succeeded")
    .map((s) => s.id);
  if (task.status === "pending") {
    if (task.depPolicy === "all_terminal") {
      return { waitingOn: waiting, blockedBy: missing };
    }
    return {
      waitingOn: waiting,
      blockedBy: [...new Set([...missing, ...terminalFailure])],
    };
  }
  if (task.status === "blocked") {
    return {
      waitingOn: waiting,
      blockedBy: [...new Set([...missing, ...terminalFailure])],
    };
  }
  return { waitingOn: [], blockedBy: [] };
}

function computeDepths(nodes, edges) {
  const ids = new Set(nodes.map((node) => node.id));
  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) continue;
    indegree.set(edge.to, indegree.get(edge.to) + 1);
    outgoing.get(edge.from).push(edge.to);
  }
  const depth = new Map(nodes.map((node) => [node.id, 0]));
  const parent = new Map();
  const queue = nodes.filter((node) => indegree.get(node.id) === 0).map((node) => node.id);
  const seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    seen.add(id);
    const nextDepth = (depth.get(id) || 0) + 1;
    for (const next of outgoing.get(id) || []) {
      if (nextDepth > (depth.get(next) || 0)) {
        depth.set(next, nextDepth);
        parent.set(next, id);
      }
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  const cyclic = nodes.filter((node) => !seen.has(node.id)).map((node) => node.id);
  if (cyclic.length) {
    for (const id of cyclic) {
      const node = nodes.find((item) => item.id === id);
      depth.set(id, Math.max(depth.get(id) || 0, Number(node && node.step) || 0));
    }
  }
  let end = null;
  for (const node of nodes) {
    if (end === null || (depth.get(node.id) || 0) > (depth.get(end) || 0)) end = node.id;
  }
  const longestPath = [];
  const walked = new Set();
  let current = end;
  while (current && !walked.has(current)) {
    walked.add(current);
    longestPath.push(current);
    current = parent.get(current);
  }
  longestPath.reverse();
  return { depth, longestPath, cyclic };
}

function projectRuntimeDependencyGraph(tasks, options = {}) {
  const tasksById = new Map();
  for (const task of Array.isArray(tasks) ? tasks : []) {
    if (task && task.id) tasksById.set(task.id, task);
  }
  const allNodes = new Map();
  for (const task of tasksById.values()) allNodes.set(task.id, baseNode(task));

  const filters = {
    spaceId: cleanFilter(options.spaceId),
    bookId: cleanFilter(options.bookId),
    step: cleanFilter(options.step),
    type: cleanFilter(options.type),
    status: cleanFilter(options.status),
  };
  const hasFilters = Object.values(filters).some((value) => value !== null);
  const includeContext = options.includeContext !== false;
  const selected = new Set();
  for (const node of allNodes.values()) {
    if (filters.spaceId !== null && String(node.spaceId) !== filters.spaceId) continue;
    if (filters.bookId !== null && String(node.bookId) !== filters.bookId) continue;
    if (filters.step !== null && Number(node.step) !== Number(filters.step)) continue;
    if (filters.type !== null && node.type !== filters.type) continue;
    if (filters.status !== null && node.status !== filters.status) continue;
    selected.add(node.id);
  }

  const included = new Set(selected);
  const missingIds = new Set();
  for (const id of selected) {
    const task = tasksById.get(id);
    for (const dep of task.deps || []) {
      if (tasksById.has(dep)) {
        if (includeContext) included.add(dep);
      } else {
        missingIds.add(dep);
      }
    }
  }

  const nodes = [];
  const nodeById = new Map();
  for (const id of included) {
    const node = { ...allNodes.get(id) };
    node.selected = selected.has(id);
    node.context = !node.selected;
    const task = tasksById.get(id);
    Object.assign(node, waitingInfo(task, tasksById));
    node.dependencyCount = node.deps.length;
    node.dependentCount = 0;
    node.externalDeps = node.deps.filter((dep) => !included.has(dep));
    nodes.push(node);
    nodeById.set(id, node);
  }
  for (const id of missingIds) {
    if (nodeById.has(id)) continue;
    const node = missingNode(id);
    nodes.push(node);
    nodeById.set(id, node);
  }

  const edges = [];
  for (const node of nodes) {
    if (node.missing) continue;
    const task = tasksById.get(node.id);
    for (const dep of node.deps) {
      if (!nodeById.has(dep)) continue;
      const from = nodeById.get(dep);
      edges.push({
        id: `dep:${dep}->${node.id}`,
        from: dep,
        to: node.id,
        fromType: from.type,
        toType: node.type,
        kind: node.depPolicy === "all_terminal" ? "wait" : "dependency",
        depPolicy: node.depPolicy,
        label: `${from.typeLabel || from.type} → ${node.typeLabel || node.type}`,
        condition: node.depPolicy === "all_terminal" ? "all_terminal" : null,
        unresolved: Boolean(from.missing),
        fromContext: Boolean(from.context),
        toContext: Boolean(node.context),
      });
    }
  }
  for (const edge of edges) {
    const from = nodeById.get(edge.from);
    if (from) from.dependentCount += 1;
  }
  const { depth, longestPath, cyclic } = computeDepths(nodes, edges);
  const critical = new Set(longestPath);
  for (const node of nodes) {
    node.depth = depth.get(node.id) || 0;
    node.critical = critical.has(node.id);
  }
  nodes.sort(
    (a, b) =>
      a.depth - b.depth ||
      Number(a.step ?? 0) - Number(b.step ?? 0) ||
      String(a.type).localeCompare(String(b.type)) ||
      String(a.id).localeCompare(String(b.id))
  );

  const byStatus = {};
  const byType = {};
  const byStep = {};
  for (const node of nodes) {
    byStatus[node.status] = (byStatus[node.status] || 0) + 1;
    byType[node.type] = (byType[node.type] || 0) + 1;
    const stepKey = node.step === null || node.step === undefined ? "unknown" : String(node.step);
    byStep[stepKey] = (byStep[stepKey] || 0) + 1;
  }
  const facets = {
    spaces: [...new Set([...allNodes.values()].map((node) => node.spaceId).filter(Boolean))].sort(),
    books: [...new Set([...allNodes.values()].map((node) => node.bookId).filter(Boolean))].sort(),
    steps: [...new Set([...allNodes.values()].map((node) => node.step).filter((value) => value !== null))].sort(
      (a, b) => a - b
    ),
    types: [...new Set([...allNodes.values()].map((node) => node.type))].sort(),
    statuses: [...new Set([...allNodes.values()].map((node) => node.status))].sort(),
  };
  return {
    schemaVersion: 1,
    runId: options.runId || null,
    generatedAt: new Date().toISOString(),
    nodes,
    edges,
    summary: {
      totalTasks: tasksById.size,
      selectedTasks: selected.size,
      includedTasks: nodes.length,
      contextTasks: nodes.filter((node) => node.context).length,
      missingTasks: nodes.filter((node) => node.missing).length,
      edges: edges.length,
      unresolvedEdges: edges.filter((edge) => edge.unresolved).length,
      maxDepth: nodes.reduce((max, node) => Math.max(max, node.depth || 0), 0),
      longestPath,
      cyclic: cyclic.length > 0,
      byStatus,
      byType,
      byStep,
    },
    facets,
    filters: { ...filters, includeContext },
    filtersApplied: hasFilters,
  };
}

module.exports = { projectRuntimeDependencyGraph };

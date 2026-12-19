"use strict";

const {
  STAGES,
  getStageById,
  getStageRange,
} = require("../../config/pipeline");
const { buildSequentialGraph } = require("./graph-builder");

function buildStageGraph(context, { from, to }) {
  const stageIds = getStageRange(from, to);
  return {
    graph: buildSequentialGraph(context, stageIds),
    stageIds,
    from,
    to,
  };
}

function buildNodeGraph(context, { node }) {
  const stage = getStageById(node);
  const stageIds = [stage.id];
  return {
    graph: buildSequentialGraph(context, stageIds),
    stageIds,
    from: stage.id,
    to: stage.id,
  };
}

function mermaidFor(stageIds) {
  const nodes = stageIds.map((id) => {
    const stage = getStageById(id);
    const label = `${stage.order}. ${stage.id}<br/>${stage.title}<br/>${stage.project}`;
    return `    ${stage.node.replace(/[^A-Za-z0-9_]/g, "_")}["${label}"]`;
  });
  const edges = [];
  edges.push(`    START([START]) --> ${getStageById(stageIds[0]).node.replace(/[^A-Za-z0-9_]/g, "_")}`);
  for (let i = 0; i < stageIds.length - 1; i++) {
    const from = getStageById(stageIds[i]).node.replace(/[^A-Za-z0-9_]/g, "_");
    const to = getStageById(stageIds[i + 1]).node.replace(/[^A-Za-z0-9_]/g, "_");
    edges.push(`    ${from} --> ${to}`);
  }
  edges.push(
    `    ${getStageById(stageIds[stageIds.length - 1]).node.replace(/[^A-Za-z0-9_]/g, "_")} --> END([END])`
  );
  return ["flowchart TD", ...nodes, ...edges].join("\n");
}

function describePipeline(stageIds) {
  return {
    framework: "LangGraph.js",
    mode: "linear six-stage pipeline",
    stages: stageIds.map((id) => {
      const stage = getStageById(id);
      return {
        order: stage.order,
        id: stage.id,
        node: stage.node,
        title: stage.title,
        project: stage.project,
        adapter: stage.adapter,
        inputs: stage.inputs,
        requiredInputs: stage.requiredInputs,
        optionalInputs: stage.optionalInputs,
        outputs: stage.outputs,
        dir: stage.dir,
        description: stage.description,
      };
    }),
    edges: [
      ...stageIds.map((id) => `START -> ${id}`).slice(0, 1),
      ...stageIds.slice(0, -1).map((id, i) => `${id} -> ${stageIds[i + 1]}`),
      `${stageIds[stageIds.length - 1]} -> END`,
    ],
    mermaid: mermaidFor(stageIds),
  };
}

module.exports = {
  buildStageGraph,
  buildNodeGraph,
  mermaidFor,
  describePipeline,
};

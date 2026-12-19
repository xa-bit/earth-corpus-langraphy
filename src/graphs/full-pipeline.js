"use strict";

const { getStageIds } = require("../../config/pipeline");
const { buildSequentialGraph } = require("./graph-builder");

function buildFullPipeline(context) {
  const stageIds = getStageIds();
  return {
    graph: buildSequentialGraph(context, stageIds),
    stageIds,
    from: stageIds[0],
    to: stageIds[stageIds.length - 1],
  };
}

module.exports = { buildFullPipeline };

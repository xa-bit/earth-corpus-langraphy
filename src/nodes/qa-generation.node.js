"use strict";

const { createStageNode } = require("./stage-node");
const { createQFactualAdapter } = require("../adapters/q-factual.adapter");

function createQaGenerationNode(context) {
  return createStageNode({
    stageId: "qa-generation",
    adapterFactory: createQFactualAdapter,
    context,
  });
}

module.exports = { createQaGenerationNode };

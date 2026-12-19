"use strict";

const { createStageNode } = require("./stage-node");
const { createQaAdapter } = require("../adapters/qa.adapter");

function createAnswerGenerationNode(context) {
  return createStageNode({
    stageId: "answer-generation",
    adapterFactory: createQaAdapter,
    context,
  });
}

module.exports = { createAnswerGenerationNode };

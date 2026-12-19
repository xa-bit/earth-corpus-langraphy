"use strict";

const { createStageNode } = require("./stage-node");
const { createQaThinkingAdapter } = require("../adapters/qa-thinking.adapter");

function createQaThinkingNode(context) {
  return createStageNode({
    stageId: "qa-thinking",
    adapterFactory: createQaThinkingAdapter,
    context,
  });
}

module.exports = { createQaThinkingNode };

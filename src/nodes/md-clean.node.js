"use strict";

const { createStageNode } = require("./stage-node");
const { createMdCleanAdapter } = require("../adapters/md-clean.adapter");

function createMdCleanNode(context) {
  return createStageNode({
    stageId: "md-clean",
    adapterFactory: createMdCleanAdapter,
    context,
  });
}

module.exports = { createMdCleanNode };

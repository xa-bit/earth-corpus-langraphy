"use strict";

const { createStageNode } = require("./stage-node");
const { createMdChunksAdapter } = require("../adapters/md-chunks.adapter");

function createMdChunksNode(context) {
  return createStageNode({
    stageId: "md-chunks",
    adapterFactory: createMdChunksAdapter,
    context,
  });
}

module.exports = { createMdChunksNode };

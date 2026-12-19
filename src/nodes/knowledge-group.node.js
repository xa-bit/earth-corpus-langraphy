"use strict";

const { createStageNode } = require("./stage-node");
const { createKnowledgeGroupAdapter } = require("../adapters/knowledge-group.adapter");

function createKnowledgeGroupNode(context) {
  return createStageNode({
    stageId: "knowledge-group",
    adapterFactory: createKnowledgeGroupAdapter,
    context,
  });
}

module.exports = { createKnowledgeGroupNode };

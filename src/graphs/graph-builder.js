"use strict";

const { StateGraph, START, END, MemorySaver } = require("@langchain/langgraph");
const { WorkflowState } = require("../state/workflow-state");
const { getStageById } = require("../../config/pipeline");
const { createMdCleanNode } = require("../nodes/md-clean.node");
const { createMdChunksNode } = require("../nodes/md-chunks.node");
const { createKnowledgeGroupNode } = require("../nodes/knowledge-group.node");
const { createQaGenerationNode } = require("../nodes/qa-generation.node");
const { createAnswerGenerationNode } = require("../nodes/answer-generation.node");
const { createQaThinkingNode } = require("../nodes/qa-thinking.node");

const NODE_FACTORIES = {
  "md-clean": createMdCleanNode,
  "md-chunks": createMdChunksNode,
  "knowledge-group": createKnowledgeGroupNode,
  "qa-generation": createQaGenerationNode,
  "answer-generation": createAnswerGenerationNode,
  "qa-thinking": createQaThinkingNode,
};

/**
 * Build a linear LangGraph chain for the selected stage ids. Every selected
 * stage is still a real LangGraph node; subset execution is implemented by
 * compiling a smaller graph rather than by skipping inside one graph.
 */
function buildSequentialGraph(context, stageIds) {
  const graph = new StateGraph(WorkflowState);
  for (const stageId of stageIds) {
    const factory = NODE_FACTORIES[stageId];
    if (!factory) throw new Error(`No LangGraph node factory registered for stage: ${stageId}`);
    graph.addNode(getStageById(stageId).node, factory(context));
  }
  graph.addEdge(START, getStageById(stageIds[0]).node);
  for (let i = 0; i < stageIds.length - 1; i++) {
    graph.addEdge(getStageById(stageIds[i]).node, getStageById(stageIds[i + 1]).node);
  }
  graph.addEdge(getStageById(stageIds[stageIds.length - 1]).node, END);
  return graph.compile({ checkpointer: new MemorySaver() });
}

module.exports = { buildSequentialGraph, NODE_FACTORIES };

"use strict";

/**
 * Task types are the unit of execution inside the LangGraph scheduler.
 * `step` maps a task to the human-facing workflow step; `worker` selects the
 * LangGraph worker node that executes it.
 */
const TASK_TYPES = {
  cleanBook: { step: 1, worker: "prepWorker" },
  chunkBook: { step: 2, worker: "prepWorker" },
  titleBook: { step: 3, worker: "prepWorker" },
  frameworkBook: { step: 3, worker: "knowledgeWorker" },
  pairInit: { step: 5, worker: "prepWorker" },

  logicChunk: { step: 4, worker: "knowledgeWorker" },
  segmentChainsChunk: { step: 4, worker: "knowledgeWorker" },
  questionFamilyChunk: { step: 4, worker: "questionWorker" },
  segmentCounterexampleChunk: { step: 4, worker: "questionWorker" },
  knowledgeChunk: { step: 4, worker: "knowledgeWorker" },
  questionChunk: { step: 4, worker: "questionWorker" },
  basicDedupBook: { step: 4, worker: "questionWorker" },

  pairScreen: { step: 5, worker: "crossWorker" },
  pairRelation: { step: 5, worker: "crossWorker" },
  crossSynthesis: { step: 5, worker: "crossWorker" },
  crossQuestion: { step: 5, worker: "crossWorker" },

  classifyQuestion: { step: 6, worker: "qaWorker" },
  answerQuestion: { step: 7, worker: "qaWorker" },
  thinkingQuestion: { step: 8, worker: "qaWorker" },
  finalStatsQuestion: { step: 10, worker: "qaWorker" },
  finalFamily: { step: 10, worker: "qaWorker" },
};

const TASK_IDS = {
  cleanBook: (bookId) => `clean:${bookId}`,
  chunkBook: (bookId) => `chunk:${bookId}`,
  titleBook: (bookId) => `title:${bookId}`,
  frameworkBook: (bookId) => `framework:${bookId}`,
  pairInit: () => "pairInit",
  logicChunk: (chunkId) => `logic:${chunkId}`,
  segmentChainsChunk: (chunkId) => `segmentChains:${chunkId}`,
  questionFamilyChunk: (chunkId) => `questionFamily:${chunkId}`,
  segmentCounterexampleChunk: (chunkId) => `segmentCounterexample:${chunkId}`,
  knowledgeChunk: (chunkId) => `knowledge:${chunkId}`,
  questionChunk: (chunkId) => `question:${chunkId}`,
  basicDedupBook: (bookId) => `basicDedup:${bookId}`,
  pairScreen: (pairId) => `pairScreen:${pairId}`,
  pairRelation: (pairId) => `pairRelation:${pairId}`,
  crossSynthesis: (pairId) => `crossSynthesis:${pairId}`,
  crossQuestion: (crossKnowledgeId) => `crossQuestion:${crossKnowledgeId}`,
  classifyQuestion: (questionId) => `classify:${questionId}`,
  answerQuestion: (questionId) => `answer:${questionId}`,
  thinkingQuestion: (questionId) => `thinking:${questionId}`,
  finalStatsQuestion: (questionId) => `finalStats:${questionId}`,
  finalFamily: (familyId) => `finalFamily:${familyId}`,
};

function taskTypeInfo(type) {
  const info = TASK_TYPES[type];
  if (!info) throw new Error(`Unknown task type: ${type}`);
  return { type, ...info };
}

module.exports = { TASK_TYPES, TASK_IDS, taskTypeInfo };

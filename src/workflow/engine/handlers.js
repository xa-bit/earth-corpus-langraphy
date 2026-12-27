"use strict";

const prep = require("../stages/prep");
const knowledge = require("../stages/knowledge");
const questions = require("../stages/questions");
const cross = require("../stages/cross");
const qa = require("../stages/qa");
const logicFirst = require("../stages/logic-first");
const segmentAssessment = require("../stages/segment-assessment");

const HANDLERS = {
  cleanBook: prep.cleanBook,
  chunkBook: prep.chunkBook,
  titleBook: prep.titleBook,
  frameworkBook: logicFirst.frameworkBook,
  pairInit: prep.pairInit,
  logicChunk: logicFirst.logicChunk,
  segmentChainsChunk: segmentAssessment.segmentChainsChunk,
  questionFamilyChunk: logicFirst.questionFamilyChunk,
  segmentCounterexampleChunk: segmentAssessment.segmentCounterexampleChunk,
  knowledgeChunk: knowledge.knowledgeChunk,
  questionChunk: questions.questionChunk,
  basicDedupBook: questions.basicDedupBook,
  pairScreen: cross.pairScreen,
  pairRelation: cross.pairRelation,
  crossSynthesis: cross.crossSynthesis,
  crossQuestion: cross.crossQuestion,
  classifyQuestion: qa.classifyQuestion,
  answerQuestion: qa.answerQuestion,
  thinkingQuestion: qa.thinkingQuestion,
  finalStatsQuestion: qa.finalStatsQuestion,
  finalFamily: logicFirst.finalFamily,
};

module.exports = { HANDLERS };

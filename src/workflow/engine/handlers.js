"use strict";

const prep = require("../stages/prep");
const knowledge = require("../stages/knowledge");
const questions = require("../stages/questions");
const cross = require("../stages/cross");
const qa = require("../stages/qa");

const HANDLERS = {
  cleanBook: prep.cleanBook,
  chunkBook: prep.chunkBook,
  titleBook: prep.titleBook,
  pairInit: prep.pairInit,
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
};

module.exports = { HANDLERS };

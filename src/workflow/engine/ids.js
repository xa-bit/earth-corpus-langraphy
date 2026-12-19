"use strict";

const path = require("path");
const { TASK_IDS } = require("./task-types");

function chunkId(bookId, order) {
  return `${bookId}::c${order}`;
}

function pairKey(chunkAId, chunkBId) {
  return chunkAId < chunkBId ? `${chunkAId}||${chunkBId}` : `${chunkBId}||${chunkAId}`;
}

function pairScope(chunkA, chunkB) {
  return chunkA.bookId === chunkB.bookId ? chunkA.bookId : "cross-book";
}

function windowId(chunkIdValue, index) {
  return `${chunkIdValue}::w${index + 1}`;
}

function knowledgeId(windowIdValue, ordinal) {
  return `${windowIdValue}::k${ordinal + 1}`;
}

function questionIdForKnowledge(knowledgeIdValue, type, slot) {
  return `${knowledgeIdValue}::q:${type}${slot !== undefined ? `:${slot}` : ""}`;
}

function crossKnowledgeId(pairId, index) {
  return `${pairId}::ck${index + 1}`;
}

function crossQuestionId(crossKnowledgeIdValue, index) {
  return `${crossKnowledgeIdValue}::q:cross${index !== undefined ? `:${index + 1}` : ""}`;
}

function safeId(value) {
  return String(value || "unknown").replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 180);
}

function taskId(type, ...args) {
  const fn = TASK_IDS[type];
  if (!fn) throw new Error(`No task id builder for ${type}`);
  return fn(...args);
}

module.exports = {
  chunkId,
  pairKey,
  pairScope,
  windowId,
  knowledgeId,
  questionIdForKnowledge,
  crossKnowledgeId,
  crossQuestionId,
  safeId,
  taskId,
};

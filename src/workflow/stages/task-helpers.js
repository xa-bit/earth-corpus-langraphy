"use strict";

const { TASK_IDS } = require("../engine/task-types");

function modelConfigFor(ctx, role) {
  const model = ctx.resolver.getRoleModel(role);
  return {
    key: model.key,
    endpoint: model.endpoint,
    apiKey: model.apiKey,
    modelId: model.modelId || model.modelName,
    modelName: model.modelName,
    temperature: model.temperature,
    maxTokens: model.maxOutputTokens || model.maxTokens,
    reasoningId: model.reasoningId || "",
  };
}

function questionSpaceId(ctx, question) {
  return question.canonicalSpaceId || question.spaceId || question.bookId || "cross-book";
}

function addQuestionDownstreamTasks(ctx, parentTaskId, question, spaceId) {
  const canonicalSpaceId = spaceId || questionSpaceId(ctx, question);
  const canonicalBookId = question.canonicalBookId || question.bookId || (question.bookIds && question.bookIds[0]) || null;
  const payload = {
    questionId: question.questionId,
    spaceId: canonicalSpaceId,
    bookId: canonicalBookId,
    questionType: question.questionType,
  };
  const tasks = [
    {
      id: TASK_IDS.classifyQuestion(question.questionId),
      type: "classifyQuestion",
      bookId: canonicalBookId,
      spaceId: canonicalSpaceId,
      payload,
      deps: [parentTaskId],
    },
    {
      id: TASK_IDS.answerQuestion(question.questionId),
      type: "answerQuestion",
      bookId: canonicalBookId,
      spaceId: canonicalSpaceId,
      payload,
      deps: [parentTaskId],
    },
  ];
  ctx.tasks.addMany(tasks);
  return tasks;
}

function refreshQuestionOutputs(ctx, question) {
  if (ctx.outputs?.overview) ctx.outputs.overview.refreshForQuestion(question);
  if (ctx.outputs?.stats) {
    const spaceId = questionSpaceId(ctx, question);
    ctx.outputs.stats.refreshSpace(spaceId);
    ctx.outputs.stats.refreshOverall();
  }
}

module.exports = { modelConfigFor, questionSpaceId, addQuestionDownstreamTasks, refreshQuestionOutputs };

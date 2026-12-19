"use strict";

const fs = require("fs");
const path = require("path");
const artifacts = require("../stages/artifacts");
const { readJsonl, writeJsonlAtomic, latestBy, appendJsonl, hashText, ensureDir } = require("../services/store");
const { TASK_IDS } = require("./task-types");
const { stepFile } = require("../paths");
const { loc } = require("../stages/prep");

const KEY_FIELD = {
  chunks: "chunkId",
  knowledge: "knowledgeId",
  questions: "questionId",
  answers: "questionId",
};

function readRecords(file) {
  const absolute = path.resolve(String(file));
  if (!fs.existsSync(absolute)) throw new Error(`Override file not found: ${absolute}`);
  const text = fs.readFileSync(absolute, "utf8").trim();
  if (!text) return [];
  if (text.startsWith("[")) {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error(`Override file must contain a JSON array or JSONL: ${absolute}`);
    return parsed;
  }
  if (text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") return [parsed];
    } catch {
      // JSONL; fall through
    }
  }
  return readJsonl(absolute);
}

function spaceIdForQuestion(ctx, record) {
  if (record.canonicalSpaceId) return record.canonicalSpaceId;
  if (record.spaceId) return record.spaceId;
  const books = Array.isArray(record.bookIds) && record.bookIds.length ? [...new Set(record.bookIds)] : record.bookId ? [record.bookId] : [];
  if (record.questionType === "cross" && books.length > 1) return "cross-book";
  return record.bookId || books[0] || null;
}

function readExisting(file) {
  return fs.existsSync(file) ? readJsonl(file) : [];
}

function mergeRecords(file, records, keyField, mergeFn) {
  const existing = readExisting(file);
  const map = new Map(existing.map((r) => [String(r[keyField]), r]));
  for (const record of records) {
    const key = String(record && record[keyField]);
    if (!record || !key || key === "undefined") {
      throw new Error(`Override record is missing ${keyField} in ${file}`);
    }
    const previous = map.get(key) || null;
    map.set(key, mergeFn ? mergeFn(record, previous) : { ...(previous || {}), ...record });
  }
  writeJsonlAtomic(file, [...map.values()]);
  return records.length;
}

function chunkMerge(record, previous) {
  const merged = { ...(previous || {}), ...record };
  if (record.content !== undefined && !record.paragraphs) {
    const base = previous && previous.sourceStartOffset != null ? Number(previous.sourceStartOffset) : 0;
    merged.paragraphs = loc.splitParagraphs(record.content, base, merged.chunkId);
    merged.contentHash = hashText(record.content);
    merged.charLen = String(record.content).length;
  }
  if (record.content !== undefined && previous && previous.content !== record.content && record.sourceMapping == null) {
    merged.sourceMapping = previous.sourceMapping || "manual-override";
  }
  return merged;
}

function mergeStd(record, previous) {
  return { ...(previous || {}), ...record };
}

function pairTaskIdsForChunk(ctx, chunkId, type) {
  return ctx.tasks
    .all()
    .filter((t) => t.type === type && t.payload && (t.payload.chunkAId === chunkId || t.payload.chunkBId === chunkId))
    .map((t) => t.id);
}

function taskIdsForQuestion(ctx, questionId, types) {
  const out = [];
  for (const type of types) {
    for (const task of ctx.tasks.tasksOfType(type)) {
      if (task.payload && task.payload.questionId === questionId) out.push(task.id);
    }
  }
  return out;
}

function chunkIdFromKnowledgeRecord(record) {
  if (record.chunkId) return record.chunkId;
  const knowledgeId = String(record.knowledgeId || "");
  const match = knowledgeId.match(/^(.*?)::w\d+::/);
  if (match) return match[1];
  return knowledgeId.split("::").slice(0, 2).join("::") || null;
}

function filterJsonl(file, predicate) {
  const rows = fs.existsSync(file) ? readJsonl(file) : [];
  const kept = rows.filter(predicate);
  if (kept.length !== rows.length) writeJsonlAtomic(file, kept);
  return rows.length - kept.length;
}

function deleteTaskIds(ctx, ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length) ctx.tasks.deleteTasks(unique);
}

function removeQuestionDownstream(ctx, space, questionIds, options = {}) {
  const ids = new Set([...questionIds].map(String));
  if (!ids.size) return;
  for (const [step, name, file] of [
    ["answer", "answer", "answers.jsonl"],
    ["thinking", "thinking", "thinking.jsonl"],
    ["finalStatistics", "final-statistics", "final-qa.jsonl"],
  ]) {
    const pathName = stepFile(space, step, ctx.runId, file);
    filterJsonl(pathName, (row) => !ids.has(String(row.questionId)));
  }
  if (options.deleteTasks !== false) {
    deleteTaskIds(
      ctx,
      [...ids].flatMap((id) => [
        `classify:${id}`,
        `answer:${id}`,
        `thinking:${id}`,
        `finalStats:${id}`,
      ])
    );
  }
}

function removeQuestionsForChunks(ctx, space, chunkIds) {
  const chunks = new Set(chunkIds);
  const file = stepFile(space, "knowledgeQuestions", ctx.runId, "questions.jsonl");
  const rows = fs.existsSync(file) ? readJsonl(file) : [];
  const questionIds = new Set();
  for (const row of rows) {
    if (chunks.has(row.chunkId)) questionIds.add(String(row.questionId));
  }
  if (questionIds.size) {
    writeJsonlAtomic(file, rows.filter((row) => !questionIds.has(String(row.questionId))));
    removeQuestionDownstream(ctx, space, questionIds);
  }
  return questionIds;
}

function removeKnowledgeForChunks(ctx, space, chunkIds) {
  const chunks = new Set(chunkIds);
  for (const [step, file] of [
    ["knowledgeQuestions", "knowledge.jsonl"],
    ["knowledgeQuestions", "knowledge-windows.jsonl"],
  ]) {
    filterJsonl(stepFile(space, step, ctx.runId, file), (row) => !chunks.has(row.chunkId));
  }
}

function removeCrossDataForPairs(ctx, pairRefs, { deletePairTasks }) {
  const bySpace = new Map();
  for (const ref of pairRefs) {
    if (!ref || !ref.pairId || !ref.spaceId) continue;
    if (!bySpace.has(ref.spaceId)) bySpace.set(ref.spaceId, new Set());
    bySpace.get(ref.spaceId).add(ref.pairId);
  }
  for (const [spaceId, pairIds] of bySpace) {
    const space = ctx.space(spaceId);
    const ckFile = stepFile(space, "crossChunks", ctx.runId, "cross-knowledge.jsonl");
    const cqFile = stepFile(space, "crossChunks", ctx.runId, "cross-questions.jsonl");
    const prFile = stepFile(space, "crossChunks", ctx.runId, "pair-relations.jsonl");
    const ckRows = fs.existsSync(ckFile) ? readJsonl(ckFile) : [];
    const crossKnowledgeIds = new Set();
    for (const row of ckRows) {
      if (pairIds.has(row.pairId)) crossKnowledgeIds.add(String(row.crossKnowledgeId));
    }
    if (crossKnowledgeIds.size) {
      writeJsonlAtomic(ckFile, ckRows.filter((row) => !pairIds.has(row.pairId)));
    }
    const cqRows = fs.existsSync(cqFile) ? readJsonl(cqFile) : [];
    const questionIds = new Set();
    for (const row of cqRows) {
      if (pairIds.has(row.pairId) || crossKnowledgeIds.has(String(row.crossKnowledgeId))) {
        questionIds.add(String(row.questionId));
      }
    }
    if (questionIds.size) {
      writeJsonlAtomic(
        cqFile,
        cqRows.filter((row) => !(pairIds.has(row.pairId) || crossKnowledgeIds.has(String(row.crossKnowledgeId))))
      );
      removeQuestionDownstream(ctx, space, questionIds);
    }
    if (fs.existsSync(prFile)) {
      const prRows = readJsonl(prFile);
      const kept = prRows.filter((row) => !pairIds.has(row.pairId));
      if (kept.length !== prRows.length) writeJsonlAtomic(prFile, kept);
    }
    const taskIds = [];
    if (deletePairTasks) {
      for (const pairId of pairIds) {
        taskIds.push(`pairRelation:${pairId}`);
        taskIds.push(`crossSynthesis:${pairId}`);
      }
    }
    for (const ckId of crossKnowledgeIds) taskIds.push(`crossQuestion:${ckId}`);
    deleteTaskIds(ctx, taskIds);
  }
}

function pairRefsForChunk(ctx, chunkId) {
  const refs = new Map();
  for (const task of ctx.tasks.all()) {
    if (!["pairScreen", "pairRelation", "crossSynthesis"].includes(task.type)) continue;
    const p = task.payload || {};
    if (p.chunkAId !== chunkId && p.chunkBId !== chunkId) continue;
    if (p.pairId) refs.set(p.pairId, { pairId: p.pairId, spaceId: p.spaceId || task.spaceId || "cross-book" });
  }
  return [...refs.values()];
}

/**
 * Merge edited intermediate records into canonical files and reset only the
 * tasks downstream of the replaced records.
 */
function applyArtifactOverrides(ctx, overrides) {
  const entries = Object.entries(overrides || {});
  if (!entries.length) return null;
  if (ctx.tasks.all().length === 0) {
    throw new Error("Artifact overrides require an existing run with tasks; overrides cannot seed a brand-new run.");
  }
  const log = [];
  for (const [kind, file] of entries) {
    if (!KEY_FIELD[kind]) {
      throw new Error(`Unsupported override artifact kind: ${kind}. Supported: ${Object.keys(KEY_FIELD).join(", ")}`);
    }
    const records = readRecords(file);
    if (!records.length) throw new Error(`Override file is empty: ${file}`);
    const keyField = KEY_FIELD[kind];

    if (kind === "chunks") {
      const byBook = new Map();
      for (const record of records) {
        const bookId = record.bookId || String(record.chunkId || "").split("::")[0];
        if (!bookId) throw new Error("Chunk override record missing bookId/chunkId");
        if (!byBook.has(bookId)) byBook.set(bookId, []);
        byBook.get(bookId).push(record);
      }
      for (const [bookId, list] of byBook) {
        const space = ctx.bookSpace(bookId);
        mergeRecords(stepFile(space, "titles", ctx.runId, "chunks.jsonl"), list, keyField, chunkMerge);
        const seed = new Set();
        for (const record of list) {
          removeKnowledgeForChunks(ctx, space, [record.chunkId]);
          removeQuestionsForChunks(ctx, space, [record.chunkId]);
          const refs = pairRefsForChunk(ctx, record.chunkId);
          removeCrossDataForPairs(ctx, refs, { deletePairTasks: true });
          seed.add(TASK_IDS.knowledgeChunk(record.chunkId));
          for (const id of pairTaskIdsForChunk(ctx, record.chunkId, "pairScreen")) seed.add(id);
        }
        ctx.tasks.resetTasks([...seed], { includeDescendants: true });
        log.push({ kind, bookId, count: list.length, seedTasks: [...seed] });
      }
    } else if (kind === "knowledge") {
      const byBook = new Map();
      for (const record of records) {
        const bookId = record.bookId || String(chunkIdFromKnowledgeRecord(record) || "").split("::")[0];
        if (!bookId) throw new Error("Knowledge override record missing bookId/chunkId");
        if (!byBook.has(bookId)) byBook.set(bookId, []);
        byBook.get(bookId).push(record);
      }
      for (const [bookId, list] of byBook) {
        const space = ctx.bookSpace(bookId);
        mergeRecords(stepFile(space, "knowledgeQuestions", ctx.runId, "knowledge.jsonl"), list, keyField, mergeStd);
        const seed = new Set();
        for (const record of list) {
          const chunkId = chunkIdFromKnowledgeRecord(record);
          if (!chunkId) continue;
          removeQuestionsForChunks(ctx, space, [chunkId]);
          const refs = pairRefsForChunk(ctx, chunkId);
          removeCrossDataForPairs(ctx, refs, { deletePairTasks: false });
          seed.add(TASK_IDS.questionChunk(chunkId));
          for (const id of pairTaskIdsForChunk(ctx, chunkId, "pairRelation")) seed.add(id);
        }
        ctx.tasks.resetTasks([...seed], { includeDescendants: true });
        log.push({ kind, bookId, count: list.length, seedTasks: [...seed] });
      }
    } else if (kind === "questions") {
      const groups = new Map();
      for (const record of records) {
        const qid = record.questionId || record.id;
        if (!qid) throw new Error("Question override record missing questionId/id");
        const full = { ...record, questionId: qid, id: qid };
        const spaceId = spaceIdForQuestion(ctx, full);
        if (!spaceId) throw new Error(`Cannot determine canonical space for question ${qid}`);
        const fileKind = full.questionType === "cross" ? "crossQuestion" : "question";
        const target = stepFile(ctx.space(spaceId), fileKind === "crossQuestion" ? "crossChunks" : "knowledgeQuestions", ctx.runId, fileKind === "crossQuestion" ? "cross-questions.jsonl" : "questions.jsonl");
        if (!groups.has(target)) groups.set(target, []);
        groups.get(target).push(full);
      }
      const seed = new Set();
      for (const [target, list] of groups) {
        mergeRecords(target, list, "questionId", mergeStd);
        for (const space of ctx.spaces) {
          removeQuestionDownstream(ctx, space, list.map((r) => r.questionId), { deleteTasks: false });
        }
        for (const record of list) {
          for (const id of taskIdsForQuestion(ctx, record.questionId, ["classifyQuestion", "answerQuestion"])) seed.add(id);
        }
      }
      ctx.tasks.resetTasks([...seed], { includeDescendants: true });
      log.push({ kind, count: records.length, seedTasks: [...seed] });
    } else if (kind === "answers") {
      const groups = new Map();
      for (const record of records) {
        const qid = record.questionId || record.id;
        if (!qid) throw new Error("Answer override record missing questionId/id");
        const full = { ...record, questionId: qid, id: qid };
        const spaceId = spaceIdForQuestion(ctx, full);
        if (!spaceId) throw new Error(`Cannot determine canonical space for answer ${qid}`);
        const target = stepFile(ctx.space(spaceId), "answer", ctx.runId, "answers.jsonl");
        if (!groups.has(target)) groups.set(target, []);
        groups.get(target).push(full);
      }
      const seed = new Set();
      for (const [target, list] of groups) {
        mergeRecords(target, list, "questionId", mergeStd);
        for (const record of list) {
          for (const space of ctx.spaces) {
            filterJsonl(stepFile(space, "thinking", ctx.runId, "thinking.jsonl"), (row) => String(row.questionId) !== String(record.questionId));
            filterJsonl(stepFile(space, "finalStatistics", ctx.runId, "final-qa.jsonl"), (row) => String(row.questionId) !== String(record.questionId));
          }
          for (const id of taskIdsForQuestion(ctx, record.questionId, ["thinkingQuestion", "finalStatsQuestion"])) seed.add(id);
        }
      }
      ctx.tasks.resetTasks([...seed], { includeDescendants: true });
      log.push({ kind, count: records.length, seedTasks: [...seed] });
    }
  }
  const overrideLog = path.join(ctx.runDir, "overrides.jsonl");
  for (const entry of log) appendJsonl(overrideLog, { ...entry, at: new Date().toISOString() });
  ctx.logger.info(`applied ${entries.length} artifact override(s); reset related tasks and their descendants`);
  return log;
}

module.exports = { applyArtifactOverrides, readRecords, mergeRecords };

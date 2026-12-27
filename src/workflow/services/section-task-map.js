"use strict";

/**
 * Reuse the existing whole-book logic chain / book framework and the old
 * per-chunk roles as per-section "total tasks". No framework LLM extraction is
 * re-run: the new section chunks are matched to the old chunk role(s) by
 * source overlap (prefer the old chunk most purely contained in the section).
 */

function overlapOf(aStart, aEnd, bStart, bEnd) {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

function chapterForSection(framework, chunk) {
  const key = String(chunk.sectionKey || "");
  const chapters = Array.isArray(framework?.chapterFramework) ? framework.chapterFramework : [];
  if (/^\d+\./.test(key)) {
    const n = key.split(".")[0];
    const exact = chapters.find((c) => new RegExp(`^Chapter\\s+${n}\\b`, "i").test(String(c.chapter || "")));
    if (exact) return exact;
  }
  if (/^[A-Z]\./.test(key)) {
    const letter = key[0];
    const app = chapters.find((c) => new RegExp(`^Appendix\\s+${letter}\\b`, "i").test(String(c.chapter || "")));
    if (app) return app;
  }
  const title = String((chunk.sectionPath || [])[0] || "").toLowerCase();
  return chapters.find((c) => String(c.chapter || "").toLowerCase().includes(title)) || null;
}

function sectionLogicFor(chapter, chunk) {
  const key = String(chunk.sectionKey || "");
  const title = String((chunk.sectionPath || [])[0] || "");
  const rows = Array.isArray(chapter?.sectionLogic) ? chapter.sectionLogic : [];
  const byKey = rows.find((row) => {
    const s = String(row.section || "");
    return new RegExp(`(^|[^\\d.])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^.\\d]|$)`).test(s) || s.includes(title);
  });
  return byKey ? byKey.logic : "";
}

function buildSectionTaskMap({ chunks, oldChunks, framework, sourceRun = "" } = {}) {
  if (!Array.isArray(chunks) || !Array.isArray(oldChunks) || !framework) {
    throw new Error("buildSectionTaskMap requires chunks, oldChunks and framework");
  }
  const roles = new Map((framework.chunkRoles || []).map((r) => [String(r.chunkId), r]));
  const old = oldChunks
    .filter((c) => roles.has(String(c.chunkId)))
    .map((c) => ({ ...c, role: roles.get(String(c.chunkId)) }));
  const byChunkId = new Map();
  const missing = [];
  for (const chunk of chunks) {
    if (chunk.previewOnly || chunk.processable === false) continue;
    const ns = Number(chunk.sourceStartOffset);
    const ne = Number(chunk.sourceEndOffset);
    let best = null;
    for (const o of old) {
      const overlaps = overlapOf(ns, ne, Number(o.sourceStartOffset), Number(o.sourceEndOffset));
      if (overlaps <= 0) continue;
      const oldLen = Math.max(1, Number(o.charLen || (o.content || "").length || 1));
      const purity = overlaps / oldLen; // prefer the old task whose chunk is most fully inside this section (e.g. c108 -> 15.4)
      const coverage = overlaps / Math.max(1, ne - ns);
      const cand = { o, overlaps, purity, coverage };
      if (!best || cand.purity > best.purity + 1e-9 || (Math.abs(cand.purity - best.purity) <= 1e-9 && cand.overlaps > best.overlaps)) best = cand;
    }
    if (!best) { missing.push(chunk.chunkId); continue; }
    const chapter = chapterForSection(framework, chunk);
    const task = best.o.role;
    const record = {
      chunkId: chunk.chunkId,
      order: chunk.order,
      sectionKey: chunk.sectionKey || "",
      sectionTitle: (chunk.sectionPath || [])[0] || chunk.title || "",
      chapter: chapter?.chapter || task.chapter || "",
      frameworkSource: {
        sourceRun,
        frameworkId: framework.frameworkId || `framework:${framework.bookId || ""}`,
        bookPurpose: framework.bookPurpose || "",
        globalLogic: Array.isArray(framework.globalLogic) ? framework.globalLogic : [],
        reusedFromRun: sourceRun,
      },
      chapterRole: chapter?.role || "",
      chapterSectionLogic: sectionLogicFor(chapter, chunk),
      legacyTask: {
        chunkId: best.o.chunkId,
        order: Number(best.o.order || 0),
        title: best.o.title || "",
        roleInChapter: task.roleInChapter || "",
        roleInBook: task.roleInBook || "",
        mainThread: task.mainThread || "",
        overlapChars: best.overlaps,
        overlapFractionOfOldChunk: Math.round(best.purity * 1000) / 1000,
        overlapCoverageOfSection: Math.round(best.coverage * 1000) / 1000,
      },
      reused: true,
    };
    byChunkId.set(String(chunk.chunkId), record);
  }
  return { byChunkId, missing, frameworkId: framework.frameworkId || "", sourceRun };
}

module.exports = { buildSectionTaskMap, chapterForSection, sectionLogicFor };

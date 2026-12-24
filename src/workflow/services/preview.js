"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { cleanFile } = require("../../core/markdown/service");
const mdChunkState = require("../../core/chunking/server/state.js");
const mdChunkPipeline = require("../../core/chunking/server/pipeline.js");

/**
 * Deterministic preflight used by the Web Run Plan. It performs the same
 * cleaning and chapter-aware chunking as steps 1-2, but with knowledge
 * extraction disabled and a temporary output directory. No LLM is called.
 */
async function estimateChunksForInputs(inputFiles, config) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-preview-"));
  const books = [];
  try {
    for (const inputFile of inputFiles) {
      const bookId = path.basename(inputFile).replace(/\.md$/i, "");
      const cleaned = cleanFile({
        inputPath: inputFile,
        outDir: root,
        mode: config.clean?.mode || "conservative",
        options: config.clean?.options || {},
        log: () => {},
      });
      const settings = mdChunkState.sanitizeSettings(
        config.chunk?.taskConfig ? { taskConfig: config.chunk.taskConfig } : mdChunkState.DEFAULT_SETTINGS
      );
      const min = Number(config.chunk?.minChunkSize) || Number(settings.taskConfig.textSplitMinLength) || 1500;
      const max = Math.max(min, Number(config.chunk?.maxChunkSize) || Number(settings.taskConfig.textSplitMaxLength) || 4500);
      settings.taskConfig.textSplitMinLength = min;
      settings.taskConfig.textSplitMaxLength = max;
      settings.taskConfig.knowledgeExtraction.enabled = false;
      settings.taskConfig.semanticEnrichment.enabled = false;
      settings.force = true;
      settings.chunkLimit = 0;
      const result = await mdChunkPipeline.processDocument({
        inputPath: cleaned.processedPath,
        outDir: root,
        settings,
        stem: bookId,
        log: () => {},
        stop: { stopped: false },
      });
      const chunksFile = result.paths && result.paths.chunks;
      const count = fs.existsSync(chunksFile)
        ? fs
            .readFileSync(chunksFile, "utf8")
            .split(/\r?\n/)
            .filter((line) => line.trim()).length
        : 0;
      books.push({ bookId, inputPath: inputFile, chunks: count });
    }
    return { known: true, books, totalChunks: books.reduce((sum, b) => sum + b.chunks, 0) };
  } catch (error) {
    return { known: false, books, totalChunks: null, error: error.message };
  } finally {
    try {
      fs.rmSync(root, { recursive: true, force: true });
    } catch {
      /* best effort */
    }
  }
}

module.exports = { estimateChunksForInputs };

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  InputResolutionError,
  resolveExplicitInput,
  applyArtifactOverrides,
  checkExternalInputs,
} = require("../../src/services/file-manager");
const { inferArtifactKey, discoverArtifacts } = require("../../src/utils/files");

function write(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "x\n", "utf8");
  return file;
}

test("artifact filenames map to the documented role contracts", () => {
  assert.equal(inferArtifactKey("/x/Book-processed.md"), "cleanedMarkdown");
  assert.equal(inferArtifactKey("/x/Book.md"), "inputMarkdown");
  assert.equal(inferArtifactKey("/x/Book-chunks.md"), null);
  assert.equal(inferArtifactKey("/x/Book-chunks.jsonl"), "chunks");
  assert.equal(inferArtifactKey("/x/Book-chunk-knowledge.jsonl"), null);
  assert.equal(inferArtifactKey("/x/qualified-knowledge.jsonl"), null);
  assert.equal(inferArtifactKey("/x/Book-knowledge.jsonl"), "knowledge");
  assert.equal(inferArtifactKey("/x/Book-q.jsonl"), "questions");
  assert.equal(inferArtifactKey("/x/Book-q-all.jsonl"), null);
  assert.equal(inferArtifactKey("/x/Book-qa.jsonl"), "answers");
  assert.equal(inferArtifactKey("/x/Book-qa-r.jsonl"), "finalQA");
  assert.equal(inferArtifactKey("/x/Book-final-qa.jsonl"), "finalQA");
  assert.equal(inferArtifactKey("/x/groups.jsonl"), "knowledgeGroups");
  assert.equal(inferArtifactKey("/x/relations.jsonl"), "relations");
});

test("directory discovery resolves sibling artifacts and rejects required ambiguity", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-input-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(path.join(root, "Book-chunks.jsonl"));
  write(path.join(root, "Book-knowledge.jsonl"));
  write(path.join(root, "groups.jsonl"));
  write(path.join(root, "Book-q.jsonl"));

  const resolved = resolveExplicitInput({
    inputPath: path.join(root, "Book-knowledge.jsonl"),
    stageIds: ["qa-generation"],
    mode: "stage",
  });
  assert.equal(resolved.artifacts.chunks, path.join(root, "Book-chunks.jsonl"));
  assert.equal(resolved.artifacts.knowledge, path.join(root, "Book-knowledge.jsonl"));
  assert.equal(resolved.artifacts.knowledgeGroups, path.join(root, "groups.jsonl"));

  // A second chunks file makes qa-generation's external chunks role ambiguous.
  write(path.join(root, "Second-chunks.jsonl"));
  assert.throws(
    () =>
      resolveExplicitInput({
        inputPath: root,
        stageIds: ["qa-generation"],
        mode: "stage",
      }),
    InputResolutionError
  );

  // Ambiguity in a role the selected range does not consume is a warning, not fatal.
  const mdCleanOnly = resolveExplicitInput({
    inputPath: root,
    stageIds: ["md-clean"],
    mode: "stage",
  });
  assert.ok(Array.isArray(mdCleanOnly.warnings));
});

test("override validation and missing external input checks are explicit", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "okp-override-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const edited = write(path.join(root, "edited-knowledge.jsonl"));
  const artifacts = applyArtifactOverrides({}, { knowledge: edited });
  assert.equal(artifacts.knowledge, edited);

  assert.throws(
    () => applyArtifactOverrides({}, { nope: edited }),
    /Unknown artifact key/
  );
  assert.throws(
    () => applyArtifactOverrides({}, { knowledge: path.join(root, "missing.jsonl") }),
    /does not exist/
  );
  assert.throws(
    () => checkExternalInputs({}, ["knowledge-group"]),
    /Missing required inputs/
  );
});

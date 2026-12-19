"use strict";

const fs = require("fs");
const path = require("path");

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
}

function createFakeWorkspace(root) {
  const projects = {
    mdClean: path.join(root, "fake-md-clean"),
    mdChunks: path.join(root, "fake-md-chunks"),
    knowledgeGroup: path.join(root, "fake-knowledge-group"),
    qFactual: path.join(root, "fake-q-factual"),
    qa: path.join(root, "fake-qa"),
    qaThinking: path.join(root, "fake-qa-thinking"),
  };

  write(
    path.join(projects.mdClean, "scripts", "run-file.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let input = "";
let out = "";
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") out = argv[++i];
  else if (!argv[i].startsWith("--")) input = argv[i];
}
if (!input || !out) { console.error("usage: run-file.js <input.md> --out <dir>"); process.exit(1); }
const stem = path.basename(input).replace(/\\.(md|markdown)$/i, "");
const dir = path.join(out, stem + "-cleaned");
fs.mkdirSync(dir, { recursive: true });
const text = fs.readFileSync(input, "utf8").replace(/\\r\\n/g, "\\n");
fs.writeFileSync(path.join(dir, stem + "-processed.md"), text + "\\n", "utf8");
fs.writeFileSync(path.join(dir, stem + "-changes.json"), JSON.stringify({ validation: { ok: true }, changes: [] }, null, 2), "utf8");
console.log("fake md-clean done");
`
  );

  write(
    path.join(projects.mdChunks, "scripts", "run-files.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let input = "";
let out = "";
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") out = argv[++i];
  else if (!argv[i].startsWith("--")) input = argv[i];
}
if (!input || !out) { console.error("usage: run-files.js <input.md> --out <dir>"); process.exit(1); }
const stem = path.basename(input).replace(/\\.(md|markdown)$/i, "").replace(/-processed$/i, "");
const dir = path.join(out, "md-chunks-factual");
fs.mkdirSync(dir, { recursive: true });
const row = { index: 0, id: "fake-chunk", documentId: "fake-doc", summary: "fake chunk", content: "fake chunk content", chunkIndex: 0 };
fs.writeFileSync(path.join(dir, stem + "-chunks.jsonl"), JSON.stringify(row) + "\\n", "utf8");
console.log("fake md-chunks done");
`
  );
  write(
    path.join(projects.mdChunks, "scripts", "run-knowledge.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let chunks = "";
let out = "";
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") out = argv[++i];
  else if (!argv[i].startsWith("--")) chunks = argv[i];
}
if (!chunks || !out) { console.error("usage: run-knowledge.js <chunks> --out <dir>"); process.exit(1); }
const stem = path.basename(chunks).replace(/-chunks\\.jsonl$/i, "");
fs.mkdirSync(out, { recursive: true });
const row = { documentId: "fake-doc", chunkIndex: 0, knowledge: [{ id: "K1", proposition: "fake knowledge point" }] };
fs.writeFileSync(path.join(out, stem + "-knowledge.jsonl"), JSON.stringify(row) + "\\n", "utf8");
console.log("fake knowledge extraction done");
`
  );

  write(
    path.join(projects.knowledgeGroup, "scripts", "run-knowledge-groups.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let out = "";
for (let i = 0; i < argv.length; i++) if (argv[i] === "--out") out = argv[++i];
if (!out) { console.error("usage: run-knowledge-groups.js --out <dir>"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "groups.jsonl"), JSON.stringify({ groupId: "fake-group", nodeIds: ["fake-doc::K1"] }) + "\\n", "utf8");
fs.writeFileSync(path.join(out, "relations.jsonl"), JSON.stringify({ relationId: "fake-rel", nodeA: "fake-doc::K1", nodeB: "fake-doc::K1", decision: "accepted" }) + "\\n", "utf8");
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ tool: "fake-knowledge-group" }, null, 2), "utf8");
console.log("fake knowledge-group done");
`
  );

  write(
    path.join(projects.qFactual, "scripts", "run-questions.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let out = "";
let run = "fake-run";
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") out = argv[++i];
  if (argv[i] === "--run") run = argv[++i];
}
if (!out) { console.error("usage: run-questions.js --out <dir> --run <name>"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const row = {
  id: run + "-q1",
  question: "What is the fake scientific claim?",
  chunkContent: "fake chunk content",
  knowledgeTargets: [{ nodeId: "fake-doc::K1", proposition: "fake knowledge point" }],
  sourceContexts: [{ documentId: "fake-doc", chunkId: "fake-chunk", content: "fake source context" }],
  generationType: "individual",
  scope: "single_document",
  evidenceQuotes: ["fake source context"],
  chunkIndex: 0,
  chunkName: "fake chapter",
  label: "",
  gaPair: "descriptive",
  track: "non-math"
};
fs.writeFileSync(path.join(out, run + "-q.jsonl"), JSON.stringify(row) + "\\n", "utf8");
console.log("fake q-factual done");
`
  );

  write(
    path.join(projects.qa, "scripts", "run-files.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
const argv = process.argv.slice(2);
let qPath = "";
let out = "";
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") out = argv[++i];
  else if (!argv[i].startsWith("--")) qPath = argv[i];
}
if (!qPath || !out) { console.error("usage: run-files.js <questions.jsonl> --out <dir>"); process.exit(1); }
const stem = path.basename(qPath).replace(/-q\\.jsonl$/i, "");
const rows = fs.readFileSync(qPath, "utf8").split(/\\r?\\n/).filter(Boolean).map((line) => JSON.parse(line));
const qaDir = path.join(out, stem + "-qa");
fs.mkdirSync(qaDir, { recursive: true });
const answers = rows.map((row) => ({
  id: row.id,
  question: row.question,
  label: row.label || "",
  gaPair: row.gaPair || "",
  track: row.track || "",
  chunkIndex: row.chunkIndex,
  chunkName: row.chunkName || "",
  model: "fake-answer-model",
  answer: "The fake answer is supported by the fake passage.",
  references: ["fake source context"],
  eval: { pass: true }
}));
fs.writeFileSync(path.join(qaDir, stem + "-qa.jsonl"), answers.map((row) => JSON.stringify(row)).join("\\n") + "\\n", "utf8");
console.log("fake q-a done");
`
  );

  write(
    path.join(projects.qaThinking, "server", "state.js"),
    `"use strict";
function loadState() { return { settings: {} }; }
function sanitizeSettings(settings) { return settings || {}; }
module.exports = { loadState, sanitizeSettings };
`
  );
  write(
    path.join(projects.qaThinking, "server", "pipeline.js"),
    `"use strict";
const fs = require("fs");
const path = require("path");
async function processFile({ entry, settings, log }) {
  const rows = fs.readFileSync(entry.qaPath, "utf8").split(/\\r?\\n/).filter(Boolean).map((line) => JSON.parse(line));
  fs.mkdirSync(entry.outDir, { recursive: true });
  const outFile = path.join(entry.outDir, entry.stem + "-qa-r.jsonl");
  const out = rows.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    thinkingPlan: { question_target: "fake target" },
    thinkingDraft: "fake draft",
    thinkingValidation: { valid: true },
    thinking: "<think>fake reasoning for " + row.id + "</think>"
  }));
  fs.writeFileSync(outFile, out.map((row) => JSON.stringify(row)).join("\\n") + "\\n", "utf8");
  if (typeof log === "function") log("fake qa-r done");
  return { ok: true, stem: entry.stem, outFile, stats: { rows: rows.length } };
}
module.exports = { processFile };
`
  );

  const rawInput = path.join(root, "input", "Example.md");
  write(
    rawInput,
    `# Example Book\n\n## Chapter 1\n\nThis is a fake converted Markdown input for testing the LangGraph workflow.\n`
  );

  const configPath = path.join(root, "pipeline-config.json");
  write(
    configPath,
    JSON.stringify(
      {
        projectPaths: projects,
      },
      null,
      2
    )
  );

  return { root, projects, rawInput, configPath };
}

module.exports = { createFakeWorkspace };

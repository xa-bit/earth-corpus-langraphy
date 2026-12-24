"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  extractNonProseResources,
  resourcesReferencedByText,
  formatResourceContext,
  readResourcesJsonl,
} = require("../../src/workflow/services/resource-store");
const { startMockLlmServer } = require("./helpers/mock-llm-server");
const { createWorkspace, mockConfig } = require("./helpers/workspace");
const { runWorkflow } = require("../../src/workflow/engine/engine");
const { BOOK_A } = require("./helpers/workspace");

const SAMPLE = `# Mini Book

## Chapter 1: Transport

The net flux is the flux from cell 1 to cell 2 minus the reverse flux:

Figure 5-5 Exchange between two adjacent cells illustrating turbulent diffusion.
The cell with the least concentration loses less than it receives.

where the remaining paragraph continues after the caption without a structural break.

Table 1.1 LENGTH AND VELOCITY SCALES

| Phenomenon | Scale | Velocity |
| --- | --- | --- |
| Microturbulence | 10 cm | 5 cm/s |
| Front | 10 km | 0.5 m/s |

When considering the variation over larger scales, the previous equation becomes a down-gradient law.
`;

test("clean-stage extraction removes figure captions and table bodies from continuous prose", () => {
  const result = extractNonProseResources(SAMPLE);
  assert.equal(result.stats.figures, 1);
  assert.equal(result.stats.tables, 1);
  assert.equal(result.stats.tableContents, 1);
  assert.equal(result.resources.length, 2);
  const fig = result.resources.find((r) => r.kind === "figure");
  assert.equal(fig.label, "5-5");
  assert.match(fig.caption, /Exchange between two adjacent cells/);
  assert.match(fig.caption, /least concentration loses less/);
  const tab = result.resources.find((r) => r.kind === "table");
  assert.equal(tab.label, "1.1");
  assert.match(tab.caption, /LENGTH AND VELOCITY SCALES/);
  assert.match(tab.content, /\| Front \| 10 km \| 0\.5 m\/s \|/);
  assert.ok(!result.prose.includes("Figure 5-5"), "caption must not remain in the prose stream");
  assert.ok(!result.prose.includes("| Phenomenon"), "table must not remain in the prose stream");
  assert.ok(result.prose.includes("The net flux is the flux from cell 1"));
  assert.ok(result.prose.includes("where the remaining paragraph continues"));
  assert.ok(result.prose.includes("When considering the variation over larger scales"));
  assert.ok(result.prose.indexOf("The net flux") < result.prose.indexOf("where the remaining") && result.prose.indexOf("where the remaining") < result.prose.indexOf("When considering"), "prose order must be preserved");
});

test("non-prose resources are retrieved on demand only when mentioned by text", () => {
  const { resources } = extractNonProseResources(SAMPLE);
  const hits = resourcesReferencedByText(resources, "As shown in Figure 5-5 and summarized in Table 1.1.");
  assert.deepEqual(hits.map((r) => r.resourceId).sort(), ["fig-5-5", "tab-1.1"]);
  assert.equal(resourcesReferencedByText(resources, "No figure or table is mentioned here.").length, 0);
  const context = formatResourceContext(resources, "See Figure 5-5 for the cell exchange.");
  assert.match(context, /retrieved on demand/);
  assert.match(context, /Exchange between two adjacent cells/);
  assert.ok(!context.includes("| Phenomenon"), "unreferenced table must not be fetched");
});

test("cleanBook writes prose without captions/tables and a separate resource JSONL sidecar", async (t) => {
  const mock = await startMockLlmServer();
  t.after(() => mock.close());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ecl-resources-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bookA = BOOK_A.replace("## Chapter 2: Climate", `Figure 1-1 Ocean current schematic. Caption only, not prose.\n\n| Layer | Speed |\n| --- | --- |\n| Surface | 1 m/s |\n\n## Chapter 2: Climate`);
  const ws = createWorkspace(root, { bookA });
  const config = mockConfig({
    mockUrl: mock.url,
    outputRoot: ws.outputRoot,
    inputFiles: ws.inputFiles,
    runId: "resource-clean-run",
  });
  const result = await runWorkflow({ cliOptions: {}, userConfig: config, quiet: true });
  assert.equal(result.exitCode, 0, JSON.stringify(result.summary.errors || [], null, 2));
  const bookDir = path.join(ws.outputRoot, "Book A", "earth corpus graphy");
  const step = path.join(bookDir, "step 01-clean", "resource-clean-run");
  const clean = JSON.parse(fs.readFileSync(path.join(step, "clean.json"), "utf8"));
  assert.equal(clean.proseOnly, true);
  assert.equal(clean.resourceCount, 2);
  assert.equal(clean.resourceStats.figures, 1);
  assert.equal(clean.resourceStats.tables, 1);
  assert.ok(fs.existsSync(clean.resourcesPath), "resource sidecar must be persisted");
  const resources = readResourcesJsonl(clean.resourcesPath);
  assert.deepEqual(resources.map((r) => `${r.kind}:${r.label}`), ["figure:1-1", "table:null"]);
  assert.match(resources[1].content, /\| Surface \| 1 m\/s \|/);
  const prose = fs.readFileSync(clean.cleanedPath, "utf8");
  assert.ok(!prose.includes("Caption only, not prose"));
  assert.ok(!prose.includes("| Layer | Speed |"));
  assert.ok(prose.includes("Surface currents are driven by wind stress"));
});

"use strict";

const fs = require("fs");
const path = require("path");

const ROLES = [
  "bookFramework",
  "chunkLogic",
  "questionFamilyGeneration",
  "questionFamilyJudge",
  "knowledgeGeneration",
  "knowledgeValueJudge",
  "knowledgeFormatJudge",
  "questionGeneration",
  "questionGenerationBasic",
  "questionGenerationSingle",
  "questionCrossGeneration",
  "crossQuestionGeneration",
  "questionValueJudge",
  "crossQuestionValueJudge",
  "crossQuestionFormatJudge",
  "questionFormatJudge",
  "pairScreening",
  "relationAnalysis",
  "crossKnowledgeSynthesis",
  "crossKnowledgeValueJudge",
  "crossKnowledgeFormatJudge",
  "crossNecessityJudge",
  "basicQuestionDedup",
  "answerGeneration",
  "answerValidation",
  "thinkingGeneration",
  "thinkingValidation",
  "disciplineClassification",
];

const BOOK_A = `# Book A

## Chapter 1: Ocean Circulation

### 1.1 Surface Currents

Surface currents are driven by wind stress and influenced by the Coriolis force. The ocean surface temperature varies with latitude and season. These processes are central to the mock scientific ocean circulation system. A representative relation is $T_s = T_0 e^{-z/H}$.

### 1.2 Deep Currents

Deep currents are driven by density differences and mixing. Thermohaline circulation transports heat and salt across ocean basins. Mixing controls the vertical structure of the ocean.

## Chapter 2: Climate

### 2.1 Climate Variability

Climate variability involves ocean-atmosphere interactions and feedbacks. ENSO is an example of coupled variability. The ocean circulation affects climate through heat transport.
`;

const BOOK_B = `# Book B

## Chapter 1: Marine Biogeochemistry

### 1.1 Carbon Cycle

The ocean carbon cycle includes air-sea gas exchange, biological production, and export. Phytoplankton fix carbon and influence the biological pump. Nutrient supply controls productivity in the upper ocean.

### 1.2 Sediments

Marine sediments record past ocean conditions. Carbon burial in sediments affects the long-term carbon cycle.
`;

function createWorkspace(root, { bookA = BOOK_A, bookB = BOOK_B } = {}) {
  const inputDir = path.join(root, "inputs");
  const outputRoot = path.join(root, "try");
  fs.mkdirSync(inputDir, { recursive: true });
  fs.mkdirSync(path.join(outputRoot, "Book A"), { recursive: true });
  fs.mkdirSync(path.join(outputRoot, "Book B"), { recursive: true });
  const inputA = path.join(inputDir, "Book A.md");
  const inputB = path.join(inputDir, "Book B.md");
  fs.writeFileSync(inputA, bookA, "utf8");
  fs.writeFileSync(inputB, bookB, "utf8");
  return { inputA, inputB, inputFiles: [inputA, inputB], outputRoot };
}

function mockConfig({ mockUrl, outputRoot, inputFiles, runId, overrides = {} }) {
  const assignments = {};
  for (const role of ROLES) assignments[role] = "mock";
  return {
    mode: "full",
    runId,
    input: inputFiles,
    outputRoot,
    models: {
      discoverFromProjectState: false,
      models: {
        mock: {
          endpoint: mockUrl,
          modelId: "mock-model",
          apiKey: "mock",
          temperature: 0,
          maxOutputTokens: 4096,
          contextWindow: 128000,
        },
      },
    },
    modelAssignments: assignments,
    run: {
      maxConcurrency: 8,
      maxValidationRetries: 1,
      maxTaskAttempts: 2,
    },
    chunk: {
      targetChunkSize: 400,
      maxChunkSize: 800,
      minChunkSize: 200,
    },
    knowledge: { knowledgePointInterval: 300 },
    logicFirst: { enabled: false, familiesPerChunk: 1 },
    text: {
      language: "English",
      maxOutputTokens: 4096,
      contextWindow: 128000,
      reservePromptTokens: 1200,
    },
    ...overrides,
  };
}

module.exports = { createWorkspace, mockConfig, ROLES, BOOK_A, BOOK_B };

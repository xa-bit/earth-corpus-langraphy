# Verification record

Date: 2026-12-19. Environment: Node.js 24.21.0, LangGraph.js 1.8.1, macOS. Workspace: `/Users/xsc/d/git project`.

## 1. Automated tests

Command:

```bash
cd "/Users/xsc/d/git project/earth-corpus-langraphy"
npm test
```

Result: **20 tests passed, 0 failed**.

- 12 legacy tests for the original six-stage workflow and its adapter contracts.
- 8 scheduler-v2 tests:
  - unit tests for window coverage, deterministic titles, paragraph/heading handling, classification caps and sentence counting;
  - a two-book mock-LLM end-to-end run covering cross-book pairing, Basic/Single/Cross questions, Basic-only dedup, q-a answers, qa-r thinking, overviews, statistics and chart generation;
  - stage/task/resume/artifact-override modes;
  - validation format retry and value rejection.

The mock tests use a local OpenAI-compatible HTTP server; no network or model credits are used by `npm test`.

## 2. Real LLM smoke run

A deliberately small synthetic book was used to verify that the real sibling-project pipelines can run end to end:

```text
Source: one Markdown file, one chapter, one section, one paragraph (ocean–atmosphere heat exchange).
Command:
  node src/cli.js --mode full \
    --input "<tmp>/inputs/Real Book One.md" \
    --output-root "<tmp>/try" \
    --run-id real-smoke-001 --json
```

Result:

| Item | Result |
|---|---|
| Run status | `completed` |
| Task count | 39 |
| Tasks succeeded | 39 |
| Failed / blocked / open | 0 / 0 / 0 |
| Chunks | 1 |
| Knowledge points | 3 (3 accepted) |
| Basic questions generated | 9 (5 kept after Basic-only dedup) |
| Single questions | 3 |
| Accepted questions | 8 |
| Answers | 8 |
| Thinking | 8 |
| Final QA | 8 |
| Cross-book pairs in this run | 0 (one chunk, so no pair) |
| Model assignment | `chunks-q-factual:primary` for all roles via auto-selection |
| Overviews | generated |
| Statistics + 4 SVG charts | generated |

The real run exercised steps 1-4 and 6-10, including real q-a answer generation, qa-r thinking generation, taxonomy classification, Basic-only dedup, overview generation and final statistics. Step 5 cross-chunk generation was not exercised by this one-chunk run; it is covered by the two-book mock end-to-end test.

After a statistics bug (`finalTaggedQuestions` was always 0) was found in this real run, the bug was fixed and the same completed run was refreshed without rerunning LLM tasks:

```text
Command:
  node src/cli.js --mode resume \
    --run-id real-smoke-001 --output-root "<tmp>/try" --json
Result: completed; final QA = 8; finalTaggedQuestions = 8.
```

The run was not a full-corpus benchmark and does not claim production-scale performance. It was a live-model correctness smoke test.

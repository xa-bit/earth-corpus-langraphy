# Graphy — workflow graph pages (English)

Static, self-contained workflow graphs shown by the Web Control Center at
`#/workflow/graph`. The page loads `output/workflow.html` in its iframe; that
selector's default tab is the current **Chapter 14–15 block-based QA round**.

Everything in this directory is English-only at the visible-text level. The
older graphs are kept as historical references and stay reachable from the
selector.

## Current default

| Route | File | Status |
|---|---|---|
| **Block-based QA · Chapter 14–15** | [output/workflow-block-qa.html](output/workflow-block-qa.html) | **Current default** (new) |
| Logic-chain-first single-question-family workflow | [output/workflow-logic-first.html](output/workflow-logic-first.html) | Previous default · historical |
| Route A · Within-chunk Basic / Single | [output/workflow-within.html](output/workflow-within.html) | Historical |
| Route B · Cross-chunk question generation | [output/workflow-cross.html](output/workflow-cross.html) | Historical |

- [output/workflow.html](output/workflow.html) — tabbed selector. The default
  `block` tab embeds `workflow-block-qa.html`; old routes are reachable as
  `?route=logic`, `?route=within` and `?route=cross`.
- [output/workflow-block-qa.html](output/workflow-block-qa.html) — standalone
  current page with the layered pipeline, display contract, question family,
  evaluation and attribution, what-changed table and round artifacts.
- [output/workflow-block-qa.png](output/workflow-block-qa.png) — 2× PNG of the
  pipeline diagram (the PNG link in the selector).
- `#/workflow/graph` needs **no app.js route change**: its existing iframe
  points at `workflow.html`, whose default tab is now the block-QA page.

Screenshots:

- `docs/workflow-graph-block-english.png` — current page, 1600×1720 viewport
  (hero + complete pipeline + legend).
- `docs/workflow-graph-block-english-full.png` — full page at 1600 px wide.
- `docs/workflow-graph-block-in-app.png` — the live `#/workflow/graph` route
  with the updated app header and the new default iframe.
- `docs/workflow-graph-english.png` — old selector screenshot, kept as
  historical evidence only.

## Current pipeline — Chapter 14–15 block-based QA

The graph documents the block round, not the earlier narrative or Basic/Single
routes. Read it left to right and top to bottom:

1. **Frame & chunk** — cleaned source + headings → whole-book framework →
   **155 numbered section chunks** (one chunk per numbered section, e.g. 15.4;
   preview-only exercises stay out). The current round covers Chapters 14–15:
   **12 sections · 75 inner blocks**.
2. **Logic & blocks** — one source-audited **section chain** per chunk, then
   sub-subsection-aware **inner blocks**. Each block owns an assigned part of
   the chunk chain plus its own **block small chain** (2–4 steps, local result,
   conditions, source evidence).
3. **Compose** — one **base QA** per block (question form, covering the whole
   block small chain) → exactly one of each derived form per base QA:
   **trap QA, true/false, single choice, multiple choice**, all on the same
   knowledge point. That is 5 questions per block.
4. **Verify** — Gate A audits the section chain and block logic against the
   exact source; Gate B verifies source and assumptions for the whole
   five-question set (keys, options, rationales, verbatim evidence, stated
   assumptions, explicit single false premise, no trap hints). Failures revise
   and re-audit or regenerate; a block's question set gets up to five attempts.
5. **Evaluate** — closed-book model evaluation. The default filter is
   **judgement and choice only**: `trueFalse`, `singleChoice`, `multiChoice`
   (objective key match). Base QA and trap QA sit outside this evaluation set.
   Current roster: **DeepSeek V4.1 Flash** (OpenCode Go gateway · full 225),
   **local Qwen4** (vLLM tunnel · full 225), **LM Studio Qwen3.5-9B** (local ·
   full 225), **Hy4.1 Flash** (OpenCode CLI · restored normal model · full 225),
   **Beam Contributor** (501B) and **Iceman Contributor Free** (size
   undisclosed) — the only two free models, both Go-only contributor models
   currently blocked by workspace access (HTTP 403 → 0 results) — plus
   **DeepSeek Flash** (official API · 0 results). The nine earlier Zen
   free-CLI models were removed on 2026-12-28; old rows are excluded.
   Current scope = the **225** judgement/choice items of the Chapter 14–15
   round only (old question sets for the same chunks discarded). When several
   models are checked, only questions tested by **every** selected model are
   counted/shown (intersection).
6. **Attribute** — DeepSeek wrong-answer analysis (default pipeline step, not
   opt-in): every non-correct DeepSeek answer is re-read against the block
   source and the literal public item, then classified as **model**,
   **question**, **both** or **unclassified** with confidence and evidence.
   The English report is `docs/chapter14-15-ds-error-analysis.md`.

### Display contract

- The **chunk chain is shown once** at the top of a chunk in Chunk Review and
  Local Stage Preview; it is **not repeated inside block panels**.
- Each block panel shows only its **assigned part of the chunk chain** (the
  section-chain step indices it owns), then its **own small chain**, then its
  five-question family.
- The page includes a schematic of this layout in the "One chunk chain, shown
  once" section.

### What changed vs the old graph

The previous default was the **Logic Chain Prepend and Legacy Routes** selector
and its **Logic-chain-first single-question-family workflow** (narrative
segments → one chain per segment → nine artifacts per segment). The current
round changes the logic unit to numbered section chunks + inner blocks, adds the
block small chain and per-block base QA, derives one trap / true-false /
single-choice / multiple-choice item from each base QA on the same knowledge
point, shows the chunk chain once instead of per block, defaults evaluation to
judgement/choice only, and adds the English DeepSeek wrong-answer attribution
report. The old graphs remain historical; they are not the default.

## Build, localize and verify

```bash
# Rebuild the current page + selector (zero npm dependencies)
node scripts/render-block-qa-graphy.js

# Verify the generated HTML is up to date (CI-friendly, exit code 1 if stale)
node scripts/render-block-qa-graphy.js --check

# English pass over imported pages and the authored block-QA pages; idempotent
node scripts/localize-graphy.js
```

The block-QA SVG carries `data-graphy-en-fit="native"`: its card geometry is
laid out and verified by hand, so `localize-graphy.js` leaves it untouched and
does not inject the legacy auto-shrink fitter used by the imported pages. The
builder also refuses to emit any CJK character (visible text and raw HTML).

### Verification results

Chrome headless via `playwright-core` (existing local Chrome; server on
`http://127.0.0.1:3000`), 2026-12-27:

- `workflow-block-qa.html` at **1600 px**: `scrollWidth = clientWidth = 1600`;
  **0 console errors / pageerrors**; **0 CJK** characters in `body.innerText`
  and in the raw HTML; **145 SVG text labels**, 0 outside their host card,
  0 overlaps, 0 outside the canvas (the two `revise` gutter labels sit between
  lanes by design and have no host card).
- Same page at **1400 px**: `scrollWidth = clientWidth = 1400`; 0 CJK, 0 label
  overflow, 0 overlaps.
- `workflow.html` (standalone and nested inside the app's graph iframe): the
  default tab is `block`, the active iframe is `workflow-block-qa.html`, and
  the old routes load as hidden historical tabs. All four tabs fit on one row
  at 1600 px. Selector + default iframe have 0 CJK and 0 console errors.
- `#/workflow/graph` in the app: the outer page description and buttons now name
  the block-based QA round, the iframe renders the new default page, and the
  page has 0 CJK, 0 horizontal overflow and 0 console errors.
- `npm test`: **90/90 passed**; `npm run test:browser`: **2/2 passed** (the
  existing graphy selector test still finds the required legacy phrases and its
  English-only assertion passes against the new default selector).

Saved screenshot dimensions: `workflow-graph-block-english.png` 1600×1720,
`workflow-graph-block-english-full.png` 1600×4661,
`workflow-graph-block-in-app.png` 1600×1720 (app viewport),
`workflow-block-qa.png` is the 2× pipeline card.

## Round references (outside graphy)

- Generator: `scripts/generate-chapter14-15-block-questions.js`
- Evaluation + attribution: `scripts/evaluate-block-round.js`;
  eval id `section-ch14-15-block-qa-eval-v1`
- Data: `step 04-knowledge-questions/section-chunks-review-v1/block-logic.jsonl`
  and `section-questions.jsonl` (under
  `earth corpus graphy-section-review/` in the try workspace)
- Attribution report: `docs/chapter14-15-ds-error-analysis.md`
- Round write-up: `docs/chapter14-15-block-qa-round.md`

## Historical pages (imported upstream graphy)

`workflow-logic-first.html`, `workflow-within.html`, `workflow-cross.html`,
their PNGs and the imported `workflow.html` originally came from the local
`graph` project as a static snapshot; `imported.json` records the snapshot.
They remain English-localized and are retained for comparison only. Their
content documents the earlier narrative and Basic/Single/cross-chunk flows and
does **not** describe the current round.

Caveat: `scripts/import-local-graphy.js` is the upstream snapshot importer and
does not know about the authored block-QA page. Re-running
`npm run graphy:import` would overwrite the new `workflow.html` selector with
the old one. Re-run `node scripts/render-block-qa-graphy.js` afterwards (or
update the importer's `OUTPUT_FILES` and localization list) to restore the
current default. `workflow-block-qa.html` itself lives in this directory and is
not deleted by the importer.

`scripts/render-workflow-diagram.js` builds only the legacy logic-first
narrative diagram (`workflow-logic-first.html` / its PNG); it does not touch
the current block-QA pages.

## Layout

```text
src/web/public/graphy/
├── README.md
├── imported.json
└── output/
    ├── workflow.html                    # tabbed selector; default = block-QA
    ├── workflow-block-qa.html           # current default page (authored here)
    ├── workflow-block-qa.png            # 2× pipeline diagram
    ├── workflow-logic-first.html/.png   # previous default · historical
    ├── workflow-within.html/.png        # historical Route A
    └── workflow-cross.html/.png         # historical Route B
```

Builder: `scripts/render-block-qa-graphy.js` (this file is the source of truth
for `workflow.html` and `workflow-block-qa.html`). `scripts/localize-graphy.js`
covers both the imported pages and the authored pages.

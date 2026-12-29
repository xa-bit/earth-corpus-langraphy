# Graphy — workflow graph pages (English)

Static workflow figures served at `#/workflow/graph`. The selector
`output/workflow.html` embeds the current default figure; older routes remain
reachable as history.

## Current default — Chapters 15–16 block-based QA (v2)

| Route | File | Status |
|---|---|---|
| **Block-based QA · Chapters 15–16** | [output/workflow-block-qa.html](output/workflow-block-qa.html) | **Current default** |
| Logic-chain-first single-question-family workflow | [output/workflow-logic-first.html](output/workflow-logic-first.html) | Historical |
| Route A · Within-chunk Basic / Single | [output/workflow-within.html](output/workflow-within.html) | Historical |
| Route B · Cross-chunk question generation | [output/workflow-cross.html](output/workflow-cross.html) | Historical |

Current exports:

- `output/workflow-block-qa.html` — standalone figure, 1740 × 966 px. Six
  single-responsibility stages in one row: **Frame → Logic → Compose → Verify
  → Evaluate → Attribute**. Each node has at most two short bullet lines plus
  one data snapshot; no nested card walls.
- `output/workflow-block-qa.png` — 2× PNG (3480 px wide).
- `output/workflow-block-qa.pdf` — vector PDF at the 1740 px page width.
- `output/workflow.html` — tabbed selector; the block tab is the default.
  The selector also offers **Open Full Page · PNG · PDF**.
- `docs/workflow-graph-block-english*.png` — 1× docs screenshots;
  `docs/workflow-graph-block-in-app.png` — live `#/workflow/graph` route.

## Data is part of the drawing

`scripts/render-pipeline-figure.js` reads the current evidence, so the figure
cannot silently drift from the run:

- `runs/section-chunks-review-v1/ch15-16-iteration-ledger.json` — final
  iteration / counts (`131` blocks, `217` base QAs, `1,085` generated items (chapters 13–16));
- `evaluations/section-ch13-16-block-qa-final-v5/summary.json` — DS/Qwen4
  scores;
- `.../ds-post-analysis-summary.json` — DS wrong-answer attribution;
- `evaluations/section-ch15-16-block-qa-ds-iter3/question-quality-audit-summary.json`
  — 545/545 quality gate.

Regenerate the figure and screenshots with:

```bash
node scripts/render-pipeline-figure.js
```

The script renders the HTML with Playwright, writes the 2× PNG and vector PDF,
and captures the docs screenshots. It checks for horizontal overflow and page
errors before finishing.

## Reading the current figure

1. **Frame** — whole-book framework → one chunk per numbered section (155).
2. **Logic** — audited section chain → inner block + small chain.
3. **Compose** — ≥1 base QA per block; four derived items per base
   (statement trap, true/false, single choice, multiple choice).
4. **Verify** — source audit + independent item/critic audit;
   545/545 items valid.
5. **Evaluate** — closed-book objectives, exact key: DS 506/651 (77.7%),
   Qwen4 424/651 (65.1%). The answering stage is answer-only; wrong answers
   get a separate eval-stage Reason summary (372/372 wrong rows).
6. **Attribute** — blind question audit + independent answer audit +
   arbitration (v2.3): 145 DS wrongs → model 145 · question 0 · both 0; 37 rows flagged needs-review (recorded conflicts), 0 audit-incomplete.

The dashed loop under the stages is the QA gate:
`QA defect → repair or regenerate → re-audit → re-evaluate`.

## Publication use

- Use `workflow-block-qa.pdf` for vector reproduction; the 2× PNG is for
  raster slides/reviews.
- Fonts are calibrated for a 1740 px figure width: body 21 px, headings 32 px,
  title 64 px (≈ 7 pt body text when printed at 180 mm figure width).
- Palette: navy / teal / ochre / violet / blue / rose on a cool paper ground;
  no shadows, no gradients, thin rules.
- Suggested caption: “Block-based QA pipeline: source-grounded chains are
  composed into base-anchored question families, audited, evaluated closed-book
  and attributed to model or question; the QA loop feeds defects back into
  repair/re-generation.”

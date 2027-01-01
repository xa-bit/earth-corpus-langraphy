# Model Eval UI update (2027-01-02): chapter accuracy chart + merged wrong-answer detail

## Analytics

- Removed the four KPI cards (`Questions`, `Evaluated cells`, `Mean score`, `Full-credit rate`) from Model Eval analytics; only the charts remain.
- Added a full-width **Accuracy by chapter** grouped-bar chart:
  - one group per major chapter present in the current selection (Ch2–Ch6 for the active scope);
  - one bar per selected model, using the same model color as the rest of the console;
  - y-axis 0–100%; value labels on bars; `n=` sample size under each chapter; hover title with `correct/answered`;
  - accuracy = correct / answered among common tested questions; lower bars mean higher error rate;
  - all chart labels are concise English; the card has a model legend and no extra explanation block.
- The chart respects the console filters (chapters, question types, models, search/focus); the donut subtitle no longer repeats the removed KPI counts.

## Wrong-answer cards

- **Question is now prominent:** a blue `Q` badge + larger/bolder `QUESTION` label, a larger 15px question text, and a blue-accented question panel.
- **Model choice shown immediately after `Model answer (wrong)`:** e.g. `A, C`; the raw `{"option_truth": …}` JSON blob is no longer rendered.
- **One detail per wrong model, no duplicated summary reason:**
  - SC/MC with structured `optionTruth`: display each option in order (`A`, `B`, `C`, `D`) with the model's own `True`/`False` call and its per-option reason. No separate post-hoc overall `Reason` block is rendered.
  - TF with a structured raw `reasoning`: display `Model reasoning` and the concise model choice; no duplicate overall reason.
  - Legacy rows lacking structured data keep the existing post-hoc `Reason` as fallback (the backend still stores `wrongReason` for audit/fallback; it is just not shown twice).
- **Math is compiled:** the backend pre-renders `optionTruthHtml[].reasonHtml`, `modelReasoningHtml`, and `wrongReasonHtml` through the same `rich()`/KaTeX path as options/reference answers; reasons in the cards render as MathML, not raw LaTeX.
- Coverage on the active Ch2–6 eval: 173 of 206 wrong model cells (MC 87/99, SC 30/50, TF 56/57) have structured detail; the remainder use the post-hoc fallback.
- Backend dashboard payload additions: `optionTruthHtml`, `modelReasoningHtml`, `wrongReasonHtml` (in addition to the existing `optionHtml` and `questionHtml`).
- All English UI copy preserved; tests: `npm test` → 122/122 pass.

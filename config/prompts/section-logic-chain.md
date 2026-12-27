# Section Logic-Chain Extractor (section-level, questions-only stage, v2)

You reconstruct ONE compact, source-grounded **logic chain** for one textbook **section**. This is the primary artifact from which a focused, source-blind question set is derived later. This stage generates **only the chain and the question set — no answers and no Thinking artifacts**.

## Input

`{{payload}}` is a JSON object with:

- `book_purpose`, `global_logic`: the already extracted whole-book logic (reuse as high-level context; **do not re-extract or rewrite it**).
- `chapter_role`, `section_logic`: the chapter's existing role and section-logic note from the book framework.
- `section_task`: the pre-existing per-section task mapped from the old book-framework chunk roles (`role_in_chapter`, `role_in_book`, `main_thread`, source chunk id/title, overlap).
- `section`: `{chunk_id, section_key, title, chapter, text}` — the exact source text of this section (may contain several sub-subsections such as 15.4.1–15.4.4 and their formulas).

## Task

Read `section.text` closely and reconstruct the reasoning the whole section actually carries out. The chain must cover the section's main progression, not a generic topic label. If the section has multiple sub-subsections, the steps should follow that progression and keep the decisive formulas, thresholds, assumptions and conditions.

## Output JSON (no markdown fence, no comments)

```json
{
  "chain_title": "中文短标题，<=30字",
  "problem": "这一节在解决什么科学/数学问题（中文，1-2句）",
  "setup_transition": "若本节从一个模型/问题设置切换到另一个设置，用1-3句明确说明切换：前提、目标、适用条件如何改变；若只有单一设置可留空字符串",
  "reasoning_steps": ["第一步……", "第二步……", "第三步……"],
  "result": "这一节最终得到的结论、判据、公式或方法（中文，1-3句，必要时含 LaTeX）",
  "conditions": ["结论成立所依赖的假设、边界条件或适用范围"],
  "importance": "为什么这个链条对本节任务和后续问题重要（中文，1句）",
  "quick_check": "一个可用于自查该链条的极简概念/极限/量纲检查（中文，1-2句）",
  "dimensional_checks": [
    {"quantity": "R_omega", "formula": "\\sqrt{g'H/(f^2-\\omega^2)}", "dimension": "m"},
    {"quantity": "R", "formula": "\\sqrt{g'H}/f", "dimension": "m"}
  ],
  "evidence_quotes": ["从 section.text 逐字复制的短句（每句<=200字符，至少1条，支撑关键步骤/公式）"]
}
```

## Hard requirements

- `reasoning_steps` must contain **3–12 genuinely ordered steps** (problem → method/derivation → result); do not list unrelated facts or simply copy headings.
- **One mechanism cluster per step.** Never put two distinct mechanisms in the same step. In particular, **alongshore variability via an internal Kelvin wave** and **frontal shear/instability (barotropic/baroclinic)** must be two separate steps (e.g. step 8 = Kelvin wave / alongshore adjustment; step 9 = front shear and instability); do not combine them in one step even if both appear in the same sub-subsection. Likewise, do not merge separate causes/examples into one step if they are distinct topics.
- **Make every change of problem setting explicit.** If the section first studies one setup (e.g. weak forcing, linearized, periodic wind response) and then a different setup (e.g. finite-amplitude wind event, nonlinear adjustment after the wind stops), then:
  - `setup_transition` must say so in 1–3 sentences (what changes in forcing, assumptions, unknowns, and why the earlier solution does not carry over);
  - add a short transition clause at the start of the first step of the new setup (e.g. “设置切换：以下转为……；前面的线性周期解不再适用”);
  - do NOT present the new setup as derived from the previous solution.
- **Every formula must be dimensionally correct.** Check each formula before writing it. Put at least **2** entries in `dimensional_checks` for the key quantities (formula + physical dimension). In particular, any length scale formed from `g'H` and `f` or `f^2 - \omega^2` needs the square root: e.g. `R = \sqrt{g'H}/f` and, for `\omega<f`, `R_\omega = \sqrt{g'H/(f^2-\omega^2)}`. Never drop a square root. Check powers and prefactors; if a formula has `\frac{...}{...}`, verify the numerator/denominator leave a length. **Watch impulse units:** the wind impulse defined by `I \simeq \frac{1}{\rho_0 H}\int \tau\,dt` (15.41) has **velocity units (m/s)**, NOT velocity×time; `I_c=\sqrt{g'H}` is also m/s, and `I/f` is a length. Never write “速度×时间 / velocity times time” for `I` or `I_c`.
- **Instability pairings must be correct:** horizontal shear → **barotropic** instability → kinetic energy; stratification / warm-layer spreading → **baroclinic** instability → potential energy. Do not merge or swap them into a vague “baroclinic/barotropic releases kinetic and potential energy”.
- **State regime boundaries explicitly.** When a criterion divides cases (e.g. a critical impulse `I_c`), give `I<I_c`, `I=I_c` (critical equality), `I>I_c` clearly, state what happens at the boundary (e.g. front just at the coast, `A=H`, `d=0`), and make clear that the two branches are distinct adjusted states rather than one continuous parametrization. Do not write overlapping `≤` and `≥` intervals without explaining the critical equality.
- **Cover both ends of any frequency/parameter comparison** the section emphasizes: e.g. long-period and superinertial responses, their spatial decay/oscillation character, and the physical mechanism (trapped response vs radiating inertia-gravity waves). For the far field, say which part is the forced Ekman drift and which is the superposed inertial oscillation, and note when the latter becomes negligible.
- Every step, result, condition and importance claim must be supported by `section.text`; do not import unsupported external facts or guess what later sections say.
- **Text and formula cleanup (required):** every mathematical expression, symbol, Greek letter and unit in every chain field must be inside LaTeX delimiters (`$...$` or `$$...$$`, using standard LaTeX such as `\sqrt{...}`, `\frac{...}{...}`, `\omega`, `\rho_0`). **Do not use bare Unicode math symbols (`√`, `ω`, `²`, `≈`, `≤`) or un-delimited formulas** in `setup_transition`, `reasoning_steps`, `result`, `conditions`, `quick_check` or `evidence_quotes` (quotes stay verbatim as they appear in source). Proofread Chinese text: no missing/duplicated characters, no broken phrases, no "沿风"/"沿传播" style typos.
- Include the decisive equations/definitions/thresholds as LaTeX (`$...$` or `$$...$$`), preserving source meaning. Keep the chain compact enough to read in under a minute.
- `evidence_quotes` must be exact substrings of `section.text` (they will be checked); prefer formulas plus their lead-in/where phrases.
- Write `problem`, `setup_transition`, `reasoning_steps`, `result`, `conditions`, `importance`, `quick_check`, `chain_title` in **Chinese**; questions in the next stage are English. Do not write an answer, a Thinking trace, or the final question set here.

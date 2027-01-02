# DS-wrong-item critique review (2027-01-02)

Source: the user-provided numbered critique. The numbers are the **section numbers of the DS wrong-answer report** `docs/ch2-6-ds-error-analysis.md` (84 DS-wrong items), not chapter/index numbers. Mapping was verified against the report headings (e.g. #60 = `c42::qb5::base1::tf`, #77 = `c48::qb5::base1::mc`, #84 = `c49::qb9::tf`).

The critique covers **36 DS-wrong items** (#44–51, #53–63, #67–80, #82–84; #52, #64–66, #81 were not in the critique). All 36 were checked against the current item text, options, keys and rationale. **All were accepted**, with these notes:

- **#49 and #50 formula check**: the printed $m$ estimators have the correct numerator/denominator, $(\tilde u_{4\Delta t}-\tilde u_{2\Delta t})/(\tilde u_{2\Delta t}-\tilde u_{\Delta t})=2^m$ and $m=\log_2(\cdot)$. No formula change was needed; the asymptotic leading-error condition was added.
- **#44** already said "exact numerical solution of the discretized equations"; wording was tightened to "exact solution of the discretized equations".
- **#62** option C was logically invalid (sign of the source term does not imply it increases variance). C is now the valid statement: *if $S\ge0$ and $c\ge0$, $\int Sc\,dV\ge0$, so a source tends to increase variance.* Key remains A,C.
- **#60** adds $0<k_z\Delta z\le\pi$ (so $b>0$), excluding the $b=0$ special case where the roots are $+1$ and $-1$; key unchanged.
- **#63** adds impermeable/periodic condition (zero normal flow or periodic domain) to the variance/conservation/max-min family; divergence-free + zero diffusive flux alone does not kill the boundary advective flux. Key unchanged.
- **#77**: strict max-min monotonicity was distinguished from positivity preservation; option C ("damping cannot create new extrema ... monotonic in all situations") is **false** under strict max-min because damping a positive field creates a new lower minimum. **Only key change: `c48::qb5::base1::mc` A,B,C → A,B.** The sibling `tf`/`sc` items were reworded to make the positivity-vs-monotonicity distinction explicit.
- **#84**: removed the equation "uniform-state preservation = global tracer conservation"; rewrote the statement and SC option to say the sub-step fails uniform-state preservation, which is distinct from global tracer conservation. Key unchanged.
- **#67** option D now names **forward Euler** in time.
- **#68–69** now require a **physical upstream inflow value** while removing only the **artificial downstream** condition.
- **#70–71** show the actual combined update (6.49); **#73–76** add $\mathcal{A}\ge0,K\ge0$ and the sufficiency statement; **#78–79** fix $u>0,\mathcal{A}>0,K\ge0$; **#82** defines "no extra storage" as **no third tracer array**; **#83** states the cost baseline as the two 1-D sweeps.
- **#51** marks the wavenumber interval as an empirical, source-specific fact; **#53–54** define $h,m$, use $1\le j\le m-3$ (excluding the zero mode), and distinguish no-flux Neumann conditions from boundary values; **#55–56** state the $e^{-\mathrm{i}\omega t}$ convention and $\Delta t>0$; **#57** limits the von Neumann claim to a uniform unbounded/periodic grid and avoids universal boundary-condition claims; **#58–59** state $D$ is held fixed during joint refinement; **#61** clarifies that ADI alternates between successive directional substeps; **#72** states the asymptotic refinement condition; **#80** assumes an incompressible flow.

## Acceptance table (mapped by DS report number)

| # | Item (suffix) | Decision | Main change |
|---:|---|---|---|
| 44 | c37 qb1 mc | accepted (wording) | B says exact solution of discretized equations |
| 45 | c37 qb2 base1 mc | accepted | error hierarchy is a modeling design principle, not a theorem |
| 46 | c37 qb2 base1 tf | accepted | same principle wording |
| 47 | c37 qb3 tf | accepted | explicit Euler (2.24) + Euclidean error norm |
| 48 | c37 qb5 base1 tf | accepted | asymptotic leading-error regime |
| 49 | c37 qb5 base2 sc | accepted (formula checked) | asymptotic condition; formula already correct |
| 50 | c37 qb6 base1 sc | accepted (formula checked) | asymptotic condition; formula already correct |
| 51 | c38 qb7 base1 sc | accepted | empirical source-specific interval |
| 53 | c40 qb3 base1 mc | accepted | define h,m; nonzero j; Neumann BCs; fix C |
| 54 | c40 qb3 base1 tf | accepted | define h,m; nonzero j; Neumann BCs |
| 55 | c41 qb2 base2 mc | accepted | e^{-iωt} convention; Δt>0 |
| 56 | c41 qb2 base2 sc | accepted | e^{-iωt} convention; Δt>0 |
| 57 | c41 qb3 mc | accepted | von Neumann assumes uniform unbounded/periodic grid |
| 58 | c41 qb6 mc | accepted | D held fixed during refinement |
| 59 | c41 qb6 tf | accepted | D held fixed during refinement |
| 60 | c42 qb5 base1 tf | accepted | b>0 (exclude k_z=0); key unchanged |
| 61 | c43 qb4 base2 mc | accepted | ADI alternates successive directional substeps |
| 62 | c44 qb4 base1 mc | accepted | option C rewritten; key A,C unchanged |
| 63 | c44 qb4 base2 mc | accepted | impermeable/periodic boundary condition added |
| 67 | c47 qb2 mc | accepted | option D names forward Euler |
| 68 | c47 qb8 base2 mc | accepted | only artificial downstream BC absent; physical inflow remains |
| 69 | c47 qb8 base2 tf | accepted | same |
| 70 | c48 qb1 mc | accepted | combined update equation added |
| 71 | c48 qb1 tf | accepted | combined update equation added |
| 72 | c48 qb2 tf | accepted | asymptotic refinement condition |
| 73 | c48 qb3 mc | accepted | A>=0, K>=0; sufficiency stated |
| 74 | c48 qb3 sc | accepted | A>=0, K>=0; sufficiency stated |
| 75 | c48 qb4 base2 mc | accepted | A>=0, K>=0 |
| 76 | c48 qb4 base2 tf | accepted | A>=0, K>=0 |
| 77 | c48 qb5 base1 mc | accepted | strict monotonicity vs positivity; C false; **key -> A,B** |
| 78 | c48 qb5 base2 mc | accepted | u>0, A>0, K>=0, Pe>0 |
| 79 | c48 qb5 base2 tf | accepted | u>0, A>0, K>=0, Pe>0 |
| 80 | c49 qb2 base1 mc | accepted | incompressible flow assumption |
| 82 | c49 qb6 tf | accepted | "no extra storage" = no third array |
| 83 | c49 qb7 base2 mc | accepted | define cost baseline |
| 84 | c49 qb9 tf | accepted | uniform-state preservation distinct from global conservation |

## Implementation and scope

- Script: `scripts/apply-ds-critique-fixes.js` (`--apply`); structured patches with assertions; rewrites `section-questions.jsonl` and `section-questions/*.json` mirrors; touched list in `ds-critique-touched-ids.json`.
- **58 items changed** in total (36 DS-wrong critique items + 22 same-family siblings for consistency: c40 qb3 sc, c41 qb6, c43 qb4 base2 tf/sc, c44 qb4 base1/base2/base3 siblings, c47 qb2, c48 qb3/qb4/qb5 siblings, c49 qb2/qb6/qb9 siblings, etc.). Exact list in `ds-critique-touched-ids.json`.
- Notation legends for all 58 changed items were regenerated with the item-aware LLM notation audit (`repair-notation.js`, 58/58 applied, 0 failures).
- Key/optionTruth/key consistency checked: 0 errors.
- Only key change: `c48::qb5::base1::mc` key `["A","B","C"] → ["A","B"]`; DS's original A,B now matches the corrected key, while Qwen's A,B,C becomes wrong under the corrected key. The active eval/audit rows must be refreshed for changed snapshots in the benchmark refresh step.

## Verification

- `node --check scripts/apply-ds-critique-fixes.js`.
- Post-apply consistency check over the 58 items: 0 key/optionTruth mismatches, 0 duplicate assumptions.
- `npm test` suite and browser tests are run again after all workflow changes.

## Active benchmark refresh after the fixes (2027-01-02 ~01:22–01:30 UTC)

Because the 58 corrected items had frozen results from the old wording, they were **re-evaluated** (both models, new eval `section-ch2-6-critique-refresh-v1`, 58×2=116 rows, frozen row snapshot of the corrected items) and the 116 rows were merged into the active eval `section-ch2-6-benchmark-eval-v2` with `scripts/merge-supplement-rows.js` (replaced=116, added=0).

- Verdict changes on the 58 corrected items: **36 cells** — DS: 23 wrong→correct, 1 correct→wrong; Qwen: 10 wrong→correct, 2 correct→wrong.
- Only key change as before: `c48::qb5::base1::mc` (`A,B,C`→`A,B`): DS now correct, Qwen now wrong.
- While re-auditing the refreshed active set, one **pre-existing** item was found source-conflicting and retired: `c31::qb4::tf` (Ch4.2). Source prose after Eq. (4.10) says the displayed Smagorinsky expression is *not* rotation-invariant, while tensor algebra shows the displayed root equals $S:S$ and is invariant. DS answered false; the DS audit marked a source-vs-key conflict. The item is now `excludedFromActiveEval: true` (reason recorded), its two result rows and questionId were removed, and active scope is **787** objective questions. This is separate from the 36 user critique items.
- After refresh: **DS 726/787 (92.2%, 61 wrong); Qwen 674/787 (85.6%, 113 wrong)**.
- `scripts/analyze-ds-errors.js`: DS post-analysis 61/61 non-correct: model 61, question 0, both 0, unclassified 0; stale 0; questionIds [].
- `scripts/analyze-qwen-wrong-answers.js`: Qwen 113/113 wrong confirmed LLM errors; allLlmErrors=true.
- Three-round double-check on refreshed wrongs: 146 wrong questions / 174 wrong cells → 292 retests + 54 third-round calls; 0 errors; 128 same-model double-wrong agreement cells; 149 same-model final-wrong cells (LLM wrong); 25 overturned cells; 31 both-final-wrong questions; 92 cross-model mixed; 54 third-round disagreements resolved. Full report: `docs/double-check-wrong-answers-2027-01-02.md`.

# Notation legend audit and repair (Ch2–6, 2027-01-02)

## Trigger

`Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc` (rotating-frame absolute velocity) had

- `$U$ — horizontal velocity scale` (wrong: in this item $U$ is the x-component of the **absolute velocity**);
- **`$V$` missing entirely**;
- generic `$x,y,z$`/`$u,v,w$` with unused `z`,`w` in a 2-D item.

## Root cause

`scripts/add-ch1-6-notation.js` was a generic symbol dictionary: it scanned for the *letters* and applied a fixed textbook default regardless of the item's actual notation. It had no `V` entry, no local definition extraction and no coverage check. Consequences found in the Ch2–6 set:

| Item | Old notation defect | Corrected |
|---|---|---|
| `c13::qb3::base1::mc` (and the other 9 `c13::qb3` items) | `V` missing; `U` = "horizontal velocity scale"; unused `z`,`w` | `$U$`/`$V$` = x/y components of absolute velocity in rotating basis; only `$x,y$`, `$u,v$`, `$\Omega$` etc. |
| `c13::qb3::base2::sc` | `a`,`b`,`V` missing; `U` wrong | `a,b` = relative acceleration components; `U,V` absolute-velocity components |
| `c44::qb2::tf` | `S` = "salinity" (actually source term); `c` = "phase speed" (actually concentration); `K` missing | `S` source term; `c` scalar concentration; `K` linear decay coefficient |
| `c15::qb2::base2::tf` | `p` = pressure (actually $T_p$ period); `T` = temperature; `φ` = latitude (actually phase); `f=2Ω sinφ` (actually $f=2Ω$); `V` missing | $T_p$ orbital period, $T_a$ ambient period, $\phi$ phase angle, $f=2\Omega$, $V$ amplitude |
| `c19::qb4::base1::tf` | `T` = temperature (actually fixed final time); `C` missing | `T` fixed final time; `C` norm-bound constant; `n` time-step index |
| `c13::qb2::base1::mc` | `i` = grid-cell index (actually rotating basis vector); `X,Y,I,J` missing | inertial axes $X,Y$; rotating axes $x,y$; unit vectors $\mathbf I,\mathbf J$ and $\mathbf i,\mathbf j$ |
| `c38::qb3::base1::tf` | `T` = temperature; `L` and `ε` missing | `L` length dimension, `T` time dimension, `ε` energy supply/dissipation rate per unit mass |
| `c39::qb1::tf` | `c` = phase speed (actually concentration); `q` = heat/density flux (actually net flux); `c1,c2,Δc, mathring u` missing | concentration values/difference, net flux, eddy velocity magnitude |
| `c36::qb3::base1::tf` (boundary heuristic) | `p` = pressure, `q` = heat flux (in fact truncation orders; after earlier override only `Δx` needed) | only `$\\Delta x$` grid spacing |
| `c27::qb6` etc. | bare `\\kappa` / `C` / `D` / `K` missing while assumptions used them | every meaningful symbol now listed or explicitly left to assumptions |

Counts before repair: **585 / 1,314** Ch2–6 block-QA items were missing at least one meaningful symbol under deterministic coverage; generic definitions changed included `rotation rate` (80), `$f=2Ω\sin\varphi$ — Coriolis parameter` (25), `gas constant` (19), `horizontal velocity scale` (11), `gravitational acceleration` (11), `latitude` (10), `time` (8) — not all of those were wrong, but all were fixed generic defaults rather than item-aware entries.

## Fix

- New prompt `config/prompts/notation-repair.md`: generate symbols from **this item's** stem/options/assumptions; explicit pitfalls (U/V absolute velocity, S source, c concentration, T period, p period/order, φ phase, basis i/j, f=2Ω on a plane, etc.); exclude unused symbols.
- New script `scripts/repair-notation.js`:
  - runs the LLM per item (DeepSeek V4.1 Flash, concurrency 8), validates symbol coverage deterministically, sends missing-symbol feedback on retries;
  - renders the same `Notation / Assumptions` markdown panel, writes `notationSymbols`, `notationAssumptions`, `notation`, `notationSource = "llm-notation-audit-2027-01-02"`;
  - syncs `section-questions/` mirrors (it does **not** overwrite evaluation result rows: those are the frozen snapshot models were actually evaluated against; restored from the original eval for audits/double-check);
  - writes `notation-repair-summary.json`.
- `scripts/add-ch1-6-notation.js` is now guarded: it will not overwrite an `llm-notation-audit-*` legend unless `--force` is passed.
- `getEvaluationDashboard()` now prefers the current `section-questions.jsonl` notation over the row-stored copy, so all repaired panels show up immediately; audits and the double-check read the frozen row snapshot instead.

## Verification

- Scope: **1,314** Ch2–6 block-QA items (788 active objective + 526 QA/trap/base items); **1,314 / 1,314** repaired by LLM audit (initial automation retries + retry of failures; final 0 failed).
- Coverage check after repair: **0** active items missing a meaningful symbol; **75** active objective items have no mathematical symbols at all and say “No mathematical symbols are used in this item.”; average 7.0 symbols per active objective item.
- `c13::qb3::base1::mc` now reads:
  - `$x,y$ — rotating-frame coordinates`
  - `$u$ — relative velocity component in the rotating $x$-direction, $u=dx/dt$`
  - `$v$ — relative velocity component in the rotating $y$-direction, $v=dy/dt$`
  - `$U$ — x-component of the absolute velocity expressed in the rotating basis`
  - `$V$ — y-component of the absolute velocity expressed in the rotating basis`
  - `$\Omega$ — constant counterclockwise angular velocity of the rotating frame`
- Dashboard API and live page verified: the rotating-frame item now shows `V` and the corrected `U` / no "horizontal velocity scale".

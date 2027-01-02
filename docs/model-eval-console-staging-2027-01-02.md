# Model Eval staged console + collapsed benchmark notation (2027-01-02)

## Summary

Model Eval console edits now act as a staged view. Changing a filter, the
search text or a display control updates the console immediately and persists
the view to `localStorage` (`eclModelEvalConsoleV2`), but analytics, the
results board, the benchmark list and any inspector stay on the last rendered
snapshot until the user clicks the new console **Refresh** button.

The benchmark `Variables & assumptions / 变量与假设说明` block is now collapsed
by default and expands on summary click.

## Files changed

- `src/web/public/app.js`
- `src/web/public/styles.css`
- `tests/browser/eval-ui.test.js`
- `docs/model-eval-console-staging-2027-01-02.md` (this document)

## Staged console behavior

- `state.evalView` remains the live/staged console view. `state.evalRenderedView`
  is a snapshot of the adopted view used for the last full render.
- Staged controls: books, question types, chapters, models, Right/Wrong
  verdicts, focus, search, display mode (`Merged` / `Separated`) and group-by.
  Their active states update immediately, and the staged view is written to
  `localStorage` right away.
- Console edits only redraw `#evalConsole`; they do not call the dashboard API
  and do not redraw analytics, the board, benchmark cards or the inspector.
- An `Unapplied changes · press Refresh to apply` indicator
  (`#evalConsolePending`) appears while staged fields differ from the rendered
  snapshot.
- `#evalConsoleRefresh` (in the console header) calls the full
  `evalLoadAndRender`: it fetches `/api/eval/dashboard` with the staged view,
  adopts the dashboard, snapshots the rendered view, updates selection/fallback
  cell and renders the whole Model Eval shell. The pending indicator clears.
- The rendered tested-question count (`#evalCommonCount`) and the console's
  selection counts stay on the last rendered state until Refresh, so the count
  never describes a different question set than the board below it.
- Existing `#evalReloadButton` (Analytics) and `#evalBoardRefresh` (board)
  Refresh buttons still work; each performs a full load/render and therefore
  applies the staged view too.
- Background polling is paused while console changes are pending, so a poll
  tick can never apply staged filters implicitly. Once refreshed, polling
  resumes if a run is active.
- Pagination (`data-eval-page`) updates both the staged and rendered page and
  re-renders without fetching, so benchmark page navigation still works and
  keeps rendered filters. Cell selection updates both snapshots and the
  inspector; Select all / Clear operate on the currently rendered wrong board
  and run settings remain bound after console-only redraws.
- Switching the output root (`Load workspace`), starting an evaluation or
  navigating between Model Eval tabs performs a normal full load and therefore
  adopts the staged view.

## Benchmark notation

- Removed the `open` attribute from
  `<details class="eval-bench-notation">` in `evalBenchmarkCardHtml`.
- The block still renders only when notation HTML exists; its summary text is
  unchanged (`Variables & assumptions / 变量与假设说明`), and clicking the
  summary expands it natively.

## Browser tests

`tests/browser/eval-ui.test.js`:

- Extracted `openEvalFixture()` so each browser test gets an isolated static
  server, mocked API and Playwright page.
- Adapted the existing Model Eval flow so every console chip change is
  followed by a `#evalConsoleRefresh` click before board assertions
  (`waitForCommon` then checks cards, badges, labels and persistence).
- Added `browser: Model Eval console edits stay staged until console Refresh`:
  - clicking a model chip flips `.eval-chip.active` and `aria-pressed`
    immediately, stores the staged view, increments no dashboard request and
    leaves `#evalBoard` / `#evalAnalytics` HTML and cards byte-for-byte
    unchanged;
  - `#evalConsoleRefresh` fetches and updates cards, count and pending state;
  - search input and display segment changes are staged the same way and apply
    only after Refresh;
  - existing `#evalReloadButton` and `#evalBoardRefresh` still fetch and apply
    the staged view.
- Added `browser: benchmark notation details is collapsed until its summary is
  clicked`: verifies `details.open === false`, content hidden, summary text,
  and expansion after clicking the summary.
- Kept the default-English assertions in the main Model Eval flow.

### Test results (2027-01-02)

- `node --test tests/browser/eval-ui.test.js`: **3 tests, 3 pass, 0 fail**
  (`duration_ms` 3010.512333).
- `npm run test:browser`: **4 tests, 3 pass, 1 fail**.
  - Pass: all three Model Eval browser tests above.
  - Fail: pre-existing `tests/browser/ui.test.js:54`
    (`browser: dashboard, config save, graph, preview, run monitor, overview
    and statistics`) times out at `tests/browser/ui.test.js:237` waiting for
    `a[href="#/artifacts/questions"]`. The same failure was reproduced on the
    unmodified baseline before any changes; the current navigation in
    `app.js` no longer renders that legacy link (the route itself still
    redirects to Benchmark). `ui.test.js` is outside this task's write scope.
- `npm test`: **124 tests, 124 pass, 0 fail** (`duration_ms` 9110.061875).
- Manual pagination check with a 25-question fixture: benchmark page 1 showed
  20 cards, clicking Next showed the remaining 5 as page 2 with no extra
  dashboard request; Select all / Clear updated selection and `#evalStart`
  state correctly; a staged search applied only after console Refresh.

## Notes

- No commit or push was made.

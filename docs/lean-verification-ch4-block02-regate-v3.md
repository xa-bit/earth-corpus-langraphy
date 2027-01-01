> Historical note: this run used the first-pass key string with uppercase `R` at position 19 (`…_RZcb…`), which OpenCode rejected with 401. The corrected key uses lowercase `r` (`…_rZcb…`); see [opencode-key-switching.md](opencode-key-switching.md) and the successful rerun [lean-verification-ch4-block02-regate-v4.md](lean-verification-ch4-block02-regate-v4.md).

# Lean math verification — ch4-block02-regate-v3

Generated: 2027-01-01T15:01:05.629Z · model: `deepseek-v4.1-flash` · snapshot: `296de181da3f` · prompt: `61d38445f395877d`

Scope: **10 items** of 4.1 · gateOk: **false** · gateStatus: **fail** · coverageComplete: **true**

| status | count |
|---|---:|
| pass | 0 |
| pass_with_gaps | 0 |
| fail | 0 |
| needs_lean_formalization | 0 |
| error | 10 |

## Method

- Loads textbook-lean kernel-verified equations for each item's section (statement, Lean theorem, assumptions with physical vs formalization side-condition flags, limitations, semantic-review status, derivation pointer).
- One Lean-grounded math audit per item: which verified equations are used; expression match; public-stem preconditions vs Lean assumptions; derivation/claim vs verified statement; key/option consistency.
- Deterministic coverage gates: cited equation numbers unknown → fail; math item with no verified use → `needs_lean_formalization` (unless no math dependence); unverified citations alongside verified use → `pass_with_gaps`.
- The gate never passes a math item without a kernel-verified Lean component; failures are routed back to artifact repair (`repair-quality-defects.js`) or generation-prompt fixes.
- Deterministic reconciliation: the harness computes the expected required-hypothesis set from used verified equations; omitted checks become `audit_gaps`, `stated_in_public:true` requires a verbatim `public_evidence` substring in the public stem, and `kernel_verified_derivation` is coerced to false unless every equation it depends on is semantic-reviewed. Source-supported but semantically blocked derivations yield `pass_with_gaps` (`semantic_gaps`), not a full Lean pass.

| section | pass | pass_with_gaps | fail | needs_lean_formalization | error |
|---|---:|---:|---:|---:|---:|
| 4.1 | 0 | 0 | 0 | 0 | 10 |

## Gate findings

### c30::qb2::base1 — error (qa, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base1::trap — error (counterexample, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base1::tf — error (trueFalse, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base1::sc — error (singleChoice, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base1::mc — error (multiChoice, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### c30::qb2::base2 — error (qa, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base2::trap — error (counterexample, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base2::tf — error (trueFalse, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base2::sc — error (singleChoice, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

### qb2::base2::mc — error (multiChoice, 4.1) — coverage: unknown

- error: LLM 调用失败 (deepseek-v4.1-flash): HTTP 401: {"error":{"type":"authentication_error","message":"Invalid credential"}}
- audit reason: gate call failed

## Per-item overview

| questionId | kind | section | status | coverage | used verified | defects |
|---|---|---|---|---|---|---|
| c30::qb2::base1 | qa | 4.1 | error | unknown | — | — |
| qb2::base1::trap | counterexample | 4.1 | error | unknown | — | — |
| qb2::base1::tf | trueFalse | 4.1 | error | unknown | — | — |
| qb2::base1::sc | singleChoice | 4.1 | error | unknown | — | — |
| qb2::base1::mc | multiChoice | 4.1 | error | unknown | — | — |
| c30::qb2::base2 | qa | 4.1 | error | unknown | — | — |
| qb2::base2::trap | counterexample | 4.1 | error | unknown | — | — |
| qb2::base2::tf | trueFalse | 4.1 | error | unknown | — | — |
| qb2::base2::sc | singleChoice | 4.1 | error | unknown | — | — |
| qb2::base2::mc | multiChoice | 4.1 | error | unknown | — | — |

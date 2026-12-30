# Textbook-error registry — review report

Book: `Introduction to Geophysical Fluid Dynamics` · registry: `Introduction to Geophysical Fluid Dynamics/earth corpus graphy/textbook-errors.jsonl` · generated: 2026-12-30T15:33:59Z

Policy: **objective correctness of generated items takes priority over matching the textbook**. The source text is never mutated; each entry marks the wrong span (highlighted in the web UI) and guards answer/thinking generation via `known_source_errors`.

| errorId | status | chunk | section | affected items |
|---|---|---|---|---|
| `texerr-e0010109` | repair_applied | c113 | 16.5 | `Introduction to Geophysical Fluid Dynamics::c113::qb6::base1`, `c113::qb6::base1::tf`, `c113::qb6::base1::mc` |

## texerr-e0010109 — repair_applied

- **Chunk/section:** Introduction to Geophysical Fluid Dynamics::c113 (16.5) · block 6
- **Detected by:** manual review
- **Wrong source text:**

```
with the lower bound approached by the longest wave $(k_x^2 + k_y^2 \to \infty)$
```

- **Corrected text (used by items):**

```
with the lower bound approached by the longest wave $(k_x^2 + k_y^2 \to 0)$
```

- **Explanation:** see registry
- **Affected items:**
  - `Introduction to Geophysical Fluid Dynamics::c113::qb6::base1`
  - `Introduction to Geophysical Fluid Dynamics::c113::qb6::base1::tf`
  - `Introduction to Geophysical Fluid Dynamics::c113::qb6::base1::mc`

---


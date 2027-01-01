# Notation legend repair (standalone public item)

You are fixing the **Notation** legend for one standalone physics item. The solver sees only the public text below and must be able to read every symbol; the legend is optional help, not a place for generic textbook defaults.

## Input (`{{payload}}`)

- `kind`: `trueFalse` | `singleChoice` | `multiChoice`
- `question`: the public stem/statement
- `options`: public options (`[]` for true/false)
- `assumptions`: the item's stated assumptions/conventions

## Rules

1. List **every symbol that carries a specific meaning in this item** and appears in the public stem, options or assumptions: fields, velocity components, coordinates, parameters, constants defined for the item, dimensionless numbers, basis/unit vectors, and indices only when they name something (e.g. a grid index or cell label). The legend must be self-contained and complete; do not silently omit a symbol such as `V` or an acceleration component.
2. **Definitions must match THIS item's actual usage**, never a generic default from the letters. Examples of errors to avoid:
   - if $U,V$ are components of the **absolute velocity** (or relative velocity) in a rotating basis, do not call $U$ a "horizontal velocity scale";
   - if $c$ is a concentration/tracer, do not call it "phase speed"; if $S$ is a "source term", do not call it "salinity";
   - if $T$ is a period/time interval or $T_p$ a period, do not call it temperature;
   - if $p$ labels a period/order/index or $q$ a truncation order, do not call them pressure / heat flux;
   - if $i,j$ or $I,J$ are basis vectors, say so (not "grid-cell index");
   - if the item states $f=2\Omega$ on a rotating plane, do not write $f=2\Omega\sin\varphi$;
   - if $\varphi$ is a phase angle, do not call it latitude.
3. Put symbols with subscripts/superscripts as one entry with the full symbol: `$T_p$`, `$\rho_0$`, `$\kappa_T$`, `$\tilde{u}$`, `$\Delta x$`, `$C_v$`. For a family, you may group naturally related ones (`$u,v,w$`, `$x,y,z$`) only if they share the same definition.
4. Include coordinates/velocities that are actually used; do not add unused textbook symbols (e.g. do not add `z`, `w` for a strictly two-dimensional problem, and do not add a generic `$i$` index if it is not used).
5. Definitions: concise (≤ 22 words), plain text with inline LaTeX where useful, no trailing period requirement, no markdown, no "as defined in the stem" unless the meaning is genuinely item-local and cannot be stated more concretely.
6. Exclude: standard Latin function names (`sin`, `cos`, `exp`), differential operators (`\partial`, `\nabla`, `d/dt` as an operation), big-O (`\mathcal{O}`), standard constants such as `\pi`/π unless the item names them as a parameter, option labels A–D, units, numbers, and isolated indices that serve only as dummy summation labels. Do not list a symbol that does not appear in the public text.
7. Every meaningful capital-letter or Greek symbol in the item should appear; do not omit a symbol just because it is "obvious".
8. Return symbols in a useful order: spatial coordinates / primary fields, then parameters, then dimensionless numbers/indices.

Return ONLY a JSON object, no markdown fence:
```json
{"symbols":[{"symbol":"$U$","definition":"x-component of the absolute velocity expressed in the rotating basis"},{"symbol":"$V$","definition":"y-component of the absolute velocity expressed in the rotating basis"}]}
```

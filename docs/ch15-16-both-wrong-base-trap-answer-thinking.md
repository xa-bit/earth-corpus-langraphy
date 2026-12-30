# Ch. 15–16 both-wrong questions → base QA / trap QA Answer + Thinking

Evaluation: `section-ch13-16-block-qa-final-v5` · both-wrong models: `deepseek-v4.1-flash`, `qwen4` · aggregate rows: **86** · model: `deepseek-v4.1-flash` · prompt: `ch15-qa-answer-thinking`

New-production-line check: chapter 15 = all new-line (305); chapter 16 = all new-line (240).

Selection: **54** both-wrong objective questions → **43** unique base/trap pairs → **86** generated items (43 base + 43 trap).

Extra aggregate: `docs/ch15-16-both-wrong-base-trap-answer-thinking.jsonl` (one JSON object per item with question, thinking, answer, both-wrong objective triggers and math-audit metadata).

## Math audit (2026-12-30)

An independent math audit reviewed 10 claimed error groups. **20 generated items were corrected** in both this aggregate and the canonical step07/step08/question rows/previews (metadata `mathAudit`); 4 claims were only partially true or misattributed and are recorded with the exact verdict in [ch15-16-math-audit-verdicts.md](ch15-16-math-audit-verdicts.md). Highlights: Jacobian constraint algebra corrected ($\alpha+2\beta=1$, not $\alpha=\beta$); $\sum\psi J$ and $\sum qJ$ conservation families separated; QG balance corrected to $(UL/L)(Q/L)=UQ/L$; $\rho_0$ restored in $\Delta PE$, $\Delta KE$; gradient-ratio and thermal-wind sign fixes; constrained second-variation proof replaces the invalid positive-definiteness inference. Upstream source/reference answers that carry these defects are listed in the audit verdicts.

## New-production-line confirmation (Chapters 15–16)

| Chapter | Questions | Unique IDs | generationType | questionSetVersion | blockIndex | baseQuestionId | Evaluated objective | All new-line |
|---|---:|---:|---|---|---:|---:|---:|---|
| 15 | 305 | 305 | `chapter14-15-block-qa-round` | `block-qa-v2` | 305 | 305 | 183 | YES |
| 16 | 240 | 240 | `chapter14-15-block-qa-round` | `block-qa-v2` | 240 | 240 | 144 | YES |

Both-wrong by chapter: {"15":28,"16":26}; by kind: {"trueFalse":19,"singleChoice":10,"multiChoice":25}; base/trap pairs by chapter: {"15":22,"16":21}.

Defective trap metadata flagged: **1** (`Introduction to Geophysical Fluid Dynamics::c112::qb3::base2::trap`). These upstream trap rows say there is no false premise and their reference answer affirms the statement as correct; their generated answer/thinking correctly affirm the statement.

Quality gates: deterministic checks (length, source/meta leakage, balanced LaTeX, numbered steps, thermal-wind sign, Jacobian family conditions) → independent LLM referee (`ch15-qa-artifact-review`) → human math audit with corrections listed above. Regenerate report: `node scripts/render-ch15-16-both-wrong-report.js`.

Artifacts updated:

- `step 07-answer/section-chunks-review-v1/answers.jsonl`
- `step 08-thinking/section-chunks-review-v1/thinking.jsonl`
- `step 04-knowledge-questions/section-chunks-review-v1/section-questions.jsonl` (question / referenceAnswer / answer / thinking / status)

## Summary

| # | Type | Question ID | Answer | Thinking | Review | Math audit |
|---|---|---|---:|---:|---|---|
| 1 | base_qa | `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2` | 876 | 1247 | passed | corrected |
| 2 | trap_qa | `c104::qb3::base2::trap` | 834 | 1487 | passed | corrected |
| 3 | base_qa | `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3` | 1084 | 1765 | passed | corrected |
| 4 | trap_qa | `c104::qb3::base3::trap` | 820 | 1481 | passed | — |
| 5 | base_qa | `Introduction to Geophysical Fluid Dynamics::c104::qb4::base2` | 701 | 1173 | passed | — |
| 6 | trap_qa | `c104::qb4::base2::trap` | 613 | 1284 | passed | — |
| 7 | base_qa | `Introduction to Geophysical Fluid Dynamics::c104::qb5::base2` | 1313 | 1868 | passed | — |
| 8 | trap_qa | `c104::qb5::base2::trap` | 915 | 1978 | passed | — |
| 9 | base_qa | `Introduction to Geophysical Fluid Dynamics::c105::qb1::base` | 834 | 1130 | passed | corrected |
| 10 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c105::qb1::trap` | 612 | 1059 | passed | corrected |
| 11 | base_qa | `Introduction to Geophysical Fluid Dynamics::c105::qb3::base1` | 1477 | 2029 | passed | corrected |
| 12 | trap_qa | `c105::qb3::base1::trap` | 808 | 1720 | passed | corrected |
| 13 | base_qa | `Introduction to Geophysical Fluid Dynamics::c105::qb3::base2` | 1038 | 1620 | passed | corrected |
| 14 | trap_qa | `c105::qb3::base2::trap` | 548 | 1631 | passed | corrected |
| 15 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb1::base1` | 689 | 1281 | passed | — |
| 16 | trap_qa | `c106::qb1::base1::trap` | 661 | 1407 | passed | — |
| 17 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb2::base3` | 677 | 885 | passed | — |
| 18 | trap_qa | `c106::qb2::base3::trap` | 456 | 930 | passed | — |
| 19 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1` | 1237 | 2145 | passed | — |
| 20 | trap_qa | `c106::qb4::base1::trap` | 619 | 1626 | passed | — |
| 21 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb5::base` | 929 | 1601 | passed | — |
| 22 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb5::trap` | 821 | 1979 | passed | — |
| 23 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb7::base2` | 806 | 1307 | passed | — |
| 24 | trap_qa | `c106::qb7::base2::trap` | 701 | 1215 | passed | — |
| 25 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb8::base1` | 793 | 1548 | passed | — |
| 26 | trap_qa | `c106::qb8::base1::trap` | 653 | 1096 | passed | — |
| 27 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb8::base2` | 856 | 1096 | passed | — |
| 28 | trap_qa | `c106::qb8::base2::trap` | 356 | 844 | passed | — |
| 29 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb9::base1` | 748 | 1237 | passed | — |
| 30 | trap_qa | `c106::qb9::base1::trap` | 476 | 913 | passed | — |
| 31 | base_qa | `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2` | 917 | 1360 | passed | — |
| 32 | trap_qa | `c106::qb9::base2::trap` | 735 | 1354 | passed | — |
| 33 | base_qa | `Introduction to Geophysical Fluid Dynamics::c107::qb3::base2` | 1002 | 1528 | passed | — |
| 34 | trap_qa | `c107::qb3::base2::trap` | 759 | 1525 | passed | — |
| 35 | base_qa | `Introduction to Geophysical Fluid Dynamics::c107::qb5::base2` | 849 | 1603 | passed | — |
| 36 | trap_qa | `c107::qb5::base2::trap` | 795 | 1328 | passed | — |
| 37 | base_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb2::base` | 1157 | 1540 | passed | — |
| 38 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb2::trap` | 782 | 1536 | passed | — |
| 39 | base_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb3::base` | 1118 | 1730 | passed | — |
| 40 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb3::trap` | 1149 | 1547 | passed | — |
| 41 | base_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb4::base2` | 1328 | 2050 | passed | corrected |
| 42 | trap_qa | `c108::qb4::base2::trap` | 745 | 1450 | passed | — |
| 43 | base_qa | `Introduction to Geophysical Fluid Dynamics::c108::qb7::base1` | 1002 | 1585 | passed | — |
| 44 | trap_qa | `c108::qb7::base1::trap` | 713 | 1421 | passed | — |
| 45 | base_qa | `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2` | 616 | 1057 | passed | — |
| 46 | trap_qa | `c109::qb3::base2::trap` | 493 | 1192 | passed | — |
| 47 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb1::base1` | 812 | 1207 | passed | — |
| 48 | trap_qa | `c110::qb1::base1::trap` | 625 | 1197 | passed | — |
| 49 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb4::base` | 1504 | 2587 | passed | — |
| 50 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb4::trap` | 631 | 1685 | passed | — |
| 51 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb5::base2` | 1612 | 2320 | passed | — |
| 52 | trap_qa | `c110::qb5::base2::trap` | 1245 | 1234 | passed | — |
| 53 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb6::base1` | 1476 | 1819 | passed | corrected |
| 54 | trap_qa | `c110::qb6::base1::trap` | 670 | 1643 | passed | corrected |
| 55 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb6::base2` | 1503 | 1970 | passed | — |
| 56 | trap_qa | `c110::qb6::base2::trap` | 535 | 1245 | passed | — |
| 57 | base_qa | `Introduction to Geophysical Fluid Dynamics::c110::qb7::base2` | 1103 | 1332 | passed | — |
| 58 | trap_qa | `c110::qb7::base2::trap` | 819 | 1566 | passed | — |
| 59 | base_qa | `Introduction to Geophysical Fluid Dynamics::c111::qb1::base2` | 544 | 837 | passed | — |
| 60 | trap_qa | `c111::qb1::base2::trap` | 496 | 950 | passed | — |
| 61 | base_qa | `Introduction to Geophysical Fluid Dynamics::c111::qb1::base3` | 814 | 1331 | passed | — |
| 62 | trap_qa | `c111::qb1::base3::trap` | 559 | 1417 | passed | — |
| 63 | base_qa | `Introduction to Geophysical Fluid Dynamics::c111::qb3::base1` | 720 | 1249 | passed | corrected |
| 64 | trap_qa | `c111::qb3::base1::trap` | 624 | 1304 | passed | corrected |
| 65 | base_qa | `Introduction to Geophysical Fluid Dynamics::c112::qb3::base2` | 621 | 916 | passed | — |
| 66 | trap_qa | `c112::qb3::base2::trap` | 713 | 1422 | passed | — |
| 67 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb1::base` | 944 | 1793 | passed | — |
| 68 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb1::trap` | 816 | 1695 | passed | — |
| 69 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb3::base` | 914 | 1199 | passed | — |
| 70 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb3::trap` | 797 | 1513 | passed | — |
| 71 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb5::base1` | 1003 | 1915 | passed | — |
| 72 | trap_qa | `c113::qb5::base1::trap` | 1180 | 1532 | passed | — |
| 73 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2` | 934 | 1845 | passed | — |
| 74 | trap_qa | `c113::qb6::base2::trap` | 660 | 995 | passed | — |
| 75 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb7::base` | 1116 | 1723 | passed | — |
| 76 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb7::trap` | 935 | 2082 | passed | — |
| 77 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb8::base` | 979 | 1161 | passed | corrected |
| 78 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb8::trap` | 730 | 1243 | passed | corrected |
| 79 | base_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb9::base` | 1254 | 1581 | passed | — |
| 80 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c113::qb9::trap` | 889 | 1367 | passed | — |
| 81 | base_qa | `Introduction to Geophysical Fluid Dynamics::c114::qb3::base` | 1594 | 2373 | passed | corrected |
| 82 | trap_qa | `Introduction to Geophysical Fluid Dynamics::c114::qb3::trap` | 1196 | 1975 | passed | corrected |
| 83 | base_qa | `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1` | 1190 | 1409 | passed | corrected |
| 84 | trap_qa | `c114::qb4::base1::trap` | 688 | 1370 | passed | corrected |
| 85 | base_qa | `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2` | 531 | 882 | passed | — |
| 86 | trap_qa | `c114::qb4::base2::trap` | 657 | 1050 | passed | — |

## 1. base_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, consider the light layer after geostrophic adjustment is complete, so all time derivatives vanish. The layer has $h=0$ at one point (the front) and the continuity equation is $\partial h/\partial t+\partial(hu)/\partial x=0$. Show that $u=0$ wherever $h>0$ (explaining why the front condition fixes the constant value of $hu$), state what the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ then implies, and write the remaining momentum balance relating $v$ and $h$.

**Math audit (ch15-16-math-audit-v1):** u=0 at the single front point does not follow from hu=0; restrict to h>0 and invoke continuity for the boundary point.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2::mc`

**Answer:**

At the adjusted steady state, $\partial h/\partial t=0$, so the continuity equation $\partial h/\partial t+\partial(hu)/\partial x=0$ reduces to $\partial(hu)/\partial x=0$; hence $hu$ is a constant in $x$. Because $h=0$ at the front, that constant must vanish, so $hu=0$ everywhere. Wherever $h>0$ this gives $u=0$; at the single front point $h=0$, the product $hu=0$ holds for any finite $u$, so $u$ there is not determined by this argument (continuity of the adjusted velocity gives the limiting value $u=0$). With $\partial v/\partial t=0$ and $u=0$, the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ collapses to $0=0$, so it supplies no further constraint. The remaining $u$-momentum equation reduces to the geostrophic balance $-fv=-g'\,dh/dx$, i.e. $fv=g'\,dh/dx$, which relates the along-front velocity $v$ to the slope of the interface.

**Thinking:**

1. The steady state means all time derivatives vanish: $\partial h/\partial t=0$, $\partial u/\partial t=0$, $\partial v/\partial t=0$.
2. Continuity $\partial h/\partial t+\partial(hu)/\partial x=0$ then gives $\partial(hu)/\partial x=0$, so $hu=C$ is independent of $x$.
3. At the front $h=0$, so $C=0$; therefore $hu=0$ everywhere, and since $h>0$ in the layer, $u=0$ throughout the fluid. At the single front point $h=0$ the product $hu=0$ holds for any finite $u$; the value there follows only from continuity of the adjusted velocity (or a kinematic boundary condition).
4. Substituting $\partial v/\partial t=0$ and $u=0$ into the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ gives $0=0$: the equation is identically satisfied and gives no information about $v$ or $h$.
5. The $u$-momentum equation, with time derivatives and $u$-advection gone, leaves the Coriolis force balanced by the reduced-gravity pressure gradient: $-fv=-g'\,dh/dx$, equivalently $fv=g'\,dh/dx$.
6. This single relation between $v$ and $h$ is supplemented by potential-vorticity conservation, $(f+\partial v/\partial x)/h=f/H$, which carries the initial uniform-$q$ information into the final state and makes the steady problem linear.

---

## 2. trap_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2::trap`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, once geostrophic adjustment is complete and all time derivatives vanish, the continuity equation $\partial h/\partial t+\partial(hu)/\partial x=0$ requires only that $hu$ be a nonzero constant, so the cross-front velocity $u$ remains nonzero and the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ supplies a nontrivial balance for $v$.

**Math audit (ch15-16-math-audit-v1):** same boundary-point overstatement: state u=0 on h>0 and justify the front value by continuity.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c104::qb3::base2::mc`

**Answer:**

The claim is incorrect. Once adjustment is complete and all time derivatives vanish, the continuity equation $\partial h/\partial t+\partial(hu)/\partial x=0$ reduces to $\partial(hu)/\partial x=0$, so $hu$ is constant in $x$; but because $h=0$ at the front, that constant must be zero, hence $u=0$ wherever $h>0$ (at the single front point $h=0$, $hu=0$ holds for any finite $u$; continuity of the adjusted velocity gives the limiting value $u=0$). With $u=0$ and $\partial v/\partial t=0$, the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ collapses to $0=0$ and supplies no balance at all. The surviving relation is the geostrophic balance from the $u$-momentum equation, $-fv=-g'\,dh/dx$, which together with the conserved potential vorticity $(f+\partial v/\partial x)/h=f/H$ determines $v$ and $h$.

**Thinking:**

1. In the reduced-gravity f-plane model the steady state means $\partial/\partial t=0$ for all fields, so the continuity equation $\partial h/\partial t+\partial(hu)/\partial x=0$ becomes $\partial(hu)/\partial x=0$, i.e. $hu=C$ with $C$ independent of $x$.
2. The front is defined by $h=0$ at some point; evaluating $hu=C$ there gives $0=C$, so $C=0$ and therefore $hu=0$ at every $x$. Wherever $h>0$ this forces $u=0$. At the single front point $h=0$, $hu=0$ is automatic for any finite $u$, so $u$ there is not fixed by this product; continuity of the adjusted velocity gives $u=0$ in the limit. The premise that $C$ is nonzero is the faulty step.
3. Substituting $u=0$ and $\partial v/\partial t=0$ into the $v$-momentum equation $\partial v/\partial t+u\,\partial v/\partial x+fu=0$ gives $0+0+0=0$, a trivial identity that constrains nothing; it does not supply a nontrivial balance for $v$.
4. The $u$-momentum equation, with $u=0$ and steady state, reduces to the geostrophic balance $-fv=-g'\,dh/dx$, which relates $v$ to the interface slope.
5. Because the initial state had $v=0$, $h=H$ and uniform potential vorticity $q=f/H$, conservation of potential vorticity gives $(f+\partial v/\partial x)/h=f/H$ at the final state as well.
6. The two linear relations $-fv=-g'\,dh/dx$ and $(f+\partial v/\partial x)/h=f/H$ form a closed linear system for $v(x)$ and $h(x)$, carrying the initial information into the adjusted state without solving the intermediate nonlinear evolution.

---

## 3. base_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, the adjusted state satisfies $u=0$, the geostrophic balance $-fv=-g'\,dh/dx$, and the conserved potential vorticity $(f+\partial v/\partial x)/h=f/H$ wherever $h>0$. Explain why these two relations together determine both $v$ and $h$, and why the resulting problem is linear even though the original governing equations are nonlinear.

**Math audit (ch15-16-math-audit-v1):** Thinking step 5 had a minus sign on v_x=(g'/f)h_xx; corrected sign and the corresponding v-ODE.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3::tf`, `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3::mc`

**Answer:**

At the adjusted state the flow is steady and $u=0$, so the only remaining momentum balance is geostrophic, $-fv=-g'\,dh/dx$, which is a single relation between the two unknowns $v$ and $h$. The conserved potential vorticity $(f+\partial v/\partial x)/h=f/H$ still holds at that state and supplies the second relation, carrying the initial uniform-$q$ information into the final profile. Eliminating $v$ via $v=(g'/f)\,dh/dx$ gives $\partial v/\partial x=(g'/f)\,d^2h/dx^2$, so the potential-vorticity relation becomes $f+(g'/f)\,d^2h/dx^2=(f/H)\,h$, i.e. $d^2h/dx^2-(f^2/g'H)\,h=-f^2/g'$, a linear second-order ODE for $h$ (equivalently, differentiating the geostrophic balance and substituting $h$ from the PV relation gives a linear ODE for $v$). The problem is linear because the two final-state relations are linear in $v$ and $h$ and the nonlinearities of the original time-dependent equations (advection terms and the $h$-weighted flux) have dropped out once time derivatives vanish and $u=0$; the initial condition enters only through the constant $f/H$ on the right-hand side.

**Thinking:**

1. At the adjusted state all time derivatives vanish, and the continuity equation forces $hu$ to be constant; since $h=0$ at one point, that constant is zero, so $u=0$ everywhere. The remaining momentum equation reduces to the geostrophic balance $-fv=-g'\,dh/dx$, i.e. $v=(g'/f)\,dh/dx$.
2. This balance is only one equation for two unknowns, $v$ and $h$, so it cannot by itself fix the adjusted profile.
3. Potential vorticity is materially conserved, and because initially $v=0$ and $h=H$ everywhere, $q=f/H$ uniformly; hence at the final state $(f+\partial v/\partial x)/h=f/H$ wherever $h>0$. This is the second relation and it encodes the initial disturbance.
4. Substituting $v=(g'/f)\,dh/dx$ gives $\partial v/\partial x=(g'/f)\,d^2h/dx^2$, so the PV relation becomes $f+(g'/f)\,d^2h/dx^2=(f/H)\,h$, or $d^2h/dx^2-(f^2/g'H)\,h=-f^2/g'$: a linear second-order ODE for $h$ with constant coefficients.
5. Equivalently, differentiating $v=(g'/f)\,dh/dx$ gives $\partial v/\partial x=(g'/f)\,d^2h/dx^2$; differentiating the PV relation gives $\partial^2 v/\partial x^2=(f/H)\,\partial h/\partial x=(f/H)(f/g')\,v$, i.e. $v_{xx}-(f^2/(g'H))v=0$, a linear ODE for $v$. Either way the two unknowns are determined once boundary conditions (e.g. $h\to H$ far from the disturbance) are imposed.
6. The linearity arises because both final-state relations are linear in $v$ and $h$: the nonlinear advection terms and the $h$-weighted mass flux of the original equations disappear when time derivatives vanish and $u=0$, leaving the initial state to enter only through the constant $f/H$.
7. Thus the adjusted state is obtained without tracking the intermediate evolution: geostrophic balance plus conserved PV form a closed, linear pair that determines both $v$ and $h$.

---

## 4. trap_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3::trap`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$ and $g'>0$, the adjusted state satisfies $u=0$ and the geostrophic balance $-fv=-g'\,dh/dx$ wherever $h>0$. Because the original governing equations are nonlinear, the adjusted-state problem formed by this geostrophic balance together with the conserved potential vorticity $(f+\partial v/\partial x)/h=f/H$ remains nonlinear and cannot be reduced to a linear equation for $h$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3::tf`, `Introduction to Geophysical Fluid Dynamics::c104::qb3::base3::mc`

**Answer:**

The claim is incorrect. The nonlinearity of the original time-dependent equations does not carry over to the adjusted state: once time derivatives vanish, the surviving relations are the geostrophic balance $-fv=-g'\,dh/dx$ and the conserved potential vorticity $(f+\partial v/\partial x)/h=f/H$, both of which are linear in $v$ and $h$. Solving the geostrophic balance for $v$ gives $v=(g'/f)\,dh/dx$, and substituting this into the potential-vorticity relation yields $f+(g'/f)\,d^2h/dx^2=(f/H)\,h$, i.e. $\frac{g'}{f}\frac{d^2h}{dx^2}-\frac{f}{H}h=-f$, a linear second-order ordinary differential equation for $h$ (with $f>0$, $g'>0$). Thus the adjusted-state problem is linear and closed, and the initial uniform potential vorticity $f/H$ is transmitted to the final state without solving the intermediate evolution.

**Thinking:**

1. The initial state has $v=0$ and $h=H$ everywhere, so the potential vorticity is uniformly $q=f/H$; conservation then gives $(f+\partial v/\partial x)/h=f/H$ at all times, including the adjusted state.
2. At the adjusted state all time derivatives vanish. The continuity equation then forces $hu$ to be constant, and since $h=0$ at one point this constant is zero, so $u=0$ everywhere; the remaining momentum equation reduces to the geostrophic balance $-fv=-g'\,dh/dx$.
3. Check linearity: $-fv=-g'\,dh/dx$ is linear in $(v,h)$, and $(f+\partial v/\partial x)/h=f/H$ can be written as $f+\partial v/\partial x=(f/H)h$, which is also linear in $(v,h)$ because the right-hand side is a constant times $h$, not a product of unknowns.
4. Eliminate $v$: from the geostrophic balance, $v=(g'/f)\,dh/dx$ (using $f>0$). Substituting into the potential-vorticity relation gives $f+(g'/f)\,d^2h/dx^2=(f/H)h$.
5. Rearranging, $\frac{g'}{f}\frac{d^2h}{dx^2}-\frac{f}{H}h=-f$, a linear second-order ODE for $h$ alone; with $g'>0$ and $f>0$ the coefficient of the second derivative is positive, so the equation is well posed as a linear boundary-value problem.
6. The false premise is therefore the assertion that the adjusted-state pair remains nonlinear: the nonlinearities belong to the time-dependent advective terms of the original equations, which drop out once the flow is steady and $u=0$. The adjusted-state problem is linear and solvable without tracking the intermediate evolution.

---

## 5. base_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb4::base2`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$, $g'>0$, $H>0$, and one-dimensional flow, the adjusted profiles are $h(x)=H[1-\exp((x-d)/R)]$ and $v(x)=-\sqrt{g'H}\,\exp((x-d)/R)$ for $x\le d$, with $R=\sqrt{g'H}/f$ and $d$ the unknown outcrop position. Using volume conservation between the initial state (initially at rest, $h=H$ for $x<0$ and $h=0$ for $x>0$) and the adjusted state, determine $d$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb4::base2::mc`

**Answer:**

Volume conservation between the initial and adjusted states requires that the light-water deficit on the left of $x=0$ be balanced by the light water on the right, with no finite displacement at infinity: $\int_{-\infty}^{0}(H-h)\,dx=\int_{0}^{d}h\,dx$. Substituting $h=H[1-\exp((x-d)/R)]$ gives $\int_{-\infty}^{0}H\exp((x-d)/R)\,dx=\int_{0}^{d}H[1-\exp((x-d)/R)]\,dx$, i.e. $HR\,e^{-d/R}=Hd-HR(1-e^{-d/R})$, which simplifies to $d=R$. Hence the outcrop position is $d=R=\sqrt{g'H}/f$, so the maximum spill distance of the light water equals the deformation radius; because $f$ appears in the denominator, rotation confines the spreading to a finite distance, whereas $f\to0$ would remove that bound.

**Thinking:**

1. The adjusted state is steady and geostrophic, and the given profiles $h(x)=H[1-\exp((x-d)/R)]$, $v(x)=-\sqrt{g'H}\,\exp((x-d)/R)$ for $x\le d$ already satisfy the boundary conditions $h\to H$, $v\to0$ as $x\to-\infty$ and $h(d)=0$, with $R=\sqrt{g'H}/f$.
2. The only remaining unknown is the outcrop position $d$, which is fixed by mass (volume) conservation between the initial state ($h=H$ for $x<0$, $h=0$ for $x>0$, fluid at rest) and the adjusted state.
3. Excluding any finite displacement at infinity, the light-water removed from the left of $x=0$ must equal the light water added to the right: $\int_{-\infty}^{0}(H-h)\,dx=\int_{0}^{d}h\,dx$.
4. On the left, $H-h=H\exp((x-d)/R)$, so $\int_{-\infty}^{0}(H-h)\,dx=HR\,e^{-d/R}$.
5. On the right, $\int_{0}^{d}h\,dx=H\int_{0}^{d}[1-\exp((x-d)/R)]\,dx=Hd-HR(1-e^{-d/R})$.
6. Equating the two gives $HR\,e^{-d/R}=Hd-HR+HR\,e^{-d/R}$, so the exponential terms cancel and $Hd=HR$, hence $d=R$.
7. Therefore $d=R=\sqrt{g'H}/f$: the spill distance equals the deformation radius. Since $R\propto 1/f$, a nonzero Coriolis parameter keeps the spreading finite, while the non-rotating limit $f\to0$ would make it unbounded.

---

## 6. trap_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb4::base2::trap`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity, f-plane model with $f>0$, $g'>0$, $H>0$, and one-dimensional flow, volume conservation between the initial state (at rest, $h=H$ for $x<0$ and $h=0$ for $x>0$) and the adjusted exponential profile $h(x)=H[1-\exp((x-d)/R)]$ gives $d=2R$, so the light water spills a distance twice the deformation radius.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb4::base2::mc`

**Answer:**

The claim is incorrect: volume conservation does not give $d=2R$. With the adjusted profile $h(x)=H[1-\exp((x-d)/R)]$ for $x<d$ and $h=0$ for $x\ge d$, the depletion on the left is $\int_{-\infty}^{0}(H-h)\,dx=H\int_{-\infty}^{0}\exp((x-d)/R)\,dx=HR\,e^{-d/R}$, while the excess on the right is $\int_{0}^{d}h\,dx=H\left[d-R\left(1-e^{-d/R}\right)\right]$. Equating these gives the transcendental equation $d/R=1$, whose solution is $d=R=\sqrt{g'H}/f$, not $d=2R$. Thus the maximum spill distance of the light water is exactly the deformation radius, and the finite extent is a consequence of rotation ($f\neq0$).

**Thinking:**

1. The adjusted state is geostrophic and satisfies potential-vorticity conservation, $(f+\partial v/\partial x)/h=f/H$; eliminating $v$ or $h$ gives a second-order ODE with two exponential solutions. Discarding the one growing as $x\to-\infty$ and imposing $h(d)=0$ yields $h=H[1-\exp((x-d)/R)]$ and $v=-\sqrt{g'H}\,\exp((x-d)/R)$, with $R=\sqrt{g'H}/f$.
2. The unknown outcrop position $d$ is fixed by volume conservation: the light-water deficit on the left of $x=0$ must equal the light-water excess on the right, $\int_{-\infty}^{0}(H-h)\,dx=\int_{0}^{d}h\,dx$, with no finite displacement at infinity.
3. Compute the left integral: $H-h=H\exp((x-d)/R)$, so $\int_{-\infty}^{0}(H-h)\,dx=HR\,e^{-d/R}$.
4. Compute the right integral: $\int_{0}^{d}H[1-\exp((x-d)/R)]\,dx=H\left[d-R\left(1-e^{-d/R}\right)\right]$.
5. Equating the two gives $HR\,e^{-d/R}=Hd-HR+HR\,e^{-d/R}$, so the exponential terms cancel and $d=R$; the transcendental equation has the simple solution $d=R=\sqrt{g'H}/f$.
6. The premise $d=2R$ therefore fails: it does not satisfy the volume balance (it would leave the two sides unequal), and the correct spill distance is one deformation radius. Since $R\propto 1/f$, rotation confines the spreading; as $f\to0$, $R\to\infty$ and the spreading becomes unlimited.

---

## 7. base_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb5::base2`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity $f$-plane model with $f>0$, $g'>0$, $H>0$, and initial state $u=v=0$, $h=H$ for $x<0$, $h=0$ for $x>0$, list the steady geostrophic fronts that can be generated by varying the initial hypothetical disturbance, state what can happen during adjustment of a continuously stratified fluid whose initial condition is sufficiently far from equilibrium, and state the limitation of these applications regarding horizontal dependence and the general case.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb5::base2::mc`

**Answer:**

Under the Boussinesq approximation with constant reference density $\rho_0$, lateral heterogeneities imposed on the atmosphere or ocean adjust toward patterns that are at or near geostrophic equilibrium, so they are distorted but maintained and can persist for a long time; this is why fronts are common. The fronts and their accompanying winds or currents occur over distances on the order of the deformation radius, which meteorologists call the synoptic scale and oceanographers the mesoscale. Varying the initial hypothetical disturbance generates a variety of steady geostrophic fronts: a surface-to-bottom front on a flat bottom (e.g., from sudden localized heating or cooling), a surface-to-bottom front at a shelf break produced by distinct shelf and deep water masses, a double surface-to-surface front, and a three-layer front produced by localized mixing of an otherwise two-layer stratified fluid. For a continuously stratified fluid whose initial condition is sufficiently far from equilibrium, density discontinuities can arise spontaneously during the adjustment process, so fronts can emerge from initially non-discontinuous conditions. These applications all assume no variation in one of the two horizontal directions; the general case may yield a time-dependent flow that is nearly geostrophic.

**Thinking:**

1. The setting is a reduced-gravity $f$-plane model with $f>0$, $g'>0$, $H>0$, Boussinesq approximation and constant $\rho_0$; the initial state $u=v=0$ with $h=H$ for $x<0$ and $h=0$ for $x>0$ is a step-like lateral heterogeneity, not an equilibrium.
2. Adjustment of such a lateral heterogeneity produces a pattern that is at or near geostrophic equilibrium, i.e. the pressure-gradient force associated with the interface slope is balanced by the Coriolis force on the along-front flow; because the balance is nearly exact, the pattern is distorted but maintained and can persist for a long time, which explains the common occurrence of fronts.
3. The horizontal scale of the adjustment is set by the deformation radius, $R_d=\sqrt{g'H}/f$; the front and its accompanying wind or current occupy distances of order $R_d$, which is called the synoptic scale in meteorology and the mesoscale in oceanography.
4. Changing the initial hypothetical disturbance while keeping the same governing balance yields a family of steady geostrophic fronts: a surface-to-bottom front on a flat bottom (from sudden localized heating or cooling), a surface-to-bottom front at a shelf break (from distinct shelf and deep water masses), a double surface-to-surface front, and a three-layer front (from localized mixing of an otherwise two-layer stratified fluid).
5. In a continuously stratified fluid, if the initial condition is sufficiently far from equilibrium, the adjustment can steepen gradients until density discontinuities arise spontaneously, so fronts can emerge from initially smooth, non-discontinuous conditions.
6. All of these applications assume no variation in one of the two horizontal directions (a one-dimensional horizontal dependence); in the general case with both horizontal directions active, the flow may be time-dependent while remaining nearly geostrophic.

---

## 8. trap_qa — `Introduction to Geophysical Fluid Dynamics::c104::qb5::base2::trap`

**Question:** Assume the Boussinesq approximation and a constant reference density $\rho_0$ (so $|\rho-\rho_0|\ll\rho_0$). In the reduced-gravity $f$-plane model with $f>0$, $g'>0$, $H>0$, varying the initial hypothetical disturbance can generate a variety of steady geostrophic fronts, and for a continuously stratified fluid the adjustment process can produce density discontinuities only when the initial condition is already discontinuous.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c104::qb5::base2::mc`

**Answer:**

The claim is incorrect. In a continuously stratified fluid, density discontinuities are not restricted to initial conditions that are already discontinuous: when the initial state is sufficiently far from geostrophic equilibrium, the adjustment process itself can generate density discontinuities, so fronts can emerge spontaneously from initially smooth, non-discontinuous fields. The reduced-gravity $f$-plane parameters ($f>0$, $g'>0$, $H>0$) and the Boussinesq approximation with constant $\rho_0$ do not alter this conclusion; they only set the deformation radius $R_d=\sqrt{g'H}/f$ that fixes the scale of the resulting steady geostrophic fronts. Thus varying the initial disturbance still yields a family of steady geostrophic fronts, but the corrected statement is that sufficiently out-of-balance continuous stratification can produce discontinuities during adjustment rather than requiring them initially.

**Thinking:**

1. The physical setting is a rotating, Boussinesq fluid on an $f$-plane with $f>0$; in the reduced-gravity version the deformation radius is $R_d=\sqrt{g'H}/f$, which sets the horizontal scale over which geostrophic adjustment occurs and over which steady fronts and their accompanying flows are established.
2. Geostrophic balance, $f\mathbf{k}\times\mathbf{u}=-\nabla p/\rho_0$ (or the reduced-gravity analogue with interface displacement), is what allows adjusted patterns to persist: once the flow is at or near this balance, the lateral heterogeneity is maintained rather than radiated away.
3. Varying the initial hypothetical disturbance therefore produces a family of steady geostrophic fronts (surface-to-bottom fronts, shelf-break fronts, double fronts, three-layer fronts), all of which are steady states of the adjusted system.
4. The disputed step is the assertion that density discontinuities in a continuously stratified fluid can appear only if the initial condition is already discontinuous. This is a false premise: continuity of the initial density field does not forbid the formation of a discontinuity during adjustment.
5. The correct statement is conditional on distance from equilibrium: if the initial condition is sufficiently far from equilibrium, the adjustment of a continuously stratified fluid can produce density discontinuities, i.e. fronts can spontaneously emerge from earlier non-discontinuous conditions.
6. The Boussinesq approximation and constant $\rho_0$ with $|\rho-\rho_0|\ll\rho_0$ do not remove this possibility; they only justify treating density variations as dynamically small while still allowing sharp gradients to form.
7. Hence the claim must be rejected and replaced by: for a continuously stratified fluid whose initial state is sufficiently far from equilibrium, density discontinuities arise during adjustment even from initially smooth conditions, while the resulting steady fronts remain on the deformation-radius scale.

---

## 9. base_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb1::base`

**Question:** Take the Northern Hemisphere ($f>0$, on an $f$-plane). Consider a two-layer, Boussinesq, f-plane system with constant reference density $\rho_0>0$, reduced gravity $g'>0$, and Coriolis parameter $f\ne0$. The interface is initially flat at height $H>0$ for $x<0$ and dry ($h=0$) for $x>0$, and the fluid is initially at rest. After geostrophic adjustment the final state has $u=0$ and a finite deformation radius $R=\sqrt{g'H}/|f|$. Using the energy expressions $PE_i=\frac{1}{2}\rho_0\int_{-\infty}^{0}g'H^2\,dx$, $KE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}h v^2\,dx$, and $PE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}g'h^2\,dx$, determine $\Delta PE=PE_i-PE_f$ and $\Delta KE=KE_f-KE_i$, and state what fraction of the released potential energy appears as kinetic energy.

**Math audit (ch15-16-math-audit-v1):** The given PE/KE definitions carry rho0, so their differences Delta PE, Delta KE must carry rho0; source eqs. (15.20)-(15.21) omit it (upstream defect). Ratio 1/3 unchanged.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb1::tf`, `Introduction to Geophysical Fluid Dynamics::c105::qb1::mc`

**Answer:**

Initially the fluid is at rest, so $KE_i=0$, while the initial potential energy is $PE_i=\frac{1}{2}\rho_0\int_{-\infty}^{0}g'H^2\,dx$; this integral diverges, but only its difference from the final state is needed. In the adjusted state $u=0$, with $KE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}h v^2\,dx$ and $PE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}g'h^2\,dx$, the energy budget gives $\Delta PE=PE_i-PE_f=\frac{\rho_0}{4}g'H^2R$ and $\Delta KE=KE_f-KE_i=\frac{\rho_0}{12}g'H^2R$, where $R=\sqrt{g'H}/|f|$ is the deformation radius. Therefore $\Delta KE/\Delta PE=(\rho_0/12)/(\rho_0/4)=1/3$: only one-third of the released potential energy appears as kinetic energy. The remaining two-thirds is not present as final kinetic energy and is carried away by transient motions, notably internal gravity waves radiated during the adjustment.

**Thinking:**

1. The initial state is at rest, so $KE_i=0$, and the initial potential energy per unit transverse length is $PE_i=\frac{1}{2}\rho_0\int_{-\infty}^{0}g'H^2\,dx$. Although this integral is infinite, the quantity of interest is the finite difference $PE_i-PE_f$.
2. In the final adjusted state the transverse velocity vanishes ($u=0$), leaving $KE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}h v^2\,dx$ and $PE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}g'h^2\,dx$.
3. Evaluating the difference of the potential energies gives $\Delta PE=PE_i-PE_f=\frac{\rho_0}{4}g'H^2R$, with $R=\sqrt{g'H}/|f|$; the spreading lowers the center of gravity, so potential energy is released.
4. Evaluating the kinetic energy gives $\Delta KE=KE_f-KE_i=\frac{\rho_0}{12}g'H^2R$, since $KE_i=0$.
5. Taking the ratio, $\Delta KE/\Delta PE=(1/12)/(1/4)=1/3$, so only one-third of the potential-energy drop is converted into the final kinetic energy.
6. Because the system is nondissipative, the remaining two-thirds cannot simply disappear; it is accounted for by transient motions, including internal gravity waves that radiate energy away from the adjusted region.

---

## 10. trap_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb1::trap`

**Question:** In the two-layer Boussinesq f-plane adjustment problem with $\rho_0>0$, $g'>0$, $f\ne0$, initial rest, interface height $H$ for $x<0$ and $h=0$ for $x>0$, and final state $u=0$ with $R=\sqrt{g'H}/|f|$, the energy budget gives $\Delta PE=\frac{\rho_0}{4}g'H^2R$ and $\Delta KE=\frac{\rho_0}{12}g'H^2R$, so two-thirds of the released potential energy is converted into kinetic energy.

**Math audit (ch15-16-math-audit-v1):** rho0 restored in both energy differences and in the trap stem; ratio 1/3 unchanged. Upstream eqs. (15.20)-(15.21) also omit rho0.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb1::tf`, `Introduction to Geophysical Fluid Dynamics::c105::qb1::mc`

**Answer:**

The claim is incorrect: the stated energy changes do not imply that two-thirds of the released potential energy becomes kinetic energy. With $\Delta PE=\frac{\rho_0}{4}g'H^2R$ and $\Delta KE=\frac{\rho_0}{12}g'H^2R$, the ratio is $\Delta KE/\Delta PE=(\rho_0/12)/(\rho_0/4)=1/3$, so only one-third of the potential-energy drop appears as kinetic energy in the final adjusted state. The remaining two-thirds is not accounted for by the final kinetic energy; in a nondissipative adjustment it is associated with transient motions, including internal gravity waves that radiate energy away from the adjusted region.

**Thinking:**

1. The initial state is at rest, so $KE_i=0$, and the initial potential energy is $PE_i=\frac{1}{2}\rho_0\int_{-\infty}^{0}g'H^2\,dx$; the integral diverges, but only the difference from the final state is used.
2. In the final state $u=0$, so the kinetic energy is $KE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}h v^2\,dx$ and the potential energy is $PE_f=\frac{1}{2}\rho_0\int_{-\infty}^{a}g'h^2\,dx$.
3. The stated budget gives the potential-energy drop $\Delta PE=PE_i-PE_f=\frac{\rho_0}{4}g'H^2R$ and the kinetic-energy increase $\Delta KE=KE_f-KE_i=\frac{\rho_0}{12}g'H^2R$.
4. Taking the ratio directly, $\Delta KE/\Delta PE=(1/12)/(1/4)=1/3$, not $2/3$; the false premise is the assertion that two-thirds of the released potential energy is converted into kinetic energy.
5. Therefore only one-third of the potential-energy drop is present as kinetic energy in the final adjusted state, and the remaining two-thirds must be accounted for by transient motions, including internal gravity waves radiating energy away, rather than by the final kinetic energy.

---

## 11. base_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb3::base1`

**Question:** In a two-layer, Boussinesq, f-plane model with constant reference density $\rho_0>0$, Coriolis parameter $f\ne0$, undisturbed upper-layer depth $H>0$, reduced gravity $g'>0$, and one-dimensional dependence on $x$, the total energy per unit length is $E=\frac{\rho_0}{2}\int_{-\infty}^{0}\left[g'h^2+h(u^2+v^2)\right]dx$, where $h(x)>0$ is the layer thickness, $u$ is the cross-front velocity, and $v$ is the along-front velocity. The flow is constrained by potential-vorticity conservation $f+\partial v/\partial x=(f/H)h$ (with $v$ differentiable and $h>0$). Explain how the constrained minimum-energy state is obtained by a Lagrange-multiplier variational principle, and state the resulting conditions on $u$ and $v$.

**Math audit (ch15-16-math-audit-v1):** Positive-definite energy does not by itself prove a constrained minimum; replaced the inference with the constrained second-variation proof (strict local minimum). Upstream source/reference repeat the invalid inference.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb3::base1::sc`

**Answer:**

Introduce a Lagrange multiplier $\lambda(x)$ and form the constrained functional $\mathcal{F}(h,u,v,\lambda)=\frac{\rho_0}{2}\int_{-\infty}^{0}\left[g'h^2+h(u^2+v^2)-2\lambda\left(f+\partial v/\partial x-(f/H)h\right)\right]dx$, then require $\delta\mathcal{F}=0$ for arbitrary independent variations $\delta h,\delta u,\delta v,\delta\lambda$. The variations yield $g'h+\frac12(u^2+v^2)+(f/H)\lambda=0$, $hu=0$, $hv+\partial\lambda/\partial x=0$, and the constraint $f+\partial v/\partial x-(f/H)h=0$. Since $h>0$, the $\delta u$ condition gives $u=0$; eliminating $\lambda$ between the $\delta h$ and $\delta v$ conditions and using the constraint reduces the remaining equation to $g'\partial h/\partial x-fv=0$. Hence the constrained minimum-energy state has $u=0$ and $v=(g'/f)\,\partial h/\partial x$, i.e. the cross-isobaric velocity is in geostrophic balance and the state is the steady geostrophic state. Positive definiteness of the unconstrained energy alone does not establish a constrained minimum; the second variation on the admissible tangent space does. For admissible perturbations that vanish at the boundaries and satisfy $\delta v_x=(f/H)\delta h$, substituting $\delta h=(H/f)\delta v_x$ and integrating $2v_0\,\delta h\,\delta v$ by parts (using $v_{0x}=(f/H)h_0-f$) gives $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$ (boundary terms vanish), so the stationary geostrophic state is a strict local constrained minimum.

**Thinking:**

1. The energy to minimize is $E=\frac{\rho_0}{2}\int_{-\infty}^{a}[g'h^2+h(u^2+v^2)]\,dx$, subject to the pointwise potential-vorticity constraint $f+\partial v/\partial x-(f/H)h=0$. Adjoin it with a Lagrange multiplier $\lambda(x)$ to get $\mathcal{F}=\frac{\rho_0}{2}\int_{-\infty}^{0}[g'h^2+h(u^2+v^2)-2\lambda(f+\partial v/\partial x-(f/H)h)]\,dx$ and set $\delta\mathcal{F}=0$ for arbitrary $\delta h,\delta u,\delta v,\delta\lambda$.
2. Varying $h$ gives $g'h+\frac12(u^2+v^2)+(f/H)\lambda=0$; varying $u$ gives $hu=0$; varying $v$ gives $hv+\partial\lambda/\partial x=0$; varying $\lambda$ returns the constraint $f+\partial v/\partial x-(f/H)h=0$. Positive definiteness of the unconstrained energy alone is not sufficient for a constrained minimum; the constrained second variation is checked in step 7.
3. Because $h>0$, the $\delta u$ condition forces $u=0$. From the $\delta h$ condition, $\lambda=-(H/f)[g'h+\frac12 v^2]$ (using $u=0$), so $\partial\lambda/\partial x=-(H/f)\,\partial_x(g'h+\frac12 v^2)$.
4. Substituting this into the $\delta v$ condition $hv+\partial\lambda/\partial x=0$ gives $\partial_x(g'h+\frac12 v^2)+(f/H)(-hv)=0$, i.e. $g'\partial h/\partial x+v(\partial v/\partial x-(f/H)h)=0$.
5. The constraint says $\partial v/\partial x-(f/H)h=-f$, so the last equation becomes $g'\partial h/\partial x-fv=0$, i.e. $v=(g'/f)\,\partial h/\partial x$.
6. Thus the minimum-energy state has $u=0$ and a geostrophically balanced along-front velocity, which is the steady geostrophic state; the same conclusion extends to arbitrary multilayer potential-vorticity distributions when the system is uniform in one horizontal direction.
7. Second variation: for admissible perturbations vanishing at the boundaries, with $\delta h=(H/f)\delta v_x$ and $v_{0x}=(f/H)h_0-f$, $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$ after integrating $2v_0\,\delta h\,\delta v$ by parts (boundary terms vanish). Hence the stationary geostrophic state is a strict local constrained minimum.

---

## 12. trap_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb3::base1::trap`

**Question:** In the two-layer Boussinesq f-plane model with $\rho_0>0$, $f\ne0$, $H>0$, $g'>0$, one-dimensional $x$-dependence, $h>0$, and the potential-vorticity constraint $f+\partial v/\partial x=(f/H)h$, the constrained minimum-energy state obtained from $\delta\mathcal{F}=0$ has $u=0$ and satisfies $g'\partial h/\partial x+fv=0$.

**Math audit (ch15-16-math-audit-v1):** Thinking only: replaced the positive-definiteness inference with the constrained second variation; trap stem/answer unaffected.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb3::base1::sc`

**Answer:**

The claim is incorrect: the sign of the geostrophic relation is wrong. The constrained functional is $\mathcal{F}=\frac{\rho_0}{2}\int_{-\infty}^{0}\left[g'h^2+h(u^2+v^2)-2\lambda\left(f+\partial v/\partial x-fh/H\right)\right]dx$, and its stationarity conditions are $g'h+\tfrac12(u^2+v^2)+(f/H)\lambda=0$, $hu=0$, $hv+\partial\lambda/\partial x=0$, and $f+\partial v/\partial x-(f/H)h=0$. Since $h>0$, the second condition gives $u=0$; eliminating $\lambda$ between the first and third conditions gives $g'\partial h/\partial x+v(\partial v/\partial x-fh/H)=0$, and substituting the potential-vorticity constraint $\partial v/\partial x-fh/H=-f$ yields $g'\partial h/\partial x-fv=0$. Thus the minimum-energy state has $u=0$ and satisfies $g'\partial h/\partial x-fv=0$, not $g'\partial h/\partial x+fv=0$.

**Thinking:**

1. The constrained energy functional is $\mathcal{F}(h,u,v,\lambda)=\frac{\rho_0}{2}\int_{-\infty}^{0}\left[g'h^2+h(u^2+v^2)-2\lambda\left(f+\partial v/\partial x-fh/H\right)\right]dx$, with $\delta\mathcal{F}=0$ for arbitrary $\delta h,\delta u,\delta v,\delta\lambda$. Positive definiteness of the unconstrained energy alone is not sufficient for a constrained minimum; for admissible perturbations $\delta v_x=(f/H)\delta h$, the constrained second variation is $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$, so the stationary point is a strict local minimum.
2. Varying $h$, $u$, $v$, and $\lambda$ independently gives $g'h+\tfrac12(u^2+v^2)+(f/H)\lambda=0$, $hu=0$, $hv+\partial\lambda/\partial x=0$, and $f+\partial v/\partial x-(f/H)h=0$.
3. Because $h>0$, the $\delta u$ condition forces $u=0$.
4. From the $\delta h$ condition, $\lambda=-(H/f)\left(g'h+\tfrac12 v^2\right)$; differentiating in $x$ and using the $\delta v$ condition $\partial\lambda/\partial x=-hv$ gives $\partial_x\left(g'h+\tfrac12 v^2\right)+(f/H)(-hv)=0$.
5. Expanding, $g'\partial h/\partial x+v\partial v/\partial x-(f/H)hv=0$, i.e. $g'\partial h/\partial x+v\left(\partial v/\partial x-(f/H)h\right)=0$.
6. The $\delta\lambda$ condition states $\partial v/\partial x-(f/H)h=-f$, so the bracket equals $-f$ and the relation becomes $g'\partial h/\partial x-fv=0$.
7. Hence the stated relation $g'\partial h/\partial x+fv=0$ has the wrong sign: the false step is replacing the bracket $\partial v/\partial x-(f/H)h$ by $+f$ instead of $-f$ when applying the potential-vorticity constraint. The corrected minimum-energy state is $u=0$ with $g'\partial h/\partial x-fv=0$, the steady geostrophic balance.

---

## 13. base_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb3::base2`

**Question:** Take the Northern Hemisphere ($f>0$, on an $f$-plane). Within the two-layer Boussinesq f-plane model with $\rho_0>0$, $f\ne0$, $H>0$, $g'>0$, and one-dimensional $x$-dependence, the constrained variational principle shows that the minimum-energy state is the steady geostrophic state with $u=0$ and $g'\partial h/\partial x=fv$. State the scope of this conclusion: does it hold only for the two-layer profile, and what condition is required for its extension to arbitrary multilayer potential-vorticity distributions?

**Math audit (ch15-16-math-audit-v1):** Answer and Thinking: positive-definiteness inference replaced by constrained second variation; minimum conclusion itself was correct.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb3::base2::tf`

**Answer:**

The conclusion is not confined to the particular two-layer profile. In the two-layer Boussinesq f-plane model with one-dimensional $x$-dependence, minimizing the energy subject to the potential-vorticity constraint $f+\partial v/\partial x=(f/H)h$ gives $u=0$ and $g'\partial h/\partial x=fv$, i.e. a steady geostrophic state; the extremum is a strict constrained minimum: positive definiteness of the unconstrained energy alone is not sufficient, but for admissible perturbations with $\delta v_x=(f/H)\delta h$, the constrained second variation is $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$ (boundary terms vanish), so it is positive definite on the constraint tangent space. The same result extends to arbitrary multilayer potential-vorticity distributions, but only under the condition that the system is uniform in one horizontal direction. Hence geostrophically adjusted states correspond to levels of minimum energy, which is why geophysical flows commonly adopt a nearly geostrophic balance.

**Thinking:**

1. The constrained functional is $\mathcal{F}=\frac{\rho_0}{2}\int_{-\infty}^{0}[g'h^2+h(u^2+v^2)-2\lambda(f+\partial v/\partial x-fh/H)]\,dx$, with $\delta\mathcal{F}=0$ for arbitrary variations of $h,u,v,\lambda$.
2. Positive definiteness of the unconstrained energy alone is not sufficient for a constrained minimum; the constrained second variation is positive: for admissible perturbations with $\delta v_x=(f/H)\delta h$, $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$, so the stationary point is a strict local minimum.
3. Varying $h$, $u$, $v$, and $\lambda$ gives $g'h+\frac{1}{2}(u^2+v^2)+\frac{f}{H}\lambda=0$, $hu=0$, $hv+\partial\lambda/\partial x=0$, and $f+\partial v/\partial x-\frac{f}{H}h=0$.
4. From $hu=0$ with $h\ne0$ one gets $u=0$. Eliminating $\lambda$ between the $h$- and $v$-variations yields $\partial_x(g'h+\frac{1}{2}v^2)-\frac{f}{H}hv=0$, i.e. $g'\partial_x h+v(\partial_x v-\frac{f}{H}h)=0$.
5. Substituting the constraint $\partial_x v-\frac{f}{H}h=-f$ reduces this to $g'\partial_x h-fv=0$, so the cross-isobaric velocity is geostrophic and the state is steady.
6. The derivation uses only the one-dimensional structure and the potential-vorticity constraint, not the specific two-layer profile; the same argument carries over to arbitrary multilayer potential-vorticity distributions provided the system is uniform in one horizontal direction.
7. Thus the minimum-energy state is the steady geostrophic state, and geostrophically adjusted states correspond to energy minima, explaining the prevalence of near-geostrophic balance in geophysical flows.

---

## 14. trap_qa — `Introduction to Geophysical Fluid Dynamics::c105::qb3::base2::trap`

**Question:** Take the Northern Hemisphere ($f>0$, on an $f$-plane). The minimum-energy conclusion that the adjusted state is the steady geostrophic state with $u=0$ and $g'\partial h/\partial x=fv$ holds only for the specific two-layer profile and cannot be extended to arbitrary multilayer potential-vorticity distributions.

**Math audit (ch15-16-math-audit-v1):** Thinking only: positive-definiteness inference replaced by constrained second variation; trap stem/answer unaffected.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c105::qb3::base2::tf`

**Answer:**

The claim is incorrect. The minimum-energy result is not confined to the particular two-layer profile: the constrained variational problem yields $u=0$ and $g'\partial h/\partial x=fv$ for the two-layer model, and the same conclusion remains valid for arbitrary multilayer potential-vorticity distributions provided the system is uniform in one horizontal direction. In that case the adjusted state is again the steady geostrophic state, so geostrophically adjusted states correspond to energy minima rather than to a special two-layer coincidence.

**Thinking:**

1. The constrained functional is $\mathcal{F}=\frac{\rho_0}{2}\int_{-\infty}^{0}\left[g'h^2+h(u^2+v^2)-2\lambda\left(f+\partial v/\partial x-fh/H\right)\right]dx$, with the potential-vorticity constraint $f+\partial v/\partial x=fh/H$ enforced by the multiplier $\lambda$.
2. Positive definiteness of the unconstrained energy alone is not sufficient to prove a constrained minimum; the constrained second variation is positive: for admissible perturbations with $\delta v_x=(f/H)\delta h$, $\delta^2E=\rho_0\int[g'(H/f)^2(\delta v_x)^2+h_0(\delta u)^2+H(\delta v)^2]dx>0$, so the stationary point is a strict local minimum, not a saddle.
3. Varying with respect to $h,u,v,\lambda$ gives $g'h+\tfrac12(u^2+v^2)+(f/H)\lambda=0$, $hu=0$, $hv+\partial\lambda/\partial x=0$, and $f+\partial v/\partial x-fh/H=0$.
4. From $hu=0$ one obtains $u=0$; eliminating $\lambda$ between the $h$ and $v$ equations and using the constraint reduces the remaining relation to $g'\partial h/\partial x-fv=0$, i.e. $g'\partial h/\partial x=fv$.
5. Thus the minimum-energy state is steady, has no along-front velocity $u$, and is geostrophic in the cross-front direction; this is the geostrophically adjusted state.
6. The claim that this holds only for the specific two-layer profile is therefore false: the same constrained-minimum argument carries over to arbitrary multilayer potential-vorticity distributions, with the sole structural requirement that the system be uniform in one horizontal direction.
7. Hence the corrected statement is that geostrophically adjusted states correspond to energy minima generally, not merely in the two-layer case.

---

## 15. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb1::base1`

**Question:** In the Northern Hemisphere on an $f$-plane with $f>0$, a wind blows along a straight coast with the coast on its left. According to simple Ekman theory, in which direction is the depth-averaged Ekman drift directed, what happens to the upper-layer water, and what cross-shore vertical circulation results?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb1::base1::mc`

**Answer:**

With $f>0$ in the Northern Hemisphere, simple Ekman theory puts the depth-averaged Ekman drift $90^{\circ}$ to the right of the wind. A wind blowing along a straight coast with the coast on its left therefore drives the drift offshore, away from the coast. The coast blocks any onshore replacement at the surface, so upper-layer water is depleted and a low pressure develops near the coast; this pressure gradient forces deeper water upward to replenish the vacated space, which is coastal upwelling. The upward motion must itself be supplied from below, so the cross-shore vertical circulation is offshore flow in the upper layer, upwelling at the coast, and onshore flow at lower levels.

**Thinking:**

1. The setting is an $f$-plane with $f>0$, so the Coriolis parameter has the Northern Hemisphere sign and the Ekman transport is deflected to the right of the wind stress.
2. In simple Ekman theory the depth-averaged drift is $90^{\circ}$ to the right of the wind, i.e. $\mathbf{M}_E \propto \hat{\mathbf{z}}\times\boldsymbol{\tau}$ with the sign fixed by $f>0$.
3. The wind blows along the coast with the coast on its left; rotating the wind vector $90^{\circ}$ to the right points the drift away from the coast, so the Ekman drift is offshore.
4. Because the coast is an obstacle, the offshore drift cannot be balanced by onshore surface flow; mass is removed from the upper layer near the coast, lowering the sea surface and creating a coastal low pressure.
5. The resulting cross-shore pressure gradient drives deeper water upward to replace the lost upper-layer water, producing coastal upwelling.
6. Continuity requires that the upwelling be fed from below, so the lower layer carries an onshore flow, closing the cross-shore vertical cell: offshore at the surface, upwelling at the coast, onshore at depth.
7. Hence the answer: drift $90^{\circ}$ right of the wind (offshore), upper-layer depletion with coastal low pressure, upwelling, and onshore lower-layer compensation.

---

## 16. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb1::base1::trap`

**Question:** In the Northern Hemisphere on an $f$-plane with $f>0$, when a wind blows along a straight coast with the coast on its left, the depth-averaged Ekman drift is directed $90^{\circ}$ to the left of the wind, hence onshore, and the coast blocks this onshore drift so that upper-layer water piles up and is forced downward, producing coastal downwelling.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb1::base1::mc`

**Answer:**

The claim is incorrect: in the Northern Hemisphere ($f>0$), the depth-averaged Ekman drift is directed $90^{\circ}$ to the right of the wind, not to the left. With the coast on the wind's left, this rightward drift points offshore, so the coast does not block an onshore flow; instead, upper-layer water is depleted and a coastal low pressure develops. That low pressure draws deeper water upward to replenish the vacated upper layer, which is coastal upwelling, and the upward motion is balanced by an onshore flow at lower levels. The result is upwelling, not downwelling, together with a geostrophic longshore current and shear flow from vertical stretching.

**Thinking:**

1. The Ekman drift is the depth-averaged current produced by wind stress in the Ekman layer; in simple Ekman theory on an $f$-plane with $f>0$ (Northern Hemisphere), the Coriolis deflection is to the right of the wind, and the depth-integrated transport is $90^{\circ}$ to the right of the wind stress.
2. The claim asserts a $90^{\circ}$ deflection to the left, which reverses the sign of the Coriolis deflection; this is the faulty step, since $f>0$ in the Northern Hemisphere gives rightward, not leftward, deflection.
3. With the coast on the wind's left, the wind blows alongshore such that the right-hand side of the wind points away from the coast; hence the Ekman drift is offshore, not onshore.
4. Offshore drift removes upper-layer water near the coast, lowering sea level and creating a coastal low pressure; the coast cannot block an offshore drift, so the claimed onshore blocking and piling up does not occur.
5. The low pressure forces deeper water upward to replenish the depleted upper layer, which is coastal upwelling; continuity then requires an onshore flow at lower levels to supply the upwelled water.
6. Therefore the vertical circulation has the opposite sign to the claim: upwelling with onshore lower-layer flow, not downwelling, and the full pattern also includes a geostrophic longshore current and shear/thermal-wind flow from vertical stretching and lateral density gradients.

---

## 17. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb2::base3`

**Question:** Why has coastal upwelling received so much attention in biological oceanography and fisheries, and where do upwelling-favorable winds most generally occur?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb2::base3::mc`

**Answer:**

Phytoplankton need both sunlight and nutrients to proliferate, but these are normally separated: nutrients lie in deeper water below the reach of sunlight, while the sunlit surface layer is nutrient-poor. Upwelling regions are the major exception, because deep, nutrient-rich water is brought to the surface where it receives sunlight and stimulates biological activity. This direct link between physical upwelling and biological productivity is why coastal upwelling has attracted so much attention in biological oceanography and fisheries. Upwelling-favorable winds most generally occur along the west coasts of continents, where the prevailing winds blow toward the Equator.

**Thinking:**

1. The biological premise is that phytoplankton proliferation requires two conditions simultaneously: sunlight and a supply of nutrients.
2. In general these conditions are mutually exclusive in the water column: nutrients reside in deeper waters below the reach of sunlight, so near-surface waters tend to lack nutrients and deeper waters lack light.
3. Upwelling breaks this separation: deep, nutrient-rich water rises to the surface, where it receives sunlight, so both conditions are met and biological activity is stimulated.
4. Because this productivity supports fisheries, coastal upwelling has received considerable attention in biological oceanography and fisheries science.
5. The geographic pattern follows from the wind-driven mechanism: upwelling-favorable winds most generally occur along the west coasts of continents, where the prevailing winds blow toward the Equator.

---

## 18. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb2::base3::trap`

**Question:** Upwelling regions stimulate biological activity because the rising deep water supplies nutrients to the surface layer, while sunlight is already abundant at depth, so phytoplankton proliferate throughout the deep water column.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb2::base3::mc`

**Answer:**

The claim is incorrect. Deep water is nutrient-rich but lies below the reach of sunlight, so phytoplankton cannot proliferate there; the deep water column lacks the light needed for photosynthesis. Upwelling lifts this nutrient-rich water to the surface, where it receives sunlight, and only then are both requirements—nutrients and light—met simultaneously. Thus the biologically productive region is the upwelled surface water, not the deep water itself.

**Thinking:**

1. Phytoplankton proliferation requires two conditions simultaneously: sunlight and a supply of nutrients.
2. In general, nutrients reside in deeper waters, which lie below the reach of sunlight; hence deep water is nutrient-rich but light-poor, and surface water is light-rich but nutrient-poor.
3. The claim asserts that sunlight is already abundant at depth and that phytoplankton proliferate throughout the deep water column. This contradicts the fact that deep water is below the reach of sunlight, so the premise fails at the light condition.
4. Upwelling supplies the missing ingredient: it brings deep, nutrient-rich water up to the surface, where it receives sunlight.
5. Only after this vertical transport are nutrients and light co-located, stimulating biological activity in the surface layer.
6. Therefore the productive region is the upwelled surface water, not the deep water column, and the claim must be rejected.

---

## 19. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1`

**Question:** In the reduced-gravity, $f$-plane ($f>0$, Northern Hemisphere) coastal-upwelling model with constant reference density $\rho_0>0$, undisturbed upper-layer thickness $H>0$, reduced gravity $g'>0$, no longshore variation, and the linearized equations (15.31)–(15.33) with boundary conditions $u(0)=0$ and $a(x\to\infty)=0$, the wind stress is $\tau=\tau_0\sin\omega t$ with $\tau_0$ constant in space and time and $0<\omega<f$ (subinertial). Starting from the initially resting state $u=v=a=0$, state the assumed time structure of the periodic solution and give the resulting expressions for $u$, $v$, and $a$ together with the definition of the modified deformation radius $R_\omega$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1::mc`

**Answer:**

For forcing $\tau=\tau_0\sin\omega t$ with $\tau_0$ constant, the steady periodic response has the harmonic structure $u=u_0(x)\sin\omega t$, $v=v_0(x)\cos\omega t$, and $a=a_0(x)\cos\omega t$: the alongshore velocity is in phase with the wind stress, while the cross-shore velocity and interface displacement are in quadrature. Substituting these forms into the linearized equations and solving the resulting ordinary differential equations in $x$, with $u(0)=0$ and $a(x\to\infty)=0$, gives $$u=\frac{f\tau_0}{\rho_0 H(f^2-\omega^2)}\left[1-\exp\left(-\frac{x}{R_\omega}\right)\right]\sin\omega t,$$ $$v=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}\left[1-\frac{f^2}{\omega^2}\exp\left(-\frac{x}{R_\omega}\right)\right]\cos\omega t,$$ $$a=\frac{-fR_\omega\tau_0}{\rho_0 g'H\omega}\exp\left(-\frac{x}{R_\omega}\right)\cos\omega t,$$ where the modified deformation radius is $$R_\omega=\sqrt{\frac{g'H}{f^2-\omega^2}}.$$ Because $0<\omega<f$, the denominator $f^2-\omega^2$ is positive, so $R_\omega$ is real and positive; the exponential factors then show that the upwelling/downwelling signal is trapped within an offshore distance of order $R_\omega$, with $a$ vanishing as $x\to\infty$ and $u$ approaching its constant interior value.

**Thinking:**

1. The forcing is purely sinusoidal, $\tau=\tau_0\sin\omega t$ with $\tau_0$ constant in space and time, and the initial state is $u=v=a=0$. Since the linear system is driven at frequency $\omega$, the steady periodic response must share that frequency, so take $u=u_0(x)\sin\omega t$, $v=v_0(x)\cos\omega t$, $a=a_0(x)\cos\omega t$; the phase choices follow from the structure of the linearized equations, in which the alongshore momentum balance couples $u$ to $\tau$ and the cross-shore/continuity balances couple $v$ and $a$ to $u$ through the Coriolis term.
2. Substituting these ansätze into the linearized equations (15.31)–(15.33) converts the time derivatives into factors of $\omega$ and leaves ordinary differential equations in $x$ for the amplitudes $u_0$, $v_0$, $a_0$. The Coriolis parameter $f$ and the frequency $\omega$ combine into $f^2-\omega^2$, which is the origin of the modified deformation radius.
3. Solving the $x$-equations with the boundary conditions $u(0)=0$ (no normal flow at the coast) and $a(x\to\infty)=0$ (vanishing interface displacement far offshore) yields the exponential factor $\exp(-x/R_\omega)$ and the amplitudes $u_0=\frac{f\tau_0}{\rho_0 H(f^2-\omega^2)}[1-\exp(-x/R_\omega)]$, $v_0=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}[1-(f^2/\omega^2)\exp(-x/R_\omega)]$, and $a_0=\frac{-fR_\omega\tau_0}{\rho_0 g'H\omega}\exp(-x/R_\omega)$.
4. The decay scale is set by $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$, obtained by balancing the reduced-gravity restoring term $g'H$ against the effective inertial factor $f^2-\omega^2$; it reduces to the standard deformation radius $\sqrt{g'H}/f$ as $\omega\to 0$.
5. The subinertial condition $0<\omega<f$ guarantees $f^2-\omega^2>0$, so $R_\omega$ is real and positive and the offshore exponential genuinely decays rather than oscillating; the sign of $a_0$ is negative for $\tau_0>0$, consistent with the phase relation between wind stress and interface displacement.
6. Therefore the periodic solution is (15.34)–(15.36) with the stated harmonic time structure, and the upwelling or downwelling signal is confined to a coastal band of width of order $R_\omega$.

---

## 20. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1::trap`

**Question:** For the periodic wind forcing $\tau=\tau_0\sin\omega t$ in the linearized reduced-gravity coastal-upwelling model ($f>0$, $\rho_0>0$, $H>0$, $g'>0$, $\omega\neq0$, $f^2\neq\omega^2$), the alongshore velocity response is $v=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}[1-\exp(-x/R_\omega)]\cos\omega t$, with $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c106::qb4::base1::mc`

**Answer:**

The stated expression for $v$ is incorrect: it assigns the alongshore velocity the same offshore structure as the cross-shelf velocity $u$. The correct periodic solution is $v=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}\left[1-\frac{f^2}{\omega^2}\exp\left(-\frac{x}{R_\omega}\right)\right]\cos\omega t$, with $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$. The factor $f^2/\omega^2$ multiplying the exponential is essential: it makes $v$ nonzero at the coast ($x=0$) and gives the far-field value $\omega\tau_0/[\rho_0 H(f^2-\omega^2)]\cos\omega t$, whereas the erroneous $[1-\exp(-x/R_\omega)]$ form would force $v=0$ at $x=0$.

**Thinking:**

1. The forcing is $\tau=\tau_0\sin\omega t$ with $\tau_0$ constant, so the steady periodic response has the form $u=u_0(x)\sin\omega t$, $v=v_0(x)\cos\omega t$, $a=a_0(x)\cos\omega t$; substituting into the linearized reduced-gravity equations leaves ordinary differential equations in $x$.
2. Solving those equations gives the cross-shelf velocity $u=\frac{f\tau_0}{\rho_0 H(f^2-\omega^2)}[1-\exp(-x/R_\omega)]\sin\omega t$, which does vanish at $x=0$ because of the no-normal-flow condition at the coast.
3. The alongshore velocity is instead $v=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}[1-\frac{f^2}{\omega^2}\exp(-x/R_\omega)]\cos\omega t$, with $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$; the coefficient $f^2/\omega^2$ on the exponential comes from the coupling between the Coriolis term and the time derivative in the momentum balance.
4. The proposed expression replaces $[1-\frac{f^2}{\omega^2}\exp(-x/R_\omega)]$ by $[1-\exp(-x/R_\omega)]$, i.e. it copies the offshore structure of $u$ onto $v$. That is the faulty step: it would imply $v=0$ at $x=0$, which is not required by the coastal boundary condition and contradicts the correct solution.
5. With the correct factor, $v(x=0)=\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}(1-f^2/\omega^2)\cos\omega t$, generally nonzero, and as $x\to\infty$ the exponential decays so $v\to\frac{\omega\tau_0}{\rho_0 H(f^2-\omega^2)}\cos\omega t$.
6. Both $u$ and $v$ share the same offshore decay scale $R_\omega$, so the upwelling/downwelling signal remains trapped within a distance of order $R_\omega$ from the coast, provided $f^2\neq\omega^2$ so that $R_\omega$ is well defined.

---

## 21. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb5::base`

**Question:** In the linear periodic solution of the reduced-gravity $f$-plane coastal upwelling model (Northern Hemisphere, $f>0$, constant reference density $\rho_0>0$, undisturbed upper-layer thickness $H>0$, reduced gravity $g'>0$, wind stress $\tau=\tau_0\sin\omega t$ with $\tau_0>0$, and $\omega\ne 0$), what is the flow field in the far-offshore limit $x\to\infty$, and how does the response differ between the long-period regime $\omega\ll f$ and the superinertial regime $\omega>f$?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb5::tf`, `Introduction to Geophysical Fluid Dynamics::c106::qb5::mc`

**Answer:**

In the far-offshore limit $x\to\infty$ the interfacial displacement vanishes, $a\to 0$, and the flow reduces to the Ekman drift $u_{EK}=\tau_0\sin\omega t/(\rho_0 f H)$, $v_{EK}=0$, on which inertial oscillations are superimposed. The frequency dependence enters through $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$, the offshore decay scale of the coastal part of the solution. For long periods $\omega\ll f$, $R_\omega$ reduces to the deformation radius $R=\sqrt{g'H}/f$; the wind blows more steadily in one direction before reversing, so the interfacial displacements become very large while the far-field inertial oscillations become much smaller than the Ekman drift. For superinertial forcing $\omega>f$, $R_\omega$ becomes imaginary, so the solution no longer decays away from the coast but oscillates: the response is not trapped near the coast, and inertia-gravity waves are excited and radiate outward to fill the entire basin.

**Thinking:**

1. The model is linear, reduced-gravity, on an $f$-plane with $f>0$, forced by $\tau=\tau_0\sin\omega t$; the coastal boundary condition is $u(0)=0$ and the far-field condition is $a(x\to\infty)=0$.
2. Taking $x\to\infty$ removes the coastal boundary-layer part of the solution, so the interfacial displacement vanishes and only the directly wind-driven response remains: the Ekman drift $u_{EK}=\tau_0\sin\omega t/(\rho_0 f H)$ with $v_{EK}=0$, plus superimposed inertial oscillations at frequency $f$.
3. The offshore structure of the coastal part is governed by the decay scale $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$, which is real for $\omega<f$ and imaginary for $\omega>f$.
4. For $\omega\ll f$, $f^2-\omega^2\approx f^2$, so $R_\omega\to R=\sqrt{g'H}/f$, the radius of deformation: the response stays trapped within a deformation radius of the coast.
5. In that long-period limit the wind reverses only after weeks or months, so it pushes the interface steadily in one direction; the interfacial displacements therefore become very large, and the far-field inertial oscillations (which scale with the forcing frequency relative to $f$) become much smaller than the Ekman drift.
6. For $\omega>f$, $f^2-\omega^2<0$ makes $R_\omega$ imaginary, so the exponential decay $\exp(-x/R_\omega)$ is replaced by an oscillation in $x$; the solution does not decay offshore.
7. Physically this means the response is no longer coastally trapped: inertia-gravity waves are excited and radiate outward, filling the whole basin, in contrast to the coastally trapped, large-displacement response at $\omega\ll f$.

---

## 22. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb5::trap`

**Question:** In the linear periodic reduced-gravity $f$-plane coastal upwelling model (Northern Hemisphere, $f>0$, $\rho_0>0$, $H>0$, $g'>0$, $\tau=\tau_0\sin\omega t$ with $\tau_0>0$), for superinertial forcing $\omega>f$ the frequency-dependent length $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$ is imaginary, so the solution still decays exponentially away from the coast and the response remains trapped within a distance of order $|R_\omega|$ of the coast.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb5::tf`, `Introduction to Geophysical Fluid Dynamics::c106::qb5::mc`

**Answer:**

The claim is incorrect. With $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$, superinertial forcing $\omega>f$ makes $f^2-\omega^2<0$, so $R_\omega$ is purely imaginary; writing $R_\omega=i\ell$ with $\ell=\sqrt{g'H/(\omega^2-f^2)}$, the offshore factor $\exp(-x/R_\omega)=\exp(ix/\ell)$ is oscillatory rather than decaying. Hence the solution does not remain trapped within a distance of order $|R_\omega|$ of the coast: the response is not coastally trapped, inertia-gravity waves are excited, and they radiate outward to fill the entire basin. The correct statement is that superinertial forcing gives an oscillatory, basin-filling response, whereas coastal trapping with decay away from the coast occurs only for subinertial forcing $\omega<f$, where $R_\omega$ is real and reduces to the radius of deformation as $\omega\ll f$.

**Thinking:**

1. The model is a linear periodic reduced-gravity $f$-plane problem with $f>0$, $H>0$, $g'>0$, and wind stress $\tau=\tau_0\sin\omega t$; the offshore structure of the forced response is governed by the frequency-dependent length $R_\omega=\sqrt{g'H/(f^2-\omega^2)}$, with the interfacial displacement vanishing as $x\to\infty$.
2. For $\omega<f$ the radicand $g'H/(f^2-\omega^2)$ is positive, so $R_\omega$ is real and the offshore dependence $\exp(-x/R_\omega)$ decays: the response is trapped within a distance of order $R_\omega$ of the coast. In the long-period limit $\omega\ll f$, $R_\omega\to\sqrt{g'H}/f$, the radius of deformation, and the wind blows steadily enough that interfacial displacements become large while far-field inertial oscillations are small compared with the Ekman drift.
3. For $\omega>f$ the radicand is negative, so $R_\omega$ is purely imaginary. Setting $R_\omega=i\ell$ with $\ell=\sqrt{g'H/(\omega^2-f^2)}$ real gives $\exp(-x/R_\omega)=\exp(-x/(i\ell))=\exp(ix/\ell)$, which has unit modulus: it oscillates in $x$ and never decays.
4. This is exactly where the claim fails: an imaginary $R_\omega$ does not produce exponential decay of the form $\exp(-x/|R_\omega|)$; the exponent becomes purely imaginary, so the offshore structure is oscillatory rather than evanescent, and the solution cannot be confined to a coastal strip of width $|R_\omega|$.
5. Physically, the superinertial forcing frequency lies above the inertial frequency, so the ocean cannot adjust in a coastally trapped boundary layer; instead inertia-gravity waves are excited and radiate outward, filling the entire basin.
6. Therefore the corrected result is: $\omega<f$ gives a real $R_\omega$ and a coastally trapped, decaying response (with $R_\omega$ equal to the deformation radius for $\omega\ll f$), while $\omega>f$ gives an imaginary $R_\omega$, an oscillatory non-decaying offshore structure, and a basin-filling response carried by radiated inertia-gravity waves.

---

## 23. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb7::base2`

**Question:** For the finite-amplitude coastal upwelling problem in a reduced-gravity $f$-plane model with $f>0$, $H>0$, $g'>0$, constant $\rho_0>0$, no longshore variations, and laterally uniform wind stress, the wind event imparts a wind impulse $I$ (a velocity) and the fluid is initially at rest. Explain how the critical impulse $I_c=\sqrt{g'H}$ separates the two possible adjusted outcomes, and give the amplitude $A$, the front position $d$, and the alongshore velocity at the front in each case, including the critical case $I=I_c$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb7::base2::mc`

**Answer:**

With laterally uniform wind stress, potential vorticity is conserved, so $(f+\partial v/\partial x)/h=f/H$; after the wind stops and the steady state is reached, $u=0$ and the remaining momentum balance is geostrophic, giving $h=H-Ae^{-x/R}$ and $v=A\sqrt{g'/H}\,e^{-x/R}$ with $R=\sqrt{g'H}/f$. The impulse relation $v+fx-fX=I$ fixes $A$: if $I<I_c=\sqrt{g'H}$, the interface stays below the surface (case I), the coastal parcel remains at $x=0$ with $v(0)=I$, so $A=I\sqrt{H/g'}<H$ and no front exists. If $I>I_c$, the interface outcrops (case II): the front is where $h(d)=0$, so $A=He^{d/R}$, the alongshore velocity there is $v(d)=\sqrt{g'H}$, and the impulse relation gives $d=I/f-R>0$. At the critical impulse $I=I_c$, $A=H$ and $d=0$, so the interface just touches the surface exactly at the coast.

**Thinking:**

1. The wind is laterally uniform, so no vorticity is imparted to parcels and potential vorticity is conserved through the wind event and the subsequent adjustment: $(f+\partial v/\partial x)/h=f/H$.
2. Once the steady state is reached, the offshore velocity vanishes ($u=0$), and the remaining momentum equation reduces to geostrophic balance, which together with the PV relation yields $h=H-Ae^{-x/R}$ and $v=A\sqrt{g'/H}\,e^{-x/R}$, with $R=\sqrt{g'H}/f$ and $A$ set by the wind impulse.
3. The impulse relation $v+fx-fX=I$ (with $X$ the initial parcel position) determines $A$ in each branch; the critical impulse is $I_c=\sqrt{g'H}$, the speed scale of the reduced-gravity wave.
4. Case I ($I<I_c$): the interface does not reach the surface, so the coastal parcel stays at $x=0$; then $v(0)=I$ gives $A=I\sqrt{H/g'}$, and $A<H$ ensures $h(0)=H-A>0$, consistent with no outcrop.
5. Case II ($I>I_c$): the interface outcrops and a front forms at $x=d$ where $h(d)=0$, so $A=He^{d/R}$; the alongshore velocity at the front is $v(d)=A\sqrt{g'/H}\,e^{-d/R}=\sqrt{g'H}$, and the impulse relation then gives $d=I/f-R>0$.
6. At $I=I_c$, the two branches meet: $A=H$ and $d=0$, so the interface touches the surface exactly at the coast, marking the transition between the non-outcropping and outcropping regimes.

---

## 24. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb7::base2::trap`

**Question:** In the finite-amplitude coastal upwelling problem with $f>0$, $H>0$, $g'>0$, no longshore variations, laterally uniform wind stress, and fluid initially at rest, the critical wind impulse separating the non-outcropping and outcropping outcomes is $I_c=\sqrt{g'H}/f$, and for $I>I_c$ the front position is $d=I/f-R$ with $R=\sqrt{g'H}/f$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb7::base2::mc`

**Answer:**

The claim is incorrect: the critical wind impulse is not $\sqrt{g'H}/f$. The wind impulse $I=\frac{1}{\rho_0 H}\int\tau\,dt$ has dimensions of velocity, whereas $\sqrt{g'H}/f=R$ is the deformation radius, a length, so it cannot be the critical impulse. The steady adjusted solution is $h=H-A\exp(-x/R)$ and $v=A\sqrt{g'/H}\exp(-x/R)$ with $R=\sqrt{g'H}/f$; outcropping occurs when the interface reaches the surface at the coast, i.e. $h(0)=H-A\le 0$, so the threshold is $A=H$. Since the amplitude is related to the wind impulse by $A=I\sqrt{H/g'}$ (equivalently $v(0)=I$), the condition $A=H$ gives $I_c=\sqrt{g'H}$, a velocity. For $I>I_c$ the front lies at $d=I/f-R$, which is the corrected result.

**Thinking:**

1. The steady adjusted state satisfies potential vorticity conservation, $\frac{1}{h}(f+\partial v/\partial x)=f/H$, together with geostrophic balance in the alongshore momentum equation once $u=0$; solving these gives $h=H-A\exp(-x/R)$ and $v=A\sqrt{g'/H}\exp(-x/R)$, with $R=\sqrt{g'H}/f$ the deformation radius.
2. The amplitude $A$ has dimensions of depth (it is the coastal interface displacement), while the wind impulse $I=\frac{1}{\rho_0 H}\int\tau\,dt$ has dimensions of velocity. Hence $A$ cannot equal $I$; the dimensional bridge is $A=I\sqrt{H/g'}$, equivalently $v(0)=A\sqrt{g'/H}=I$.
3. Outcropping means the interface reaches the surface at the coast, $h(0)=H-A\le 0$, so the critical amplitude is $A_c=H$.
4. Substituting $A_c=H$ into $A=I\sqrt{H/g'}$ gives $I_c=H\sqrt{g'/H}=\sqrt{g'H}$, which is a velocity and is the correct critical impulse.
5. The quantity $\sqrt{g'H}/f=R$ has dimensions of length (it is the deformation radius), so identifying it with $I_c$ is dimensionally impossible; this is exactly where the stated premise fails.
6. For $I>I_c$ the interface outcrops and the front position is $d=I/f-R$, consistent with the corrected threshold $I_c=\sqrt{g'H}$ and the length scale $R$.

---

## 25. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb8::base1`

**Question:** In the finite-amplitude coastal upwelling model on an $f$-plane with $f>0$, constant reference density $\rho_0>0$, undisturbed upper-layer depth $H>0$, reduced gravity $g'>0$, deformation radius $R=\sqrt{g'H}/f$, and post-event adjusted profiles $h(x)=H-A\exp(-x/R)$ and $v(x)=A\sqrt{g'/H}\exp(-x/R)$ for $x\ge 0$ (with $h>0$ where the layer exists), the wind impulse is $I$ and the initial alongshore velocity is zero. Explain how the critical impulse $I_c=\sqrt{g'H}$ separates the partial-upwelling branch from the front-forming branch, and give $A$, $h(0)$, and the front position $d$ in each branch, including the critical case $I=I_c$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb8::base1::mc`

**Answer:**

The adjusted state is governed by the impulse invariant $v+fx-fX=I$ with $X$ the initial offshore coordinate of a particle. In case I the coastal particle stays at $x=0$, so $v(0)=I$; since $v(0)=A\sqrt{g'/H}$, this gives $A=I\sqrt{H/g'}$ and $h(0)=H-A=H-I\sqrt{H/g'}$. Requiring positive coastal depth, $A\le H$, is equivalent to $I\le\sqrt{g'H}=I_c$, so weak or brief forcing yields partial upwelling with no outcrop. In case II the interface reaches the surface at $x=d\ge0$, where $h(d)=0$ gives $A=H\exp(d/R)$ and $v(d)=\sqrt{g'H}$; the invariant then yields $d=I/f-R$, and $d\ge0$ requires $I\ge I_c$. At $I=I_c$ the branches join with $A=H$, $h(0)=0$, and $d=0$, so the front sits exactly at the coast; for $I>I_c$ the front lies offshore at $d=I/f-R$ and the layer is absent for $x>d$.

**Thinking:**

1. The post-event state has $u=0$ and the profiles $h=H-Ae^{-x/R}$, $v=A\sqrt{g'/H}\,e^{-x/R}$ with $R=\sqrt{g'H}/f$; the conserved quantity along a particle is $v+fx-fX=I$, where $X$ is its initial offshore position and $I$ the wind impulse.
2. Case I (no front): the particle initially at the coast, $X=0$, is still at $x=0$, so the invariant gives $v(0)=I$. Evaluating the profile at $x=0$ gives $v(0)=A\sqrt{g'/H}$, hence $A=I\sqrt{H/g'}$.
3. The coastal depth is then $h(0)=H-A=H-I\sqrt{H/g'}$, which must be positive; $A\le H$ is equivalent to $I\le\sqrt{g'H}$. Thus $I_c=\sqrt{g'H}$ is the threshold, and for $I<I_c$ the interface stays submerged (partial upwelling).
4. Case II (front formed): the coastal particle has moved offshore to the front at $x=d\ge0$, where the layer depth vanishes, $h(d)=0$. Setting $H-Ae^{-d/R}=0$ gives $A=He^{d/R}$, and then $v(d)=A\sqrt{g'/H}\,e^{-d/R}=\sqrt{g'H}$.
5. Applying the invariant to that particle with $X=0$ and $x=d$: $v(d)+fd=I$, so $\sqrt{g'H}+fd=I$, i.e. $d=(I-\sqrt{g'H})/f=I/f-R$ since $R=\sqrt{g'H}/f$. Non-negativity of $d$ requires $I\ge I_c$, complementary to case I.
6. At $I=I_c$: $A=H$ from case I and $d=0$ from case II, so $h(0)=0$ and the front is exactly at the coast; the two branches match continuously.
7. Physical reading: the Ekman offshore transport integrated over the event gives a displacement $I/f$; adjustment spreads the water onshore over one deformation radius $R$, leaving the front at $d=I/f-R$, which is positive only when the impulse exceeds the critical value.

---

## 26. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb8::base1::trap`

**Question:** In the finite-amplitude coastal upwelling model on an $f$-plane with $f>0$, constant reference density $\rho_0>0$, $H>0$, $g'>0$, $R=\sqrt{g'H}/f$, and post-event profiles $h(x)=H-A\exp(-x/R)$, $v(x)=A\sqrt{g'/H}\exp(-x/R)$ for $x\ge0$, the wind impulse $I$ is compared with the critical value $I_c=\sqrt{g'H}$: the front-forming branch occurs whenever $I>I_c$, and in that branch the front position is $d=I/f+R$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb8::base1::mc`

**Answer:**

The claim is incorrect in its front-position formula: the branch condition $I>I_c$ with $I_c=\sqrt{g'H}$ is right, but the front lies at $d=I/f-R$, not $d=I/f+R$. At the front the layer depth vanishes, so $h(d)=H-A\exp(-d/R)=0$ gives $A=H\exp(d/R)$, and the longshore velocity there is $v(d)=A\sqrt{g'/H}\exp(-d/R)=\sqrt{g'H}$. The impulse relation $v+fx-fX=I$ with the initially coastal particle at $X=0$ then gives $\sqrt{g'H}+fd=I$, hence $d=I/f-\sqrt{g'H}/f=I/f-R$. The minus sign reflects the onshore adjustment: the offshore Ekman displacement $I/f$ is reduced by one deformation radius $R$, and $d\ge0$ requires $I\ge I_c$, with $d=0$ at $I=I_c$.

**Thinking:**

1. The post-event adjusted profiles are $h(x)=H-A\exp(-x/R)$ and $v(x)=A\sqrt{g'/H}\exp(-x/R)$ for $x\ge0$, with $R=\sqrt{g'H}/f$ and $f>0$.
2. In the front-forming branch the interface reaches the surface at $x=d$, so $h(d)=0$: $H=A\exp(d/R)$, i.e. $A=H\exp(d/R)$.
3. Substituting this amplitude into the velocity profile at the front gives $v(d)=H\exp(d/R)\sqrt{g'/H}\exp(-d/R)=\sqrt{g'H}$, independent of $d$.
4. The conserved impulse relation for a particle initially at the coast ($X=0$) is $v+fx-fX=I$, so at the front $v(d)+fd=I$.
5. Using $v(d)=\sqrt{g'H}$ and $R=\sqrt{g'H}/f$ yields $fd=I-\sqrt{g'H}$, hence $d=I/f-\sqrt{g'H}/f=I/f-R$; the proposed $I/f+R$ has the wrong sign on the deformation-radius correction.
6. Requiring $d\ge0$ gives $I\ge\sqrt{g'H}=I_c$, consistent with the front-forming branch condition; at $I=I_c$, $d=0$ and the front sits at the coast.
7. Physically, the Ekman transport displaces the upper layer offshore by $I/f$, but the subsequent adjustment spreads it back onshore over one deformation radius $R$, so the front position is $I/f-R$ rather than $I/f+R$.

---

## 27. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb8::base2`

**Question:** In the finite-amplitude coastal upwelling model on an $f$-plane with $f>0$, constant reference density $\rho_0>0$, $H>0$, $g'>0$, and deformation radius $R=\sqrt{g'H}/f$, the offshore Ekman velocity is $u_{EK}=\tau/(\rho_0 f h)$ and the wind impulse is $I$. Explain the physical interpretation of the front position $d=I/f-R$: what is the net offshore Ekman displacement $x_{EK}$, why does the upper layer not simply translate offshore as a solid slab, and how does the subsequent adjustment produce the $-R$ term?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb8::base2::tf`

**Answer:**

The offshore Ekman velocity $u_{EK}=\tau/(\rho_0 f h)$ balances the longshore wind stress through the Coriolis force, so integrating it over the duration of the wind gives the net offshore displacement $x_{EK}=I/f$, where $I$ is the wind impulse. If the upper layer simply translated offshore as a solid slab, the interface would be displaced by this amount and the layer would remain intact; however, that state is not in geostrophic balance and cannot persist. An adjustment then follows, analogous to the geostrophic adjustment of Section 15.2, in which the upper layer spreads back onshore over a distance equal to the deformation radius $R=\sqrt{g'H}/f$. The final front position is therefore $d=I/f-R$: the Ekman displacement $I/f$ reduced by one deformation radius of onshore spreading, with $d\ge 0$ requiring $I\ge\sqrt{g'H}$ for a front to exist.

**Thinking:**

1. The offshore Ekman velocity is set by the balance of the Coriolis force against the longshore wind stress, $u_{EK}=\tau/(\rho_0 f h)$, with $f>0$ and $h>0$.
2. Integrating this velocity over the duration of the wind event gives the net offshore displacement $x_{EK}=\int u_{EK}\,dt=I/f$, where $I$ is the wind impulse; this is the displacement the surface water would acquire if it moved as a solid slab.
3. A solid-slab offshore translation of the upper layer by $I/f$ would leave the interface tilted but not in geostrophic balance, so such an intermediate state cannot persist.
4. Adjustment follows, analogous to the geostrophic adjustment of Section 15.2: the upper layer spreads onshore over a distance equal to the deformation radius $R=\sqrt{g'H}/f$.
5. Subtracting this onshore spreading from the Ekman displacement gives the final front position $d=I/f-R$.
6. Since the front must lie at or offshore of the coast, $d\ge 0$ requires $I\ge\sqrt{g'H}$, which is the condition for the interface to reach the surface and form a front; for weaker impulse the layer remains intact (case I).

---

## 28. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb8::base2::trap`

**Question:** In the finite-amplitude coastal upwelling model on an $f$-plane with $f>0$, constant reference density $\rho_0>0$, $H>0$, $g'>0$, and $R=\sqrt{g'H}/f$, the offshore Ekman velocity is $u_{EK}=\tau/(\rho_0 f h)$ and the wind impulse is $I$; integrating $u_{EK}$ over time gives the net offshore displacement $x_{EK}=I/f$, and the final front position is $d=I/f+R$ because the subsequent adjustment spreads the upper layer a further deformation radius offshore.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb8::base2::tf`

**Answer:**

The claim is incorrect. The Ekman result $x_{EK}=I/f$ is right, but the subsequent adjustment spreads the upper layer onshore, not offshore, by one deformation radius $R=\sqrt{g'H}/f$. The final front position is therefore $d=I/f-R$, not $I/f+R$; the offshore displacement $I/f$ is reduced by the onshore adjustment, and $d\ge 0$ requires $I\ge\sqrt{g'H}$.

**Thinking:**

1. The offshore Ekman velocity is $u_{EK}=\tau/(\rho_0 f h)$, so integrating over time gives the net offshore displacement $x_{EK}=I/f$; this part of the statement is correct.
2. If the upper layer simply translated offshore as a slab by $I/f$, the interface would be displaced but the resulting state cannot persist; an adjustment must follow.
3. That adjustment spreads the upper-layer water onshore over a distance equal to the deformation radius $R=\sqrt{g'H}/f$, so the front is pulled back toward the coast rather than pushed farther offshore.
4. Hence the final front position is $d=I/f-R$, which is the corrected relation; the claimed $d=I/f+R$ has the wrong sign on the deformation-radius correction.
5. Requiring $d\ge 0$ gives $I\ge\sqrt{g'H}$, consistent with the condition for the front to have formed and migrated away from shore.

---

## 29. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb9::base1`

**Question:** In a Northern Hemisphere coastal upwelling model on an $f$-plane with $f>0$, a wind event is localized along a straight coast rather than uniform alongshore. Explain how the resulting upwelling signal is redistributed along the coast, and state the consequences for (i) the upwelling rate in the forced region, (ii) upwelling in unforced regions, and (iii) the requirements on a numerical model of the upwelling.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb9::base1::sc`

**Answer:**

A localized wind event does not produce a purely local response: it radiates an internal Kelvin wave along the coast, and on an $f$-plane with $f>0$ (Northern Hemisphere) this wave propagates with the coast on its right. The wave carries the upwelling signal away from the forcing region, so (i) the upwelling rate in the forced region is reduced relative to the alongshore-uniform case, while (ii) upwelling is generated in other, unforced stretches of coast reached by the wave. Because information is thus redistributed over a long alongshore distance, (iii) a numerical model must retain a sizable portion of the coastline and must include both spatial and temporal variations of the wind field rather than a uniform, steady alongshore forcing.

**Thinking:**

1. The forcing is localized alongshore, so the response cannot be treated as an alongshore-uniform two-dimensional (cross-shore) problem; the alongshore direction must be retained.
2. A local upwelling disturbance radiates a coastally trapped wave, identified as an internal Kelvin wave. On an $f$-plane with $f>0$, the Kelvin wave is trapped with the coast on its right in the Northern Hemisphere, so the signal propagates in one alongshore direction only.
3. This wave propagation redistributes information along the coast: part of the upwelling signal leaves the forced region, which lowers the upwelling rate there compared with the uniform-forcing case.
4. The same wave arrives at coasts that were never forced and drives upwelling there, so unforced regions are not quiescent.
5. Since the alongshore influence extends far beyond the wind patch, a model must include a sizable length of coast and must resolve the space-time structure of the wind field (localized, time-varying forcing), not just a steady uniform wind.
6. Hence the three consequences: reduced upwelling in the forced region, induced upwelling in unforced regions, and the modeling requirements of a long coastal domain with spatially and temporally varying wind.

---

## 30. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb9::base1::trap`

**Question:** In a Northern Hemisphere coastal upwelling model on an $f$-plane with $f>0$, a localized wind event sends an internal Kelvin wave along the coast; because the wave redistributes information alongshore, the upwelling rate in the forced region is increased and upwelling is suppressed in unforced regions.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb9::base1::sc`

**Answer:**

The claim is incorrect. In the Northern Hemisphere ($f>0$), a localized wind event radiates an internal Kelvin wave along the coast with the coast on its right, redistributing the upwelling signal alongshore. This redistribution decreases the upwelling rate in the forced region and generates upwelling in unforced regions, rather than increasing the forced-region rate and suppressing upwelling elsewhere. Hence the sign of the alongshore effect is reversed in the statement.

**Thinking:**

1. The setting is a Northern Hemisphere $f$-plane with $f>0$, so the internal Kelvin wave generated by a localized wind event propagates along the coast with the coast on its right.
2. Because the wave carries the upwelling signal alongshore, information is redistributed from the forced region to neighboring, unforced stretches of coast.
3. This redistribution has two consequences: it reduces the rate of upwelling in the forced region (part of the signal is exported alongshore) and it induces upwelling in unforced regions (the wave arrives there and drives coastal upwelling).
4. The statement asserts the opposite signs: increased upwelling in the forced region and suppressed upwelling in unforced regions. Both signs are wrong, so the claim is false.
5. The corrected relation is: alongshore Kelvin-wave redistribution decreases the forced-region upwelling rate and generates upwelling in unforced areas.

---

## 31. base_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2`

**Question:** In a two-layer coastal upwelling model on an $f$-plane with $f>0$, the upwelling front is a region of strong alongshore shear. Explain the vorticity and flow direction on each side of the front, identify the two instability mechanisms that can release energy from this front, and state the numerical-modeling requirements implied by accurate simulation of these instabilities.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2::sc`, `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2::mc`

**Answer:**

In a two-layer model on an $f$-plane with $f>0$, the warm layer at the upwelling front is vertically squeezed, so conservation of potential vorticity gives it anticyclonic vorticity (opposite to the Earth's rotation), and it flows alongshore in the direction of the wind. The exposed lower layer is vertically stretched, acquires cyclonic vorticity (the same sense as the Earth's rotation), and flows upwind. The two layers therefore move in opposite alongshore directions, producing a strong shear across the front. This shear supports barotropic instability, which extracts kinetic energy from the horizontal shear, and baroclinic instability, which releases potential energy stored in the stratification as the warm layer spreads. Accurate simulation of these instabilities requires that the model's numerical dissipation not be excessive and that irregularities in topography and coastline be adequately resolved.

**Thinking:**

1. The front separates a warm upper layer from an exposed lower layer, and in the two-layer formulation the alongshore current is discontinuous across it, so the front is a zone of strong horizontal shear.
2. On the warm side, vertical squeezing of the layer reduces its thickness; with $f>0$ this produces anticyclonic vorticity (counter to the Earth's rotation), and the warm layer flows alongshore downwind.
3. On the cold, exposed side, vertical stretching increases the layer thickness, producing cyclonic vorticity (same sense as the Earth's rotation), and this layer flows upwind.
4. Because the two sides flow in opposite alongshore directions, the velocity jump across the front is large, making the front unstable.
5. Two energy sources are available: horizontal shear supplies kinetic energy, giving barotropic instability, while the stratification supplies potential energy released as the warm layer spreads, giving baroclinic instability.
6. These instabilities generate mesoscale turbulence, so the model must avoid excessive numerical dissipation (which would damp the growing modes) and must resolve topographic and coastline irregularities that influence the flow.
7. Hence the answer: anticyclonic downwind warm layer, cyclonic upwind lower layer, barotropic plus baroclinic instability, and low dissipation with adequate spatial resolution.

---

## 32. trap_qa — `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2::trap`

**Question:** In a two-layer coastal upwelling model on an $f$-plane with $f>0$, the warm layer at the upwelling front is vertically squeezed and therefore develops cyclonic vorticity and flows upwind, while the exposed lower layer is vertically stretched and develops anticyclonic vorticity and flows downwind.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2::sc`, `Introduction to Geophysical Fluid Dynamics::c106::qb9::base2::mc`

**Answer:**

The claim is incorrect: it reverses both the vorticity signs and the alongshore flow directions on the two sides of the front. In a two-layer model on an $f$-plane with $f>0$, vertical squeezing of the warm layer generates anticyclonic vorticity (opposite to the Earth's rotation) and the warm layer flows alongshore in the direction of the wind, i.e. downwind. The exposed lower layer is vertically stretched, which generates cyclonic vorticity (same sense as the Earth's rotation), and it flows upwind. Thus the front separates oppositely directed alongshore currents, producing the strong horizontal shear that feeds barotropic instability, while spreading of the warm layer releases potential energy through baroclinic instability.

**Thinking:**

1. The statement concerns a two-layer coastal upwelling front on an $f$-plane with $f>0$, so the Northern Hemisphere sign convention applies: cyclonic means the same sense as the Earth's rotation, anticyclonic the opposite sense.
2. On the warm (upper) side of the front, the layer is vertically squeezed as it is pushed offshore/against the front; conservation of potential vorticity for a layer of thickness $h$ with $f>0$ requires that squeezing ($h$ decreasing) reduce the relative vorticity, i.e. produce anticyclonic vorticity, not cyclonic.
3. The warm layer is driven alongshore by the wind, so its alongshore flow is in the direction of the wind (downwind), not upwind.
4. On the exposed lower side, the layer is vertically stretched ($h$ increasing), which increases relative vorticity and produces cyclonic vorticity; this layer flows upwind, opposite to the wind-driven warm layer.
5. Hence the two sides carry oppositely directed alongshore currents, giving a strong shear across the front; the stated claim swaps both the vorticity signs and the flow directions, so it is false.
6. The corrected picture is: warm layer anticyclonic and downwind, lower layer cyclonic and upwind; this shear supports barotropic instability, and spreading of the warm layer releases potential energy for baroclinic instability, producing mesoscale turbulence.

---

## 33. base_qa — `Introduction to Geophysical Fluid Dynamics::c107::qb3::base2`

**Question:** In the weighted grid-node relocation scheme with $w = \partial f/\partial x + \beta F/L$ ($L\neq 0$, $F$ the typical variation of $f$), what are the two limiting behaviors of the stationary grid as $\beta \gg 1$ and as $\beta \ll 1$, assuming the scales $F$ and $L$ are chosen correctly?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c107::qb3::base2::tf`

**Answer:**

The node positions evolve by the diffusion-like update $x_i^{(k+1)} = x_i^{(k)} + \Delta t\,\alpha\,[w_{i+1/2}(x_{i+1}^{(k)}-x_i^{(k)}) - w_{i-1/2}(x_i^{(k)}-x_{i-1}^{(k)})]$, with $w = \partial f/\partial x + \beta F/L$ and $x$ prescribed on the known boundaries. When $\beta \gg 1$ (with $F$ and $L$ chosen correctly), the constant term $\beta F/L$ dominates the weight, so the weights become effectively uniform and the stationary equation reduces to $\partial^2 x/\partial \xi^2 = 0$; its solution is a linear map of the computational coordinate, i.e. a uniform grid. When $\beta \ll 1$, the $\beta F/L$ term is negligible, $w \approx \partial f/\partial x$, and the scheme reverts to the original gradient-driven version (15.55), which clusters nodes where $|\partial f/\partial x|$ is large and leaves few nodes in flat regions. Thus $\beta$ interpolates between a uniform background distribution and pure gradient adaptation; the update only relocates grid nodes and is not a physical diffusion.

**Thinking:**

1. The update (15.59) is a discrete diffusion-like relaxation of node positions: $x_i^{(k+1)} = x_i^{(k)} + \Delta t\,\alpha\,[w_{i+1/2}(x_{i+1}^{(k)}-x_i^{(k)}) - w_{i-1/2}(x_i^{(k)}-x_{i-1}^{(k)})]$, with $x$ fixed at the known boundaries, so a stationary grid satisfies the flux balance of the weighted spacings.
2. The weight is $w = \partial f/\partial x + \beta F/L$ (15.60), where $F$ is the typical variation of $f$ and $L$ the domain length, so $F/L$ is a characteristic gradient scale and $\beta$ is dimensionless.
3. For $\beta \gg 1$ with $F$ and $L$ chosen correctly, $\beta F/L \gg |\partial f/\partial x|$ throughout, so $w$ is essentially constant; the stationary balance then becomes the discrete form of $\partial^2 x/\partial \xi^2 = 0$, whose solution with fixed boundary values is linear in $\xi$, i.e. a uniform grid.
4. For $\beta \ll 1$, the $\beta F/L$ term is negligible, $w \approx \partial f/\partial x$, and the scheme reduces to the original gradient-driven criterion (15.55), concentrating nodes where the gradient of $f$ is large and leaving flat regions sparsely populated.
5. The constant $\beta F/L$ term is precisely what prevents the flat regions from being emptied: even where $\partial f/\partial x = 0$, the weight stays nonzero and the diffusion-like update keeps a residual, roughly uniform background of nodes.
6. The relaxation is only a device for computing node positions; the physical equations are discretized afterwards on the resulting grid, so no physical diffusion is implied.

---

## 34. trap_qa — `Introduction to Geophysical Fluid Dynamics::c107::qb3::base2::trap`

**Question:** In the weighted grid-node relocation scheme with $w = \partial f/\partial x + \beta F/L$ ($L\neq 0$), the limit $\beta \gg 1$ makes the stationary grid concentrate nodes where $|\partial f/\partial x|$ is largest, while $\beta \ll 1$ gives a uniform grid.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c107::qb3::base2::tf`

**Answer:**

The claim is incorrect: the two limits are interchanged. In the update $x_i^{(k+1)} = x_i^{(k)} + \Delta t\,\alpha\,[w_{i+1/2}(x_{i+1}^{(k)}-x_i^{(k)}) - w_{i-1/2}(x_i^{(k)}-x_{i-1}^{(k)})]$ with $w = \partial f/\partial x + \beta F/L$, taking $\beta \gg 1$ (with $F$ and $L$ chosen correctly) makes the constant term $\beta F/L$ dominate, so the stationary equation reduces to $\partial^2 x/\partial \xi^2 = 0$, whose solution is a uniform grid. Conversely, $\beta \ll 1$ makes $\beta F/L$ negligible, recovering the original gradient-driven scheme (15.55), which concentrates nodes where $|\partial f/\partial x|$ is largest. Thus $\beta \gg 1$ gives the uniform grid and $\beta \ll 1$ gives the gradient-concentrating grid, the reverse of the stated claim.

**Thinking:**

1. The update (15.59) is a diffusion-like relaxation of node positions, $x_i^{(k+1)} = x_i^{(k)} + \Delta t\,\alpha\,[w_{i+1/2}(x_{i+1}^{(k)}-x_i^{(k)}) - w_{i-1/2}(x_i^{(k)}-x_{i-1}^{(k)})]$, with boundary values of $x$ prescribed at known boundary positions.
2. The weight is $w = \partial f/\partial x + \beta F/L$, a sum of a gradient term and a constant background term; the constant term is what keeps nodes from being evacuated from regions where $f$ is flat.
3. In the limit $\beta \gg 1$ (with $F$ and $L$ chosen correctly), the constant term dominates, so the weights become effectively uniform and the stationary balance of (15.59) is $\partial^2 x/\partial \xi^2 = 0$; with fixed boundary positions this yields a uniform grid.
4. In the limit $\beta \ll 1$, the $\beta F/L$ term is negligible and the scheme reduces to the original gradient-driven version (15.55), which places nodes according to $\partial f/\partial x$ and therefore concentrates them where $|\partial f/\partial x|$ is largest.
5. The stated claim assigns these two behaviors the wrong way round: it says $\beta \gg 1$ concentrates nodes at strong gradients and $\beta \ll 1$ gives uniformity, which contradicts steps 3 and 4.
6. Hence the correct statement is: $\beta \gg 1$ gives the uniform grid ($\partial^2 x/\partial \xi^2 = 0$), and $\beta \ll 1$ recovers the gradient-driven scheme (15.55). The update only computes node positions and is not a physical diffusion; the dynamical equations are discretized on the resulting grid afterward.

---

## 35. base_qa — `Introduction to Geophysical Fluid Dynamics::c107::qb5::base2`

**Question:** Instead of transforming the governing equation to a computational coordinate, one can integrate the one-dimensional conservation law $\partial c/\partial t + \partial q/\partial x = 0$, with $q = uc - \mathcal{A}\,\partial c/\partial x$, over the moving interval $[x_a(t), x_b(t)]$. Write the resulting integral balance (15.65), explain why the Leibniz rule is needed when differentiating it in time, and state what numerical unknown then appears.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c107::qb5::base2::mc`

**Answer:**

Integrating the conservation law $\partial c/\partial t + \partial q/\partial x = 0$ over the moving interval $[x_a(t), x_b(t)]$ gives the integral balance $\int_{x_a(t)}^{x_b(t)} \partial c/\partial t\,dx + q_b - q_a = 0$, with $q = uc - \mathcal{A}\,\partial c/\partial x$ (15.65). Because the limits $x_a(t)$ and $x_b(t)$ are themselves functions of time, the time derivative of the integral cannot simply be taken inside the integral sign; the Leibniz rule is required, and it adds boundary terms $c(x_b,t)\,\partial x_b/\partial t - c(x_a,t)\,\partial x_a/\partial t$ involving the boundary concentrations and the grid-node velocities. Combining these with the flux terms yields the time derivative of the grid-averaged (integrated) concentration $\int_{x_a}^{x_b} c\,dx$, which is the numerical unknown of the moving finite-volume formulation.

**Thinking:**

1. Start from the one-dimensional conservation law in flux form, $\partial c/\partial t + \partial q/\partial x = 0$, with $q = uc - \mathcal{A}\,\partial c/\partial x$, and integrate over the moving interval $[x_a(t), x_b(t)]$.
2. The spatial flux term integrates directly: $\int_{x_a}^{x_b} \partial q/\partial x\,dx = q(x_b,t) - q(x_a,t) = q_b - q_a$, giving $\int_{x_a(t)}^{x_b(t)} \partial c/\partial t\,dx + q_b - q_a = 0$, which is (15.65).
3. The remaining integral has time-dependent limits, so its time derivative must be evaluated with the Leibniz rule: $\frac{d}{dt}\int_{x_a(t)}^{x_b(t)} c\,dx = \int_{x_a}^{x_b} \partial c/\partial t\,dx + c(x_b,t)\,\partial x_b/\partial t - c(x_a,t)\,\partial x_a/\partial t$.
4. Solving for the integral of $\partial c/\partial t$ and substituting into (15.65) gives $\frac{d}{dt}\int_{x_a}^{x_b} c\,dx + [q_b - c_b\,\partial x_b/\partial t] - [q_a - c_a\,\partial x_a/\partial t] = 0$, i.e. the boundary fluxes are replaced by fluxes relative to the moving grid nodes, consistent with the relative velocity $u - \partial x/\partial t$.
5. The quantity whose time derivative appears is therefore $\int_{x_a}^{x_b} c\,dx$, the grid-averaged/integrated concentration over the moving cell; this is the numerical unknown that the moving finite-volume scheme advances in time.
6. The Leibniz boundary terms are essential: omitting them would treat the moving limits as fixed and would miss the grid-motion contribution $c\,\partial x/\partial t$ at each boundary, which is precisely what converts the physical flux into the flux relative to the moving nodes.

---

## 36. trap_qa — `Introduction to Geophysical Fluid Dynamics::c107::qb5::base2::trap`

**Question:** When the conservation law $\partial c/\partial t + \partial q/\partial x = 0$ is integrated over the moving interval $[x_a(t), x_b(t)]$, the time derivative of the integral can be taken by simply differentiating under the integral sign, $\partial/\partial t\int_{x_a(t)}^{x_b(t)} c\,dx = \int_{x_a(t)}^{x_b(t)} \partial c/\partial t\,dx$, because the integrand is smooth; no boundary terms arise from the motion of $x_a(t)$ and $x_b(t)$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c107::qb5::base2::mc`

**Answer:**

The claim is incorrect: differentiating under the integral sign alone is valid only when the limits are fixed. Since $x_a(t)$ and $x_b(t)$ move, the Leibniz rule gives $$\frac{\partial}{\partial t}\int_{x_a(t)}^{x_b(t)} c\,dx = \int_{x_a(t)}^{x_b(t)} \frac{\partial c}{\partial t}\,dx + c(x_b,t)\frac{\partial x_b}{\partial t} - c(x_a,t)\frac{\partial x_a}{\partial t}.$$ Substituting $\partial c/\partial t = -\partial q/\partial x$ and integrating yields $$\frac{\partial}{\partial t}\int_{x_a}^{x_b} c\,dx + \left[q - c\frac{\partial x}{\partial t}\right]_{x_a}^{x_b} = 0,$$ so the boundary terms are essential: they convert the physical flux $q = uc - \mathcal{A}\,\partial c/\partial x$ into the moving-mesh flux $\hat q = (u - \partial x/\partial t)c - \mathcal{A}\,\partial c/\partial x$.

**Thinking:**

1. Start from the conservation law $\partial c/\partial t + \partial q/\partial x = 0$ with $q = uc - \mathcal{A}\,\partial c/\partial x$, and integrate over the moving interval $[x_a(t), x_b(t)]$.
2. The integral $I(t) = \int_{x_a(t)}^{x_b(t)} c(x,t)\,dx$ has time-dependent limits, so the Leibniz rule applies: $dI/dt = \int_{x_a}^{x_b} \partial c/\partial t\,dx + c(x_b,t)\,\partial x_b/\partial t - c(x_a,t)\,\partial x_a/\partial t$. The claim that the boundary terms vanish is therefore false; smoothness of $c$ does not remove them.
3. Replace $\partial c/\partial t$ by $-\partial q/\partial x$ and integrate in $x$: $\int_{x_a}^{x_b} \partial c/\partial t\,dx = -(q_b - q_a)$.
4. Combine: $dI/dt = -(q_b - q_a) + c_b\,\partial x_b/\partial t - c_a\,\partial x_a/\partial t$, i.e. $dI/dt + [(q - c\,\partial x/\partial t)]_a^b = 0$.
5. Identify the bracket as the flux relative to the moving grid: $\hat q = q - c\,\partial x/\partial t = (u - \partial x/\partial t)c - \mathcal{A}\,\partial c/\partial x$, matching the relative velocity $\hat u = u - u_d$ with $u_d = \partial x/\partial t$.
6. Thus the moving boundary terms are not negligible corrections but precisely the terms that produce the moving-mesh flux; omitting them would leave the fixed-grid flux $q$ and misrepresent the advection relative to the nodes.

---

## 37. base_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb2::base`

**Question:** In a one-dimensional advection calculation on a uniform grid with cell values $\tilde c_i^n$, define the discrete total variation $\mathrm{TV}^n$ and state the TVD condition. Then consider the two-sided update $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)+b_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)$, where the coefficients $a$ and $b$ may depend on $\tilde c$. State the coefficient inequalities that make this scheme TVD and explain how the adjacent-difference identity is used in the proof.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb2::sc`

**Answer:**

The discrete total variation is $\mathrm{TV}^n=\sum_i|\tilde c_{i+1}^n-\tilde c_i^n|$, and the scheme is total-variation diminishing (TVD) if $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$. Writing the update at $i+1$ and subtracting the update at $i$ gives the adjacent-difference identity $\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}=(1-a_{i+1/2}-b_{i+1/2})(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)+a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$. The sufficient coefficient conditions are $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le1$ at every interface, which make the three coefficients nonnegative with the first at most one. Taking absolute values, applying the triangle inequality, and summing over $i$ yields $\mathrm{TV}^{n+1}\le\sum_i[(1-a_{i+1/2}-b_{i+1/2})|\tilde c_{i+1}^n-\tilde c_i^n|+b_{i+3/2}|\tilde c_{i+2}^n-\tilde c_{i+1}^n|+a_{i-1/2}|\tilde c_i^n-\tilde c_{i-1}^n|]$; shifting the last two sums by one index and collecting coefficients of each $|\tilde c_{i+1}^n-\tilde c_i^n|$ gives exactly $\mathrm{TV}^n$, so $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$ (with periodic boundaries or boundary terms neglected).

**Thinking:**

1. Quantify wiggles by the discrete total variation $\mathrm{TV}^n=\sum_i|\tilde c_{i+1}^n-\tilde c_i^n|$; TVD means $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$.
2. The update is $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)+b_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)$, with $a,b$ allowed to depend on $\tilde c$.
3. Shift the update to $i+1$: $\tilde c_{i+1}^{n+1}=\tilde c_{i+1}^n-a_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)$, and subtract the $i$ update to obtain $\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}=(1-a_{i+1/2}-b_{i+1/2})(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)+a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$.
4. Impose $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le1$; then all three coefficients are nonnegative and the first is at most one, so $|\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}|\le(1-a_{i+1/2}-b_{i+1/2})|\tilde c_{i+1}^n-\tilde c_i^n|+b_{i+3/2}|\tilde c_{i+2}^n-\tilde c_{i+1}^n|+a_{i-1/2}|\tilde c_i^n-\tilde c_{i-1}^n|$.
5. Sum over $i$ and shift indices in the $b$ and $a$ sums: the $b_{i+3/2}$ term reindexes to $\sum_i b_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$ and the $a_{i-1/2}$ term to $\sum_i a_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$ (periodic boundaries or negligible boundary terms).
6. The coefficients of each $|\tilde c_{i+1}^n-\tilde c_i^n|$ then sum to $(1-a_{i+1/2}-b_{i+1/2})+b_{i+1/2}+a_{i+1/2}=1$, giving $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$; hence the stated inequalities are sufficient for TVD.

---

## 38. trap_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb2::trap`

**Question:** For the two-sided update $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)+b_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)$, the TVD coefficient condition pairs $b_{i+1/2}$ with $a_{i-1/2}$ because those are the two coefficients that multiply differences in the update at point $i$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb2::sc`

**Answer:**

The claim is incorrect. Although the update at point $i$ contains $a_{i-1/2}$ and $b_{i+1/2}$, the TVD condition pairs $b_{i+1/2}$ with $a_{i+1/2}$, not with $a_{i-1/2}$: $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le 1$. The reason is that subtracting the update at $i$ from the update at $i+1$ gives $\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}=(1-a_{i+1/2}-b_{i+1/2})(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)+a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$, so the coefficient multiplying the central difference $(\tilde c_{i+1}^n-\tilde c_i^n)$ is $1-a_{i+1/2}-b_{i+1/2}$. Nonnegativity of this coefficient, together with $a_{i-1/2}\ge0$ and $b_{i+3/2}\ge0$, is what allows the absolute-value sum to yield a nonincreasing total variation.

**Thinking:**

1. Write the update at point $i$: $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)+b_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)$. Here $a_{i-1/2}$ and $b_{i+1/2}$ do indeed appear together, but that is only the local update, not the TVD condition.
2. Write the same scheme shifted to point $i+1$: $\tilde c_{i+1}^{n+1}=\tilde c_{i+1}^n-a_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)$.
3. Subtract the point-$i$ update from the point-$(i+1)$ update. The difference $\tilde c_{i+1}^n-\tilde c_i^n$ collects the coefficient $1-a_{i+1/2}-b_{i+1/2}$, while the remaining terms are $b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)$ and $a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$.
4. Taking absolute values and using the triangle inequality, the total variation at the new time is bounded by a sum of the old adjacent differences weighted by $|1-a_{i+1/2}-b_{i+1/2}|$, $b_{i+3/2}$, and $a_{i-1/2}$; after shifting indices in the sum, the weights combine into $a_{i+1/2}+b_{i+1/2}$ plus the central weight.
5. For this bound to reduce to the old total variation, one needs $a_{i+1/2}\ge0$, $b_{i+1/2}\ge0$, and $1-a_{i+1/2}-b_{i+1/2}\ge0$, i.e. $a_{i+1/2}+b_{i+1/2}\le1$. Hence the TVD condition pairs $b_{i+1/2}$ with $a_{i+1/2}$, not with $a_{i-1/2}$.
6. Therefore the stated premise—that the pairing follows from the coefficients appearing in the update at point $i$—is false; the pairing comes from the adjacent-difference identity obtained by subtracting the updates at $i+1$ and $i$.

---

## 39. base_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb3::base`

**Question:** Consider the one-dimensional update $\tilde{c}_i^{n+1}=\tilde{c}_i^n-a_{i-1/2}(\tilde{c}_i^n-\tilde{c}_{i-1}^n)+b_{i+1/2}(\tilde{c}_{i+1}^n-\tilde{c}_i^n)$, where the coefficients $a_{i-1/2}$ and $b_{i+1/2}$ may depend on the solution. Using the total variation $\mathrm{TV}^n=\sum_i|\tilde{c}_{i+1}^n-\tilde{c}_i^n|$, explain how taking differences of adjacent values, applying the triangle inequality, summing over $i$, and shifting the summation index (neglecting boundary effects or assuming cyclic conditions) leads to $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$ when $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le 1$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb3::mc`

**Answer:**

Subtracting the update at $i$ from the update at $i+1$ gives
$$\tilde{c}_{i+1}^{n+1}-\tilde{c}_i^{n+1}=(1-a_{i+1/2}-b_{i+1/2})(\tilde{c}_{i+1}^n-\tilde{c}_i^n)+b_{i+3/2}(\tilde{c}_{i+2}^n-\tilde{c}_{i+1}^n)+a_{i-1/2}(\tilde{c}_i^n-\tilde{c}_{i-1}^n).$$
Because $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le 1$, the first coefficient is nonnegative, so the triangle inequality yields
$$|\tilde{c}_{i+1}^{n+1}-\tilde{c}_i^{n+1}|\le (1-a_{i+1/2}-b_{i+1/2})|\tilde{c}_{i+1}^n-\tilde{c}_i^n|+b_{i+3/2}|\tilde{c}_{i+2}^n-\tilde{c}_{i+1}^n|+a_{i-1/2}|\tilde{c}_i^n-\tilde{c}_{i-1}^n|.$$
Summing over $i$ and shifting the index in the last two sums (with cyclic boundaries or boundary terms neglected) replaces $b_{i+3/2}$ by $b_{i+1/2}$ and $a_{i-1/2}$ by $a_{i+1/2}$, both multiplying $|\tilde{c}_{i+1}^n-\tilde{c}_i^n|$. The coefficients then combine as $1-a_{i+1/2}-b_{i+1/2}+b_{i+1/2}+a_{i+1/2}=1$, giving $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$. Thus the scheme is total-variation diminishing, and this holds even when $a$ and $b$ depend on the solution, provided the stated bounds hold at every interface.

**Thinking:**

1. Write the update at $i+1$ and at $i$: $\tilde{c}_{i+1}^{n+1}=\tilde{c}_{i+1}^n-a_{i+1/2}(\tilde{c}_{i+1}^n-\tilde{c}_i^n)+b_{i+3/2}(\tilde{c}_{i+2}^n-\tilde{c}_{i+1}^n)$ and $\tilde{c}_i^{n+1}=\tilde{c}_i^n-a_{i-1/2}(\tilde{c}_i^n-\tilde{c}_{i-1}^n)+b_{i+1/2}(\tilde{c}_{i+1}^n-\tilde{c}_i^n)$.
2. Subtract the second from the first; the common difference $\tilde{c}_{i+1}^n-\tilde{c}_i^n$ collects the coefficient $1-a_{i+1/2}-b_{i+1/2}$, leaving the two extra terms $b_{i+3/2}(\tilde{c}_{i+2}^n-\tilde{c}_{i+1}^n)$ and $a_{i-1/2}(\tilde{c}_i^n-\tilde{c}_{i-1}^n)$.
3. The condition $a_{i+1/2}+b_{i+1/2}\le 1$ with $a,b\ge 0$ makes $1-a_{i+1/2}-b_{i+1/2}\ge 0$, so $|(1-a-b)x|= (1-a-b)|x|$ and the triangle inequality can be applied term by term without sign ambiguity.
4. Sum the resulting inequality over all $i$. The first sum already has the form $\sum_i(1-a_{i+1/2}-b_{i+1/2})|\tilde{c}_{i+1}^n-\tilde{c}_i^n|$.
5. In the second sum, set $j=i+1$: $\sum_i b_{i+3/2}|\tilde{c}_{i+2}^n-\tilde{c}_{i+1}^n|=\sum_j b_{j+1/2}|\tilde{c}_{j+1}^n-\tilde{c}_j^n|$. In the third, set $j=i-1$: $\sum_i a_{i-1/2}|\tilde{c}_i^n-\tilde{c}_{i-1}^n|=\sum_j a_{j+1/2}|\tilde{c}_{j+1}^n-\tilde{c}_j^n|$. Cyclic boundaries make these shifts exact; otherwise the mismatch is confined to boundary terms that are neglected.
6. All three sums now share the factor $|\tilde{c}_{i+1}^n-\tilde{c}_i^n|$, and the coefficients add to $1-a_{i+1/2}-b_{i+1/2}+b_{i+1/2}+a_{i+1/2}=1$, so $\mathrm{TV}^{n+1}\le\sum_i|\tilde{c}_{i+1}^n-\tilde{c}_i^n|=\mathrm{TV}^n$.
7. Since the argument only uses the pointwise bounds on $a$ and $b$ at each interface, it remains valid when the coefficients depend on the solution, which is the nonlinear case of interest.

---

## 40. trap_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb3::trap`

**Question:** In the one-dimensional update $\tilde{c}_i^{n+1}=\tilde{c}_i^n-a_{i-1/2}(\tilde{c}_i^n-\tilde{c}_{i-1}^n)+b_{i+1/2}(\tilde{c}_{i+1}^n-\tilde{c}_i^n)$, with cyclic boundary conditions or boundary effects neglected, the condition $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le 1$ is sufficient for $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$ only if the coefficients $a$ and $b$ are constant in space and time.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb3::mc`

**Answer:**

The claim is incorrect: the TVD property does not require $a$ and $b$ to be constant in space or time. Subtracting the update at $i$ from that at $i+1$ and applying the triangle inequality gives $|\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}|\le (1-a_{i+1/2}-b_{i+1/2})|\tilde c_{i+1}^n-\tilde c_i^n|+b_{i+3/2}|\tilde c_{i+2}^n-\tilde c_{i+1}^n|+a_{i-1/2}|\tilde c_i^n-\tilde c_{i-1}^n|$, where each coefficient is evaluated at its own interface. Summing over $i$ and shifting the index in the last two sums (valid under cyclic boundaries or when boundary effects are neglected) converts them into $\sum_i b_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$ and $\sum_i a_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$, so the total coefficient multiplying each $|\tilde c_{i+1}^n-\tilde c_i^n|$ is $1-a_{i+1/2}-b_{i+1/2}+b_{i+1/2}+a_{i+1/2}=1$. Hence $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$ follows from the pointwise conditions $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, and $a_{i+1/2}+b_{i+1/2}\le 1$ at every interface, with no assumption that $a$ or $b$ is spatially or temporally uniform; they may vary from interface to interface and from step to step, as in nonlinear schemes.

**Thinking:**

1. Write the update as $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)+b_{i+1/2}(\tilde c_{i+1}^n-\tilde c_i^n)$ and form the adjacent difference $\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}$.
2. Collecting terms gives $\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}=(1-a_{i+1/2}-b_{i+1/2})(\tilde c_{i+1}^n-\tilde c_i^n)+b_{i+3/2}(\tilde c_{i+2}^n-\tilde c_{i+1}^n)+a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$, with each coefficient attached to its own interface index.
3. Applying the triangle inequality and using $1-a_{i+1/2}-b_{i+1/2}\ge 0$ (from $a_{i+1/2}+b_{i+1/2}\le 1$) yields $|\tilde c_{i+1}^{n+1}-\tilde c_i^{n+1}|\le (1-a_{i+1/2}-b_{i+1/2})|\tilde c_{i+1}^n-\tilde c_i^n|+b_{i+3/2}|\tilde c_{i+2}^n-\tilde c_{i+1}^n|+a_{i-1/2}|\tilde c_i^n-\tilde c_{i-1}^n|$.
4. Summing over $i$ and shifting indices in the last two sums (legitimate for cyclic boundaries or when boundary terms are neglected) replaces $b_{i+3/2}|\tilde c_{i+2}^n-\tilde c_{i+1}^n|$ by $b_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$ and $a_{i-1/2}|\tilde c_i^n-\tilde c_{i-1}^n|$ by $a_{i+1/2}|\tilde c_{i+1}^n-\tilde c_i^n|$.
5. The three sums then share the factor $|\tilde c_{i+1}^n-\tilde c_i^n|$ with combined coefficient $1-a_{i+1/2}-b_{i+1/2}+b_{i+1/2}+a_{i+1/2}=1$, giving $\mathrm{TV}^{n+1}\le\mathrm{TV}^n$.
6. Nothing in steps 2–5 assumes $a$ or $b$ is independent of $i$ or $n$; only the pointwise inequalities $0\le a_{i+1/2}$, $0\le b_{i+1/2}$, $a_{i+1/2}+b_{i+1/2}\le 1$ at each interface are used, so the claim that constancy is required is false.

---

## 41. base_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb4::base2`

**Question:** In the one-dimensional explicit Euler advection scheme with $u>0$, CFL-satisfying Courant number $C$, and positive limiter $\Phi$, substituting the weighted flux into the update gives the expanded form (15.76). Explain why this expanded form does not satisfy the TVD form (15.73), and describe how the scheme is rewritten into the one-sided form $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$ with $a_{i-1/2}$ involving the gradient ratio $r_{i+1/2}=(\tilde c_i^n-\tilde c_{i-1}^n)/(\tilde c_{i+1}^n-\tilde c_i^n)$.

**Math audit (ch15-16-math-audit-v1):** Corrected r-identity (e=d/r, not -rd) and both limiter coefficients/signs; a=C[1-(1-C)/2(Phi_- - Phi_+/r)]. Item 42 is clean and unchanged.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb4::base2::tf`

**Answer:**

Expanding the weighted flux with $\tilde q_{i-1/2}^{L}=u\tilde c_{i-1}^n$ and $\tilde q_{i-1/2}^{H}=u\tilde c_{i-1}^n+u(1-C)/2\,(\tilde c_i^n-\tilde c_{i-1}^n)$ gives $\tilde c_i^{n+1}=\tilde c_i^n-C\big[\tilde c_i^n+\Phi_{i+1/2}\tfrac{1-C}{2}(\tilde c_{i+1}^n-\tilde c_i^n)\big]+C\big[\tilde c_{i-1}^n+\Phi_{i-1/2}\tfrac{1-C}{2}(\tilde c_i^n-\tilde c_{i-1}^n)\big]$, so the coefficient of $\tilde c_{i+1}^n-\tilde c_i^n$ is $b_{i-1/2}=-C\Phi_{i+1/2}(1-C)/2$. For $0<C<1$ and $\Phi_{i+1/2}>0$ this is strictly negative, whereas the TVD form (15.73) requires $a_{i+1/2}\ge0$, $b_{i+1/2}\ge0$ and $a_{i+1/2}+b_{i+1/2}\le1$; hence (15.76) is not in TVD form. The remedy is to regroup the negative forward-flux term with the upwind contribution. Let $d=\tilde c_i^n-\tilde c_{i-1}^n$ and $e=\tilde c_{i+1}^n-\tilde c_i^n$, so $r_{i+1/2}=d/e$ and hence $e=d/r_{i+1/2}$ (not $-r_{i+1/2}d$). Substituting into (15.76) gives $\tilde c_i^{n+1}=\tilde c_i^n-Cd-\frac{C(1-C)}{2}\Phi_{i+1/2}e+\frac{C(1-C)}{2}\Phi_{i-1/2}d=\tilde c_i^n-a_{i-1/2}d$, with $a_{i-1/2}=C\big[1-\tfrac{1-C}{2}(\Phi_{i-1/2}-\Phi_{i+1/2}/r_{i+1/2})\big]$. The TVD condition then reduces to the single scalar bound $0\le a_{i-1/2}\le1$ (equivalently $0\le C+\frac{C(1-C)}{2}(\Phi_{i+1/2}/r_{i+1/2}-\Phi_{i-1/2})\le1$), which is what the limiter $\Phi$ must enforce.

**Thinking:**

1. Start from the explicit Euler update $\tilde c_i^{n+1}=\tilde c_i^n-\frac{\Delta t}{\Delta x}(\tilde q_{i+1/2}-\tilde q_{i-1/2})$ with $C=u\Delta t/\Delta x$, and the weighted flux $\tilde q_{i-1/2}=\tilde q_{i-1/2}^{L}+\Phi_{i-1/2}(\tilde q_{i-1/2}^{H}-\tilde q_{i-1/2}^{L})$.
2. Insert the upwind flux $\tilde q_{i-1/2}^{L}=u\tilde c_{i-1}^n$ and the second-order flux $\tilde q_{i-1/2}^{H}=u\tilde c_{i-1}^n+u(1-C)/2\,(\tilde c_i^n-\tilde c_{i-1}^n)$; the difference of fluxes is $u(1-C)/2\,(\tilde c_i^n-\tilde c_{i-1}^n)$, so the weighted flux is $u\tilde c_{i-1}^n+\Phi_{i-1/2}u(1-C)/2\,(\tilde c_i^n-\tilde c_{i-1}^n)$.
3. Substituting at $i+1/2$ and $i-1/2$ and dividing by $\Delta x$ yields (15.76): $\tilde c_i^{n+1}=\tilde c_i^n-C[\tilde c_i^n+\Phi_{i+1/2}(1-C)/2\,(\tilde c_{i+1}^n-\tilde c_i^n)]+C[\tilde c_{i-1}^n+\Phi_{i-1/2}(1-C)/2\,(\tilde c_i^n-\tilde c_{i-1}^n)]$.
4. Read off the coefficient of the forward difference $\tilde c_{i+1}^n-\tilde c_i^n$: it is $b_{i-1/2}=-C\Phi_{i+1/2}(1-C)/2$. Since $0<C<1$ (CFL) and $\Phi_{i+1/2}>0$, this coefficient is negative, while the TVD form (15.73) demands $a_{i+1/2}\ge0$, $b_{i+1/2}\ge0$, $a_{i+1/2}+b_{i+1/2}\le1$. A negative $b$ therefore rules out the TVD form as written.
5. To repair the representation, with $d=\tilde c_i^n-\tilde c_{i-1}^n$ and $e=\tilde c_{i+1}^n-\tilde c_i^n$, the definition $r_{i+1/2}=d/e$ gives $e=d/r_{i+1/2}$ (not $-r_{i+1/2}d$). This converts the negative $b$ term into a term proportional to the backward difference.
6. Collecting the upwind term and this converted term gives the one-sided form $\tilde c_i^{n+1}=\tilde c_i^n-a_{i-1/2}(\tilde c_i^n-\tilde c_{i-1}^n)$ with $a_{i-1/2}=C\big[1-\frac{1-C}{2}(\Phi_{i-1/2}-\Phi_{i+1/2}/r_{i+1/2})\big]$.
7. In this one-sided form the TVD requirement is simply $0\le a_{i-1/2}\le1$, i.e. the limiter $\Phi$ must be chosen so that the bracketed quantity lies in $[0,1/C]$; this is the constraint that the flux limiter is designed to satisfy, with $\Phi\to0$ in steep regions and $\Phi\to1$ in smooth ones.

---

## 42. trap_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb4::base2::trap`

**Question:** In the one-dimensional explicit Euler advection scheme with $u>0$, CFL-satisfying Courant number $C$, and positive limiter $\Phi$, the expanded weighted-flux form (15.76) already satisfies the TVD coefficient conditions (15.73), because the coefficient $b_{i-1/2}$ multiplying $\tilde c_{i+1}^n-\tilde c_i^n$ is positive.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb4::base2::tf`

**Answer:**

The claim is incorrect. Expanding the weighted-flux scheme (15.74)–(15.75) with $\tilde q^{L}_{i-1/2}=u\tilde c^{n}_{i-1}$ and $\tilde q^{H}_{i-1/2}=u\tilde c^{n}_{i-1}+\frac{u(1-C)}{2}(\tilde c^{n}_{i}-\tilde c^{n}_{i-1})$ gives (15.76), in which the coefficient multiplying $\tilde c^{n}_{i+1}-\tilde c^{n}_{i}$ is $b_{i-1/2}=-C\Phi_{i+1/2}(1-C)/2$. For $0<C<1$ and $\Phi_{i+1/2}>0$ this coefficient is strictly negative, whereas the TVD form (15.73) requires $b_{i+1/2}\ge 0$; hence the expanded form does not satisfy the TVD coefficient conditions. The scheme must instead be rearranged into the one-sided form whose coefficient $a_{i-1/2}$ involves the gradient ratio $r_{i+1/2}$, and only then can the TVD constraints be imposed on $\Phi$.

**Thinking:**

1. Start from the explicit Euler update $\tilde c^{n+1}_i=\tilde c^{n}_i-\frac{\Delta t}{\Delta x}(\tilde q_{i+1/2}-\tilde q_{i-1/2})$ with the weighted flux $\tilde q_{i-1/2}=\tilde q^{L}_{i-1/2}+\Phi_{i-1/2}(\tilde q^{H}_{i-1/2}-\tilde q^{L}_{i-1/2})$, where $\tilde q^{L}_{i-1/2}=u\tilde c^{n}_{i-1}$ and $\tilde q^{H}_{i-1/2}=u\tilde c^{n}_{i-1}+\frac{u(1-C)}{2}(\tilde c^{n}_{i}-\tilde c^{n}_{i-1})$.
2. Substituting and using $C=u\Delta t/\Delta x$ yields the expanded form (15.76): $\tilde c^{n+1}_i=\tilde c^{n}_i-C\big[\tilde c^{n}_i+\Phi_{i+1/2}\frac{1-C}{2}(\tilde c^{n}_{i+1}-\tilde c^{n}_i)\big]+C\big[\tilde c^{n}_{i-1}+\Phi_{i-1/2}\frac{1-C}{2}(\tilde c^{n}_i-\tilde c^{n}_{i-1})\big]$.
3. Collect the coefficient of the forward difference $\tilde c^{n}_{i+1}-\tilde c^{n}_i$: it is $b_{i-1/2}=-C\Phi_{i+1/2}(1-C)/2$. With $0<C<1$ (CFL) and $\Phi_{i+1/2}>0$, this is strictly negative, not positive as the statement asserts.
4. The TVD form (15.73) requires the coefficient of $\tilde c^{n}_{i+1}-\tilde c^{n}_i$ to be nonnegative ($b_{i+1/2}\ge 0$). Since the expanded form gives a negative coefficient, it fails the TVD coefficient condition; the false premise is precisely the sign of $b_{i-1/2}$.
5. The remedy is to rewrite the update in the one-sided form with coefficient $a_{i-1/2}$ built from the gradient ratio $r_{i+1/2}$, so that the TVD constraints can be imposed on the limiter $\Phi$; the expanded form alone is not TVD.

---

## 43. base_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb7::base1`

**Question:** Consider the one-dimensional, positive-velocity ($u>0$), explicit-Euler, CFL-limited ($0\le C\le1$) finite-volume advection scheme with weighted interface flux $\tilde q_{i-1/2}=\tilde q^{L}_{i-1/2}+\Phi_{i-1/2}(\tilde q^{H}_{i-1/2}-\tilde q^{L}_{i-1/2})$, where $\Phi(r)$ is the flux limiter and $r=(\tilde c_i-\tilde c_{i-1})/(\tilde c_{i+1}-\tilde c_i)$ is the gradient ratio. Explain why the two second-order choices $\Phi=1$ (Lax-Wendroff) and $\Phi=r$ (Beam-Warming) cannot be used as they stand, why $\Phi(1)=1$ is nevertheless required, and how the four limiters van Leer, minmod, superbee and MC are constructed to resolve this conflict.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb7::base1::sc`

**Answer:**

For $u>0$ and $0\le C\le1$, the TVD sufficient conditions on the limiter are $\Phi(r)\le2$ and $\Phi(r)/r\le2$. The Lax-Wendroff choice $\Phi=1$ is second order but violates the second bound when $r$ is small, since $\Phi/r=1/r$ becomes arbitrarily large, while the Beam-Warming choice $\Phi=r$ is second order but violates $\Phi\le2$ when $r$ is large. Near $r=1$ the data are locally linear, so second-order accuracy should be attainable there; this motivates the normalization $\Phi(1)=1$, which both $\Phi=1$ and $\Phi=r$ satisfy. One therefore interpolates between these two second-order forms while staying inside the TVD region, giving van Leer $\Phi=(r+|r|)/(1+|r|)$, minmod $\Phi=\max(0,\min(1,r))$, superbee $\Phi=\max(0,\min(1,2r),\min(2,r))$, and MC $\Phi=\max(0,\min(2r,(1+r)/2,2))$. Each satisfies $\Phi(1)=1$, obeys the TVD bounds, and vanishes for $r\le0$ at local extrema; because the limiter depends on the flow direction, the ratio $r$ must be redefined if the velocity changes sign.

**Thinking:**

1. With $u>0$ and $0\le C\le1$, the weighted interface flux $\tilde q_{i-1/2}=\tilde q^{L}_{i-1/2}+\Phi_{i-1/2}(\tilde q^{H}_{i-1/2}-\tilde q^{L}_{i-1/2})$ is TVD provided the limiter obeys the worst-case bounds $\Phi(r)\le2$ and $\Phi(r)/r\le2$ over the allowed Courant range.
2. Test $\Phi=1$: the first bound holds, but $\Phi/r=1/r$ exceeds 2 as soon as $r<1/2$, so the Lax-Wendroff limiter leaves the TVD region for small $r$ even though it is second order.
3. Test $\Phi=r$: the ratio bound $\Phi/r=1$ holds, but $\Phi=r$ exceeds 2 for $r>2$, so the Beam-Warming limiter leaves the TVD region for large $r$.
4. When $r\to1$ the neighboring gradients are equal and the solution is locally linear; a second-order scheme is then admissible, so the limiter should satisfy $\Phi(1)=1$. Both $\Phi=1$ and $\Phi=r$ meet this condition, which identifies them as the two second-order endpoints to interpolate between.
5. Interpolating between them while respecting $\Phi\le2$ and $\Phi/r\le2$ yields the listed limiters: van Leer $(r+|r|)/(1+|r|)$, minmod $\max(0,\min(1,r))$, superbee $\max(0,\min(1,2r),\min(2,r))$, and MC $\max(0,\min(2r,(1+r)/2,2))$; direct substitution shows each gives $\Phi(1)=1$ and stays within both bounds.
6. For $r\le0$ (a local extremum) all four expressions return $\Phi=0$, which suppresses the antidiffusive correction and preserves monotonicity there.
7. Since the upwind/downwind stencil and hence the definition of $r$ are tied to the sign of $u$, a change in flow direction requires redefining $r$ accordingly before applying the same limiter formulas.

---

## 44. trap_qa — `Introduction to Geophysical Fluid Dynamics::c108::qb7::base1::trap`

**Question:** In the one-dimensional, $u>0$, explicit-Euler, CFL-limited ($0\le C\le1$) weighted-flux scheme with limiter $\Phi(r)$ and gradient ratio $r=(\tilde c_i-\tilde c_{i-1})/(\tilde c_{i+1}-\tilde c_i)$, the second-order Lax-Wendroff choice $\Phi=1$ satisfies the TVD sufficient conditions $\Phi(r)\le2$ and $\Phi(r)/r\le2$ for every $r>0$, so it may be used without modification wherever the solution is smooth.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c108::qb7::base1::sc`

**Answer:**

The claim is incorrect. For the Lax-Wendroff choice $\Phi(r)=1$, the TVD sufficient condition $\Phi(r)\le 2$ is satisfied, but the second condition $\Phi(r)/r\le 2$ becomes $1/r\le 2$, which fails for every $0<r<1/2$ because $1/r$ grows without bound as $r\to 0^+$. Thus $\Phi=1$ is second order but lies outside the TVD region for small $r$, so it cannot be used unmodified wherever the solution is smooth. The corrected requirement is to choose a limiter that stays within $\Phi(r)\le 2$ and $\Phi(r)/r\le 2$ for all $r>0$, for example by interpolating between $\Phi=1$ and $\Phi=r$ (or using van Leer, minmod, superbee, or MC), while retaining $\Phi(1)=1$ so that second-order accuracy is recovered near $r=1$.

**Thinking:**

1. The scheme is the one-dimensional weighted-flux scheme with $u>0$, explicit Euler, $0\le C\le 1$, and $r=(\tilde c_i-\tilde c_{i-1})/(\tilde c_{i+1}-\tilde c_i)>0$; the TVD sufficient conditions are $\Phi(r)\le 2$ and $\Phi(r)/r\le 2$.
2. For the Lax-Wendroff choice $\Phi(r)=1$, the first condition gives $1\le 2$, which holds for all $r>0$.
3. The second condition gives $\Phi(r)/r=1/r\le 2$, i.e. $r\ge 1/2$. Hence for $0<r<1/2$ the ratio $1/r$ exceeds $2$ and diverges as $r\to 0^+$.
4. Therefore the premise that $\Phi=1$ satisfies $\Phi(r)/r\le 2$ for every $r>0$ is false: the Lax-Wendroff choice leaves the TVD region for small $r$, even though it is second order.
5. The Beam-Warming choice $\Phi=r$ is the complementary case: it satisfies $\Phi/r=1\le 2$ but violates $\Phi\le 2$ for $r>2$, so it leaves the TVD region for large $r$.
6. Both choices satisfy $\Phi(1)=1$, which is the condition for second-order accuracy when $r\approx 1$ (nearly linear solution). A valid limiter must interpolate between them while staying inside the TVD region, e.g. van Leer $\Phi=(r+|r|)/(1+|r|)$, minmod $\Phi=\max(0,\min(1,r))$, superbee $\Phi=\max(0,\min(1,2r),\min(2,r))$, or MC $\Phi=\max(0,\min(2r,(1+r)/2,2))$.
7. The limiter also depends on flow direction, so if the velocity changes sign the ratio $r$ must be redefined accordingly; the corrected conclusion is that $\Phi=1$ must be limited, not used unmodified.

---

## 45. base_qa — `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2`

**Question:** The Rossby number $Ro=U/(\Omega L)$ can be made small in two ways: by weak velocities (small $U$) or by a laterally extensive flow pattern (large $L$). Which route defines quasi-geostrophic dynamics, and what is the status of near-geostrophic motions produced by the other route? Assume an $f$-plane with rotation rate $\Omega$, velocity scale $U$, and horizontal length scale $L$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2::sc`

**Answer:**

Quasi-geostrophic dynamics is defined by the small-$U$ route: with $Ro=U/(\Omega L)\ll 1$ achieved through weak velocities, the governing equations take their simplest form and the resulting formalism is called quasi-geostrophic. The large-$L$ route also yields $Ro\ll 1$ and hence near-geostrophic motions, but these are not quasi-geostrophic in the intended sense: they would be improperly represented by quasi-geostrophic dynamics. Thus the two routes are not interchangeable—only the small-$U$ branch lies within the scope of quasi-geostrophic theory, while the large-$L$ branch marks its applicability boundary.

**Thinking:**

1. Start from the definition $Ro = U/(\Omega L)$ on an $f$-plane with rotation rate $\Omega$; near-geostrophic balance requires $Ro \ll 1$.
2. The smallness of $Ek$ already removes vertical friction except in thin boundary layers, and excluding fast small-amplitude waves makes the temporal Rossby number no larger than $Ro$; by elimination the remaining requirement is $Ro \ll 1$.
3. $Ro \ll 1$ can be realized either by small $U$ (weak velocities) or by large $L$ (laterally extensive flow), since $Ro$ depends on the ratio $U/L$.
4. The small-$U$ choice keeps the formulation simplest and is the one that carries the name quasi-geostrophic dynamics.
5. The large-$L$ choice still gives $Ro \ll 1$, so the flow is nearly geostrophic, but the quasi-geostrophic formalism does not represent it properly; such motions therefore fall outside the intended scope of quasi-geostrophic dynamics.
6. Conclusion: quasi-geostrophic dynamics corresponds to the small-$U$ route, and the large-$L$ route produces near-geostrophic motions that are not quasi-geostrophic.

---

## 46. trap_qa — `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2::trap`

**Question:** Quasi-geostrophic dynamics represents all near-geostrophic flows, including those whose small Rossby number arises from a laterally extensive flow pattern (large $L$).

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c109::qb3::base2::sc`

**Answer:**

The claim is incorrect. Quasi-geostrophic dynamics is the branch obtained by making the Rossby number $Ro=U/(\Omega L)$ small through weak velocities (small $U$), not through a laterally extensive flow pattern (large $L$). Near-geostrophic motions whose small $Ro$ arises from large $L$ are physically possible, but they would be improperly represented by quasi-geostrophic dynamics. Thus the formalism does not cover all near-geostrophic flows; its scope is restricted to the small-$U$ route.

**Thinking:**

1. The near-geostrophic balance requires the Rossby number $Ro=U/(\Omega L)$ to be small, after the Ekman number is small enough that vertical friction is negligible outside thin boundary layers and after excluding fast small-amplitude waves so that the temporal Rossby number does not exceed $Ro$.
2. The condition $Ro\ll 1$ can be met in two distinct ways: either $U$ is small (weak velocities) or $L$ is large (laterally extensive flow).
3. The quasi-geostrophic formulation is constructed by adopting the first route, small $U$, because it yields the simplest reduced dynamics.
4. The second route, large $L$, also produces nearly geostrophic flows, but the scaling assumptions underlying quasi-geostrophic dynamics do not match that regime.
5. Therefore the statement that quasi-geostrophic dynamics represents all near-geostrophic flows, including the large-$L$ branch, is false: the large-$L$ near-geostrophic motions would be improperly represented by it.
6. The corrected result is that quasi-geostrophic dynamics corresponds specifically to the small-$U$ realization of $Ro\ll 1$, and its applicability excludes near-geostrophic flows whose small Rossby number comes from large $L$.

---

## 47. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb1::base1`

**Question:** In the $(x,y,z)$ Cartesian coordinate system, how is the density field written to express the condition that vertical displacements of density surfaces are small, and what is the corresponding equivalent statement in the $(x,y,\rho)$ coordinate system?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb1::base1::tf`

**Answer:**

In $(x,y,z)$ coordinates the density is split into a horizontally uniform, time-independent basic stratification plus a weak perturbation, $\rho(x,y,z,t)=\bar{\rho}(z)+\rho'(x,y,z,t)$ with $|\rho'|\ll|\bar{\rho}|$; this small relative perturbation is the statement that density surfaces are only slightly displaced vertically. The equivalent description in $(x,y,\rho)$ coordinates is obtained by inverting the basic profile, $z=\bar{z}(\rho)+z'(x,y,\rho,t)$ with $|z'|\ll|\bar{z}|$, where $\bar{z}(\rho)$ is the inverse of $\bar{\rho}(z)$. Because to first approximation $\rho$ and $z$ are uniquely related through $\bar{\rho}(z)$ or $\bar{z}(\rho)$, the two forms carry the same information and the density-coordinate version offers no real advantage, so the quasi-geostrophic formulation is kept in $(x,y,z)$.

**Thinking:**

1. The starting point is the assumption that vertical displacements of density surfaces are small, which is expressed as a weak perturbation of a basic state rather than as a full nonlinear density field.
2. In $(x,y,z)$ coordinates, write $\rho=\bar{\rho}(z)+\rho'(x,y,z,t)$, where $\bar{\rho}(z)$ is horizontally uniform and independent of time and alone gives a resting hydrostatic state; the smallness condition is $|\rho'|\ll|\bar{\rho}|$.
3. To express the same condition in $(x,y,\rho)$ coordinates, invert the basic profile: since $\rho=\bar{\rho}(z)$ to first approximation, $z=\bar{z}(\rho)$ with $\bar{z}=\bar{\rho}^{-1}$, and the perturbed field is $z=\bar{z}(\rho)+z'(x,y,\rho,t)$ with $|z'|\ll|\bar{z}|$.
4. The two statements are equivalent because $\rho$ and $z$ are uniquely related at leading order through $\bar{\rho}(z)$ or its inverse $\bar{z}(\rho)$; a small $\rho'$ corresponds to a small vertical displacement $z'$ of the density surfaces.
5. Since the density-coordinate form adds no information beyond the Cartesian one, the quasi-geostrophic dynamics is formulated in $(x,y,z)$, with $\bar{\rho}(z)$ as the basic stratification and the motion treated as a weak perturbation of it.

---

## 48. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb1::base1::trap`

**Question:** In the $(x,y,z)$ coordinate system, the density field is written as $\rho=\bar{\rho}(z)+\rho'(x,y,z,t)$ with $|\rho'|\ll|\bar{\rho}|$, and the equivalent statement in $(x,y,\rho)$ coordinates is $z=\bar{z}(\rho)+z'(x,y,\rho,t)$ with $|z'|\ll|\bar{z}|$; because $\rho$ and $z$ are uniquely related in first approximation, the density-coordinate formulation is adopted in preference to the Cartesian formulation.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb1::base1::tf`

**Answer:**

The claim is incorrect. The small-displacement restriction is expressed equivalently as $\rho=\bar{\rho}(z)+\rho'(x,y,z,t)$ with $|\rho'|\ll|\bar{\rho}|$ in $(x,y,z)$ coordinates and as $z=\bar{z}(\rho)+z'(x,y,\rho,t)$ with $|z'|\ll|\bar{z}|$ in $(x,y,\rho)$ coordinates. Because $\rho$ and $z$ are, in first approximation, uniquely related through $\bar{\rho}(z)$ or its inverse $\bar{z}(\rho)$, the density-coordinate formulation is merely equivalent and offers no real advantage. Consequently, the quasi-geostrophic dynamics is formulated in the $(x,y,z)$ Cartesian coordinate system, not in the density coordinate system.

**Thinking:**

1. The starting restriction is that vertical displacements of density surfaces are small. In Cartesian coordinates this is written $\rho=\bar{\rho}(z)+\rho'(x,y,z,t)$ with $|\rho'|\ll|\bar{\rho}|$, where $\bar{\rho}(z)$ is the horizontally uniform, time-independent basic stratification.
2. The equivalent statement in density coordinates is $z=\bar{z}(\rho)+z'(x,y,\rho,t)$ with $|z'|\ll|\bar{z}|$, obtained by inverting the basic profile.
3. In first approximation $\rho$ and $z$ are uniquely related via $\bar{\rho}(z)$ or its inverse $\bar{z}(\rho)$, so the two descriptions carry the same information at leading order.
4. This equivalence means the density-coordinate formulation gives no real advantage over the Cartesian one; it does not imply that density coordinates should be preferred.
5. The formulation actually followed is the $(x,y,z)$ Cartesian system, with $\bar{\rho}(z)$ alone in hydrostatic rest and the motion treated as a weak perturbation of it.
6. Therefore the claim that the density-coordinate formulation is adopted in preference to the Cartesian formulation is false; the correct conclusion is that the quasi-geostrophic dynamics is formulated in $(x,y,z)$ coordinates.

---

## 49. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb4::base`

**Question:** In the quasi-geostrophic momentum equations on a beta plane, the geostrophic velocity is substituted into the small terms of the momentum equations. Using the Boussinesq approximation with constant reference density $\rho_0>0$, Coriolis parameter $f_0\ne0$, and $|\beta_0 y|\ll f_0$, what corrected horizontal momentum balances result, and which correction terms appear in them?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb4::mc`

**Answer:**

With the Boussinesq approximation (constant $\rho_0>0$), $f_0\ne0$, and $|\beta_0 y|\ll f_0$, substituting the geostrophic velocity into the small terms of the horizontal momentum equations gives the corrected balances (16.9a,b). The $x$-momentum balance is $$-\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial y\partial t}-\frac{1}{\rho_0^2 f_0^2}J\!\left(p',\frac{\partial p'}{\partial y}\right)-\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial y\partial z}-f_0 v-\frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial x}=-\frac{1}{\rho_0}\frac{\partial p'}{\partial x},$$ and the $y$-momentum balance is $$\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial x\partial t}+\frac{1}{\rho_0^2 f_0^2}J\!\left(p',\frac{\partial p'}{\partial x}\right)+\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial x\partial z}+f_0 u-\frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial y}=-\frac{1}{\rho_0}\frac{\partial p'}{\partial y}.$$ Thus the leading geostrophic terms $-f_0 v$ and $+f_0 u$ are retained alongside four classes of corrections: local acceleration ($\partial^2 p'/\partial t\partial y$ and $\partial^2 p'/\partial t\partial x$), Jacobian nonlinearity ($J(p',\partial p'/\partial y)$ and $J(p',\partial p'/\partial x)$), beta-plane terms proportional to $\beta_0 y$, and vertical-advection terms proportional to $w$. These small non-geostrophic terms are what determine the ageostrophic velocity; the $w$-dependent terms are retained here but are subsequently dropped as corrections to corrections.

**Thinking:**

1. The dominant momentum balance is geostrophic, so the horizontal momentum equations can be written with the geostrophic terms kept at leading order and all remaining terms treated as small corrections. On the beta plane the Coriolis parameter is $f=f_0+\beta_0 y$ with $|\beta_0 y|\ll f_0$, and the Boussinesq approximation supplies a constant reference density $\rho_0>0$.
2. The geostrophic velocity is obtained by balancing the pressure-gradient force against the Coriolis force: $u_g=-(1/\rho_0 f_0)\,\partial p'/\partial y$ and $v_g=(1/\rho_0 f_0)\,\partial p'/\partial x$. Substituting these expressions into the small terms (local acceleration, nonlinear advection, beta correction, and vertical advection) converts each into a term built from $p'$ and its derivatives.
3. For the $x$-momentum equation, the local acceleration $-\partial u_g/\partial t$ becomes $-\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial y\partial t}$, the nonlinear advection produces the Jacobian term $-\frac{1}{\rho_0^2 f_0^2}J(p',\partial p'/\partial y)$, the vertical advection $-w\,\partial u_g/\partial z$ gives $-\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial y\partial z}$, and the beta correction $-\beta_0 y\,v_g$ gives $-\frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial x}$. Retaining $-f_0 v$ and the pressure-gradient term $-\frac{1}{\rho_0}\frac{\partial p'}{\partial x}$ yields (16.9a).
4. For the $y$-momentum equation, the same substitution with $v_g=(1/\rho_0 f_0)\,\partial p'/\partial x$ gives $+\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial x\partial t}$, $+\frac{1}{\rho_0^2 f_0^2}J(p',\partial p'/\partial x)$, $+\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial x\partial z}$, and $-\frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial y}$, together with $+f_0 u$ and $-\frac{1}{\rho_0}\frac{\partial p'}{\partial y}$, yielding (16.9b).
5. The signs follow from the alternating signs of $u_g$ and $v_g$ in terms of $p'$: the $x$-equation corrections carry minus signs while the $y$-equation corrections carry plus signs, and the beta terms are negative in both equations because they multiply $v_g$ and $u_g$ with the appropriate sign.
6. The resulting balances keep the leading geostrophic terms $-f_0 v$ and $+f_0 u$ and add four classes of small corrections: local acceleration, Jacobian nonlinearity, beta-plane terms, and $w$-dependent vertical advection. These corrections are precisely the ageostrophic terms needed to compute the ageostrophic velocity; the $w$-terms are retained in (16.9) but are subsequently neglected as corrections to corrections.

---

## 50. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb4::trap`

**Question:** In the corrected quasi-geostrophic momentum balances (16.9a,b) obtained by substituting the geostrophic velocity into the small terms, the vertical-advection terms involving $w$ are absent, and the only corrections to the leading geostrophic terms are local acceleration, Jacobian nonlinearity, and beta terms.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb4::mc`

**Answer:**

The claim is incorrect. The corrected balances (16.9a,b) do contain the $w$-dependent vertical-advection terms: (16.9a) includes $-\frac{1}{\rho_0 f_0}w\,\frac{\partial^2 p'}{\partial y\,\partial z}$ and (16.9b) includes $+\frac{1}{\rho_0 f_0}w\,\frac{\partial^2 p'}{\partial x\,\partial z}$. Thus the full set of corrections to the leading geostrophic terms $-f_0 v$ and $+f_0 u$ consists of local acceleration, Jacobian nonlinearity, beta terms, and these vertical-advection terms. The $w$-terms are retained in (16.9a,b) and are only subsequently neglected as corrections to corrections, not absent from the balances themselves.

**Thinking:**

1. Start from the momentum equations in which the dominant balance is geostrophic, so the remaining terms are small corrections; substituting the geostrophic velocity into those small terms produces the corrected balances (16.9a,b).
2. In (16.9a), the left-hand side reads $-\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial y\partial t} - \frac{1}{\rho_0^2 f_0^2}J(p',\frac{\partial p'}{\partial y}) - \frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial y\partial z} - f_0 v - \frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial x} = -\frac{1}{\rho_0}\frac{\partial p'}{\partial x}$.
3. In (16.9b), the left-hand side reads $+\frac{1}{\rho_0 f_0}\frac{\partial^2 p'}{\partial x\partial t} + \frac{1}{\rho_0^2 f_0^2}J(p',\frac{\partial p'}{\partial x}) + \frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial x\partial z} + f_0 u - \frac{\beta_0}{\rho_0 f_0}y\frac{\partial p'}{\partial y} = -\frac{1}{\rho_0}\frac{\partial p'}{\partial y}$.
4. Both equations explicitly display a term proportional to $w$: $-\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial y\partial z}$ in (16.9a) and $+\frac{1}{\rho_0 f_0}w\frac{\partial^2 p'}{\partial x\partial z}$ in (16.9b). Hence the assertion that the $w$-terms are absent is false.
5. The $w$-terms are of higher order than the other corrections (they are corrections to corrections) and are dropped only at a later stage of the approximation; their omission from the final reduced system does not mean they are missing from (16.9a,b).
6. Therefore the corrected statement is that (16.9a,b) retain local acceleration, Jacobian nonlinearity, beta terms, and the $w$-dependent vertical-advection terms, with the latter subsequently neglected.

---

## 51. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb5::base2`

**Question:** Using the Jacobian operator $J(a,b)=(\partial a/\partial x)(\partial b/\partial y)-(\partial a/\partial y)(\partial b/\partial x)$, derive the first-order ageostrophic velocity corrections (16.10a,b) obtained by dropping the $w$-terms from (16.9a,b), and then substitute them into the continuity equation to obtain the expression (16.11) for $\partial w/\partial z$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb5::base2::mc`

**Answer:**

With the $w$-terms dropped from the horizontal momentum equations (16.9a,b), the remaining terms are the geostrophic balance plus the small local-acceleration, nonlinear-advection and beta-plane corrections. Solving the resulting linear relations for $u$ and $v$ gives $$u=-\frac{1}{\rho_0 f_0}\frac{\partial p'}{\partial y}-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial x}-\frac{1}{\rho_0^2 f_0^3}J\!\left(p',\frac{\partial p'}{\partial x}\right)+\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial y},$$ $$v=+\frac{1}{\rho_0 f_0}\frac{\partial p'}{\partial x}-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial y}-\frac{1}{\rho_0^2 f_0^3}J\!\left(p',\frac{\partial p'}{\partial y}\right)-\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial x},$$ where the first term in each is the nondivergent geostrophic flow and the remaining terms are the first-order ageostrophic corrections. Substituting these into the incompressible continuity equation $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$ and using $\nabla^2=\partial^2/\partial x^2+\partial^2/\partial y^2$ yields $$\frac{\partial w}{\partial z}=\frac{1}{\rho_0 f_0^2}\left[\frac{\partial}{\partial t}\nabla^2 p'+\frac{1}{\rho_0 f_0}J\!\left(p',\nabla^2 p'\right)+\beta_0\frac{\partial p'}{\partial x}\right].$$ The geostrophic parts cancel identically in the horizontal divergence, so the small but nonzero $\partial w/\partial z$ is produced entirely by the ageostrophic corrections, which is consistent with $w$ being small enough that its advection terms are only a correction to corrections.

**Thinking:**

1. The horizontal momentum equations (16.9a,b) contain the geostrophic balance plus small terms: local acceleration, nonlinear advection, and the beta-plane variation of $f$. Since $w$ is small, the $w$-terms in the advection operator are a correction to corrections and are dropped, leaving a linear problem for $u$ and $v$.
2. Solving the resulting relations order by order: the leading balance gives $u_g=-(\rho_0 f_0)^{-1}\partial p'/\partial y$ and $v_g=+(\rho_0 f_0)^{-1}\partial p'/\partial x$. The next order replaces $f$ by $f_0+\beta_0 y$ and includes the material derivative of the geostrophic velocity, producing the terms with $\partial_t\partial_x p'$, $\partial_t\partial_y p'$, $J(p',\partial_x p')$, $J(p',\partial_y p')$, and $\beta_0 y$.
3. Collecting these gives (16.10a,b): $u=u_g-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial x}-\frac{1}{\rho_0^2 f_0^3}J(p',\partial_x p')+\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial y}$ and $v=v_g-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial y}-\frac{1}{\rho_0^2 f_0^3}J(p',\partial_y p')-\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial x}$.
4. The geostrophic part is nondivergent: $\partial u_g/\partial x+\partial v_g/\partial y=-(\rho_0 f_0)^{-1}\partial_{xy}p'+(\rho_0 f_0)^{-1}\partial_{yx}p'=0$. Hence the horizontal divergence comes solely from the ageostrophic corrections, which is why it is small.
5. Taking the divergence of the ageostrophic terms: the local-acceleration terms give $-(\rho_0 f_0^2)^{-1}\partial_t(\partial_{xx}p'+\partial_{yy}p')=-(\rho_0 f_0^2)^{-1}\partial_t\nabla^2 p'$; the beta terms give $+(\beta_0/\rho_0 f_0^2)\partial_x p'$ after the $y$-derivatives cancel; and the Jacobian terms combine into $-(\rho_0^2 f_0^3)^{-1}J(p',\nabla^2 p')$ using the antisymmetry and product rule for $J$.
6. Continuity $\partial u/\partial x+\partial v/\partial y+\partial w/\partial z=0$ then gives $\partial w/\partial z=-(\partial u/\partial x+\partial v/\partial y)=\frac{1}{\rho_0 f_0^2}[\partial_t\nabla^2 p'+\frac{1}{\rho_0 f_0}J(p',\nabla^2 p')+\beta_0\partial_x p']$, which is (16.11).
7. The result is consistent with the stated assumptions: small Rossby number, $|\beta_0 y|\ll f_0$, constant $\rho_0$, and $w$ small enough that its advection terms are negligible at this order.

---

## 52. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb5::base2::trap`

**Question:** Substituting the first-order ageostrophic velocity corrections (16.10a,b) into the continuity equation gives $\partial w/\partial z=\frac{1}{\rho_0 f_0^2}\left[\frac{\partial}{\partial t}\nabla^2 p'+\frac{1}{\rho_0 f_0}J(p',\nabla^2 p')-\beta_0\frac{\partial p'}{\partial x}\right]$, with a minus sign on the beta term.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb5::base2::mc`

**Answer:**

The claim is incorrect: the beta term in the vertical-velocity-gradient relation carries a plus sign, not a minus sign. With $J(a,b)=(\partial a/\partial x)(\partial b/\partial y)-(\partial a/\partial y)(\partial b/\partial x)$ and the $w$-terms dropped from the momentum equations, the first-order ageostrophic velocities are $u=-\frac{1}{\rho_0 f_0}\frac{\partial p'}{\partial y}-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial x}-\frac{1}{\rho_0^2 f_0^3}J\left(p',\frac{\partial p'}{\partial x}\right)+\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial y}$ and $v=\frac{1}{\rho_0 f_0}\frac{\partial p'}{\partial x}-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\partial y}-\frac{1}{\rho_0^2 f_0^3}J\left(p',\frac{\partial p'}{\partial y}\right)-\frac{\beta_0}{\rho_0 f_0^2}y\frac{\partial p'}{\partial x}$. Substituting these into the continuity equation gives the corrected result $$\frac{\partial w}{\partial z}=\frac{1}{\rho_0 f_0^2}\left[\frac{\partial}{\partial t}\nabla^2 p'+\frac{1}{\rho_0 f_0}J(p',\nabla^2 p')+\beta_0\frac{\partial p'}{\partial x}\right],$$ where $\nabla^2=\partial^2/\partial x^2+\partial^2/\partial y^2$. Thus the beta contribution is $+\beta_0\partial p'/\partial x$ inside the bracket.

**Thinking:**

1. The Jacobian is defined as $J(a,b)=(\partial a/\partial x)(\partial b/\partial y)-(\partial a/\partial y)(\partial b/\partial x)$, and the improved flow has a small but nonzero divergence because it departs weakly from the nondivergent geostrophic flow.
2. The vertical velocity is nonzero but very small, so the $w$-terms in the advection operator are corrections to corrections and are dropped from the momentum equations before solving for $u$ and $v$.
3. Solving the resulting equations gives the first-order ageostrophic velocities (16.10a,b), which contain the geostrophic terms plus corrections involving $\partial_t\partial_x p'$, $\partial_t\partial_y p'$, the Jacobian terms, and the $\beta_0 y$ terms.
4. Substituting these expressions into the continuity equation (16.6d) yields the vertical-velocity-gradient relation (16.11): $\partial w/\partial z=\frac{1}{\rho_0 f_0^2}[\partial_t\nabla^2 p'+\frac{1}{\rho_0 f_0}J(p',\nabla^2 p')+\beta_0\partial p'/\partial x]$.
5. The beta term therefore appears with a plus sign inside the bracket. The proposed relation with $-\beta_0\partial p'/\partial x$ has the wrong sign, so the claim is false and the corrected expression is the one with $+\beta_0\partial p'/\partial x$.

---

## 53. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb6::base1`

**Question:** In the quasi-geostrophic density equation, explain why the geostrophic velocity expressions (16.8) suffice without the first-order ageostrophic corrections (16.10), and derive the resulting equation (16.12) in terms of $p'$, $\rho'$, $w$, and the stratification frequency $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$. State the assumptions under which this reduction holds.

**Math audit (ch15-16-math-audit-v1):** Answer wording: 'negligible' contradicted retaining d rho'/dt; changed to 'small ... retained at leading order'. Item 54 did not claim neglect; minor clarification only.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb6::base1::mc`

**Answer:**

In the density equation the time-derivative term $\partial\rho'/\partial t$ is small because $\rho'$ is small and the time scale is long; it is nevertheless retained at leading order in (16.12), because the smallness of the terms is what makes the ageostrophic corrections (16.10) higher order in this equation. The term containing $w$ is even smaller because $w$ is itself an ageostrophic correction to an already weak horizontal velocity; the remaining advective terms are products of the small $\rho'$ with the small horizontal velocities. Consequently the ageostrophic corrections (16.10) would enter only at higher order and the geostrophic expressions (16.8) suffice. Writing the horizontal advection with the geostrophic velocity, $\mathbf{u}_g=(1/\rho_0 f_0)(-\partial p'/\partial y,\,\partial p'/\partial x)$, gives $\mathbf{u}_g\cdot\nabla_h\rho'=(1/\rho_0 f_0)J(p',\rho')$, and introducing $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$ turns the buoyancy term into $-\rho_0 N^2 w/g$, so that $$\frac{\partial\rho'}{\partial t}+\frac{1}{\rho_0 f_0}J(p',\rho')-\frac{\rho_0 N^2}{g}w=0,$$ which is (16.12). This reduction assumes the Boussinesq approximation with constant $\rho_0>0$, a small density perturbation $|\rho'|\ll|\bar{\rho}|$ about a horizontally uniform, hydrostatically balanced $\bar{\rho}(z)$, a small Rossby number with time scales longer than the inertial period, $f_0\ne0$, and the neglect of $w\,\partial\rho'/\partial z$ and of vertical density diffusion.

**Thinking:**

1. Start from the density equation for the perturbation $\rho'$ about a horizontally uniform basic state $\bar{\rho}(z)$, with horizontal velocity $\mathbf{u}_h$ and vertical velocity $w$: $\partial_t\rho'+\mathbf{u}_h\cdot\nabla_h\rho'+w\,\partial_z\bar{\rho}=0$ (vertical advection of $\rho'$ and diffusion neglected).
2. Estimate each term: $\partial_t\rho'$ is small because $\rho'$ is small and the time scale is long, but it is retained at leading order in (16.12) (its smallness means higher-order corrections in it can be dropped, not that the term is deleted); the $w$-term is even smaller because $w$ comes from the ageostrophic correction to an already weak horizontal velocity; the advective term is a product of the small $\rho'$ and the small horizontal velocity.
3. Because the advective term is already of the same small order as the retained terms, replacing $\mathbf{u}_h$ by its geostrophic part changes it only at higher order; hence the corrections (16.10) are unnecessary and (16.8) suffices.
4. With $\mathbf{u}_g=(1/\rho_0 f_0)(-\partial p'/\partial y,\ \partial p'/\partial x)$, the horizontal advection becomes $\mathbf{u}_g\cdot\nabla_h\rho'=(1/\rho_0 f_0)(-p'_y\rho'_x+p'_x\rho'_y)=(1/\rho_0 f_0)J(p',\rho')$.
5. Using hydrostatic balance for the basic state, $d\bar{\rho}/dz=-\rho_0 N^2/g$ with $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$, the vertical advection term is $w\,d\bar{\rho}/dz=-(\rho_0 N^2/g)w$.
6. Combining gives $\partial_t\rho'+(1/\rho_0 f_0)J(p',\rho')-(\rho_0 N^2/g)w=0$, i.e. (16.12).
7. The reduction requires the Boussinesq approximation with constant $\rho_0>0$, $|\rho'|\ll|\bar{\rho}|$, small Rossby number and long time scales, $f_0\ne0$, and neglect of $w\,\partial_z\rho'$ and vertical diffusion; the sign of the $w$-term follows from $N^2>0$ for stable stratification.

---

## 54. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb6::base1::trap`

**Question:** In the quasi-geostrophic density equation, the first-order ageostrophic corrections (16.10) must be retained in the horizontal advection terms because the vertical velocity $w$ is of the same order as the geostrophic horizontal velocity.

**Math audit (ch15-16-math-audit-v1):** Minor wording alignment only; item 54's premise does not involve dropping the time derivative.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb6::base1::mc`

**Answer:**

The claim is incorrect. The vertical velocity $w$ is not of the same order as the geostrophic horizontal velocity; it arises from the ageostrophic correction to an already weak horizontal velocity and is therefore much smaller. In the density equation the horizontal advection terms contain the small perturbation $\rho'$ multiplied by small horizontal velocities, so the geostrophic expressions (16.8) suffice and the first-order ageostrophic corrections (16.10) need not be retained there. With $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$, the density equation reduces to (16.12), $$\frac{\partial \rho'}{\partial t}+\frac{1}{\rho_0 f_0}J(p',\rho')-\frac{\rho_0 N^2}{g}w=0.$$

**Thinking:**

1. The density equation is ordered under the Boussinesq approximation with small $|\rho'|\ll|\bar{\rho}|$, small Rossby number, and long time scales; the question is which terms survive and whether the ageostrophic corrections (16.10) are needed.
2. The time-derivative term $\partial\rho'/\partial t$ is small because $\rho'$ is small and the time scale is long; it is retained at leading order in (16.12). The term involving $w$ is even smaller, since $w$ comes from the ageostrophic correction to an already weak horizontal velocity, so $w$ is much smaller than the geostrophic horizontal velocity, not of the same order.
3. The middle advective terms involve the small $\rho'$ multiplied by small horizontal velocities; retaining only the geostrophic expressions (16.8) is therefore sufficient, and the corrections (16.10) are unnecessary in this equation.
4. Writing the horizontal advection with geostrophic velocities gives the Jacobian form $\frac{1}{\rho_0 f_0}J(p',\rho')$, and introducing $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$ yields (16.12): $\partial_t\rho'+\frac{1}{\rho_0 f_0}J(p',\rho')-\frac{\rho_0 N^2}{g}w=0$.
5. Dividing (16.12) by $N^2/g$, differentiating with respect to $z$, and using hydrostatic balance (16.6c) to eliminate $\rho'$ produces (16.13), which together with (16.11) forms a two-by-two system for $p'$ and $\partial w/\partial z$; eliminating $\partial w/\partial z$ gives the single pressure equation (16.14).
6. Hence the stated premise fails at its first step: $w$ is not comparable to the geostrophic horizontal velocity, and the ageostrophic corrections (16.10) are not required in the density equation.

---

## 55. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb6::base2`

**Question:** Starting from the density equation (16.12), derive equation (16.13) by dividing by $N^2/g$, taking the $z$-derivative, and using the hydrostatic balance (16.6c) to eliminate $\rho'$. Then explain how (16.11) and (16.13) form a two-by-two system for $p'$ and $\partial w/\partial z$, and how eliminating $\partial w/\partial z$ yields the single pressure equation (16.14).

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb6::base2::mc`

**Answer:**

Start from the density equation $\partial_t\rho' + \frac{1}{\rho_0 f_0}J(p',\rho') - \frac{\rho_0 N^2}{g}w = 0$, where $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$. Dividing by $N^2/g$ gives $\frac{g}{N^2}\partial_t\rho' + \frac{g}{\rho_0 f_0 N^2}J(p',\rho') - \rho_0 w = 0$; taking $\partial/\partial z$ and using the hydrostatic balance (16.6c), which expresses $\rho'$ in terms of $\partial p'/\partial z$, replaces every $\rho'$ by $p'$ and yields (16.13): $\frac{\partial}{\partial t}\left[\frac{\partial}{\partial z}\left(\frac{1}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \frac{1}{\rho_0 f_0}J\left[p',\frac{\partial}{\partial z}\left(\frac{1}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \rho_0\frac{\partial w}{\partial z} = 0$. Equation (16.11) likewise relates $\partial w/\partial z$ to $p'$ (through the horizontal divergence of the geostrophic flow and the $\beta_0$ term), so (16.11) and (16.13) are two equations in the two unknowns $p'$ and $\partial w/\partial z$. Eliminating $\partial w/\partial z$ between them gives the single pressure equation (16.14), $\frac{\partial}{\partial t}\left[\nabla^2 p' + \frac{\partial}{\partial z}\left(\frac{f_0^2}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \frac{1}{\rho_0 f_0}J\left[p',\nabla^2 p' + \frac{\partial}{\partial z}\left(\frac{f_0^2}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \beta_0\frac{\partial p'}{\partial x} = 0$, which is the quasi-geostrophic potential-vorticity equation for the perturbation pressure.

**Thinking:**

1. The density equation in geostrophic form is $\partial_t\rho' + \frac{1}{\rho_0 f_0}J(p',\rho') - \frac{\rho_0 N^2}{g}w = 0$, with $N^2(z)=-(g/\rho_0)\,d\bar{\rho}/dz$; the geostrophic velocities suffice here because the neglected terms are smaller by the smallness of $\rho'$ and of the ageostrophic corrections.
2. Divide the whole equation by $N^2/g$ (nonzero where the derivation is applied): $\frac{g}{N^2}\partial_t\rho' + \frac{g}{\rho_0 f_0 N^2}J(p',\rho') - \rho_0 w = 0$. The last term becomes simply $-\rho_0 w$, which is the point of this normalization.
3. Apply $\partial/\partial z$. The time derivative and the Jacobian act on $\rho'$ and on the $z$-dependent factor $1/N^2$; the hydrostatic balance (16.6c) gives $\rho'$ in terms of $\partial p'/\partial z$, so $\rho'$ can be replaced everywhere by $p'$.
4. This produces $\frac{\partial}{\partial t}\left[\frac{\partial}{\partial z}\left(\frac{1}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \frac{1}{\rho_0 f_0}J\left[p',\frac{\partial}{\partial z}\left(\frac{1}{N^2}\frac{\partial p'}{\partial z}\right)\right] + \rho_0\frac{\partial w}{\partial z} = 0$, which is (16.13); the $\rho_0$ factor in the Jacobian term is unchanged because the $1/\rho_0$ from the geostrophic Jacobian and the $\rho_0$ from the hydrostatic substitution cancel.
5. Equation (16.11) is the horizontal divergence/vertical-stretching relation, expressing $\partial w/\partial z$ in terms of $p'$ (horizontal Laplacian of $p'$ plus the $\beta_0\,\partial p'/\partial x$ term). Hence (16.11) and (16.13) are two equations for the two unknowns $p'$ and $\partial w/\partial z$.
6. Substituting $\partial w/\partial z$ from (16.11) into (16.13) eliminates that unknown and combines the horizontal Laplacian with the vertical term $\partial_z[(f_0^2/N^2)\partial_z p']$, giving the single equation (16.14) for $p'$ alone, with the $\beta_0\,\partial p'/\partial x$ term arising from the planetary-vorticity part of (16.11).

---

## 56. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb6::base2::trap`

**Question:** To eliminate the density perturbation $\rho'$ from (16.12), one divides by $N^2/g$, takes the $z$-derivative, and then uses the continuity equation (16.11) to replace $\rho'$ by $p'$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb6::base2::mc`

**Answer:**

The claim is incorrect: the continuity equation (16.11) does not contain $\rho'$, so it cannot be used to replace $\rho'$ by $p'$. Starting from (16.12), dividing by $N^2/g$ and taking $\partial/\partial z$ gives an equation containing $\partial_z\rho'$; this is eliminated with the hydrostatic balance (16.6c), which relates $\rho'$ to $\partial p'/\partial z$, yielding (16.13). Equation (16.11) is then used only afterward, together with (16.13), to eliminate $\partial w/\partial z$ and obtain the single pressure equation (16.14).

**Thinking:**

1. The density equation in geostrophic form is (16.12): $\partial_t\rho' + \frac{1}{\rho_0 f_0}J(p',\rho') - \frac{\rho_0 N^2}{g}w = 0$, with $N^2(z)=-(g/\rho_0)d\bar{\rho}/dz$.
2. Dividing by $N^2/g$ and taking $\partial/\partial z$ produces terms involving $\partial_z\rho'$ (and $\partial_z w$), so $\rho'$ must be removed using a relation that actually contains $\rho'$.
3. The continuity equation (16.11) relates $\partial w/\partial z$ to $p'$ (through the horizontal divergence of the geostrophic velocity); it contains no $\rho'$. Hence it cannot eliminate $\rho'$ — this is where the stated procedure fails.
4. The hydrostatic balance (16.6c) does relate $\rho'$ to $\partial p'/\partial z$, so substituting it removes $\rho'$ and yields (16.13), which contains $p'$ and $\partial w/\partial z$.
5. Only after (16.13) is obtained is (16.11) used: the two equations form a two-by-two system in $p'$ and $\partial w/\partial z$, and eliminating $\partial w/\partial z$ between them gives the single equation (16.14) for $p'$.
6. Thus the corrected order is: divide by $N^2/g$, differentiate in $z$, eliminate $\rho'$ via hydrostatic balance (16.6c) to get (16.13), then use (16.11) to eliminate $\partial w/\partial z$ and obtain (16.14).

---

## 57. base_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb7::base2`

**Question:** When turbulent dissipation is retained in the quasi-geostrophic potential-vorticity formalism, what approximate evolution equation for $q$ is used for most numerical applications, and how is $q$ defined in that equation?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb7::base2::tf`

**Answer:**

When turbulent dissipation is retained, the approximate evolution equation used for most numerical applications is
$$\frac{\partial q}{\partial t}+J(\psi,q)=\frac{\partial}{\partial x}\left(\mathcal{A}\frac{\partial q}{\partial x}\right)+\frac{\partial}{\partial y}\left(\mathcal{A}\frac{\partial q}{\partial y}\right)+\frac{\partial}{\partial z}\left(\nu_E\frac{\partial q}{\partial z}\right),$$
where $\mathcal{A}$ is the horizontal eddy diffusivity and $\nu_E$ the vertical eddy diffusivity. The advective part is unchanged from the inviscid case, $\partial_t q+J(\psi,q)=0$, and the right-hand side simply adds divergence-form diffusion of $q$ in the horizontal and vertical directions. Crucially, $q$ keeps the same definition as in the inviscid equation,
$$q=\nabla^2\psi+\frac{\partial}{\partial z}\left(\frac{f_0^2}{N^2}\frac{\partial\psi}{\partial z}\right)+\beta_0 y,$$
with $\psi$ the streamfunction related to pressure by $p'=\rho_0 f_0\psi$. This dissipative form is an approximation suitable for most numerical applications rather than an exact consequence of the full turbulent equations.

**Thinking:**

1. Start from the inviscid quasi-geostrophic potential-vorticity equation for nonlinear motions in a continuously stratified fluid on a beta plane: $\partial q/\partial t+J(\psi,q)=0$, with $p'=\rho_0 f_0\psi$ and $q=\nabla^2\psi+\partial_z[(f_0^2/N^2)\partial_z\psi]+\beta_0 y$.
2. Retaining turbulent dissipation makes the exact evolution equation for $q$ complicated, so an approximation is adopted for numerical use: the advective operator $\partial_t q+J(\psi,q)$ is kept, and dissipation is represented by divergence-form eddy diffusion of $q$.
3. Horizontally this gives $\partial_x(\mathcal{A}\,\partial_x q)+\partial_y(\mathcal{A}\,\partial_y q)$ with horizontal eddy diffusivity $\mathcal{A}$; vertically it gives $\partial_z(\nu_E\,\partial_z q)$ with vertical eddy diffusivity $\nu_E$.
4. Combining these yields $\partial_t q+J(\psi,q)=\partial_x(\mathcal{A}\,\partial_x q)+\partial_y(\mathcal{A}\,\partial_y q)+\partial_z(\nu_E\,\partial_z q)$.
5. The definition of $q$ is not modified by the dissipation term: it remains $q=\nabla^2\psi+\partial_z[(f_0^2/N^2)\partial_z\psi]+\beta_0 y$, the same as in the inviscid case.
6. Hence the answer: the approximate dissipative equation is the advective equation plus horizontal and vertical divergence-form diffusion of $q$, with $q$ still defined by the inviscid expression.

---

## 58. trap_qa — `Introduction to Geophysical Fluid Dynamics::c110::qb7::base2::trap`

**Question:** In the approximate dissipative quasi-geostrophic equation $\partial q/\partial t+J(\psi,q)=\partial_x(\mathcal{A}\,\partial_x q)+\partial_y(\mathcal{A}\,\partial_y q)+\partial_z(\nu_E\,\partial_z q)$, the potential vorticity must be redefined as $q=\nabla^2\psi+\partial_z[(f_0^2/N^2)\,\partial_z\psi]+\beta_0 y+\mathcal{A}\,\partial_x\psi$ to account for the horizontal eddy diffusivity.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c110::qb7::base2::tf`

**Answer:**

The claim is incorrect: retaining horizontal eddy diffusivity does not require redefining the potential vorticity. In the approximate dissipative quasi-geostrophic equation, $q$ keeps exactly the same definition as in the inviscid case, namely $q=\nabla^2\psi+\partial_z\big[(f_0^2/N^2)\,\partial_z\psi\big]+\beta_0 y$. The diffusivities $\mathcal{A}$ and $\nu_E$ enter only through the flux-divergence terms on the right-hand side, $\partial_x(\mathcal{A}\,\partial_x q)+\partial_y(\mathcal{A}\,\partial_y q)+\partial_z(\nu_E\,\partial_z q)$, which represent turbulent dissipation of the same $q$; adding a term such as $\mathcal{A}\,\partial_x\psi$ to $q$ would be dimensionally and physically unjustified, since $\mathcal{A}$ is a diffusivity multiplying gradients of $q$, not a contribution to the vorticity itself.

**Thinking:**

1. Start from the inviscid quasi-geostrophic potential vorticity equation $\partial_t q+J(\psi,q)=0$, with $q$ defined by (16.16): $q=\nabla^2\psi+\partial_z[(f_0^2/N^2)\,\partial_z\psi]+\beta_0 y$. This $q$ combines relative vorticity, a stretched vertical term weighted by stratification, and the planetary vorticity gradient term $\beta_0 y$.
2. When turbulent dissipation is retained, the governing equation is approximated by (16.18): $\partial_t q+J(\psi,q)=\partial_x(\mathcal{A}\,\partial_x q)+\partial_y(\mathcal{A}\,\partial_y q)+\partial_z(\nu_E\,\partial_z q)$.
3. The right-hand side is a divergence of diffusive fluxes proportional to gradients of $q$; the diffusivities $\mathcal{A}$ (horizontal) and $\nu_E$ (vertical) act on $q$, they do not modify what $q$ is. The statement that $q$ remains defined by (16.16) in the dissipative case confirms this.
4. Check the proposed extra term $\mathcal{A}\,\partial_x\psi$: $\mathcal{A}$ has dimensions of a diffusivity (length$^2$/time), while $\partial_x\psi$ has dimensions of velocity, so the product is not a vorticity-like quantity and cannot be added to $\nabla^2\psi$; moreover, it would break the rotational invariance of the horizontal Laplacian and the $x$-$y$ symmetry of the definition.
5. Therefore the false premise is the assertion that the dissipative equation requires redefining $q$; the correct result is that $q$ is unchanged, $q=\nabla^2\psi+\partial_z[(f_0^2/N^2)\,\partial_z\psi]+\beta_0 y$, and dissipation appears only as the flux-divergence terms on the right-hand side of (16.18).

---

## 59. base_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb1::base2`

**Question:** Using horizontal length scale $L$, horizontal velocity scale $U$, vertical length scale $H$, Coriolis parameter $f_0$, and buoyancy frequency $N$, derive the scaling estimates for the relative-vorticity and vertical-stretching contributions to the linearized quasi-geostrophic potential vorticity, and show that their ratio is the Burger number $Bu = N^2 H^2/(f_0^2 L^2)$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb1::base2::mc`

**Answer:**

In the linearized quasi-geostrophic potential vorticity, the relative-vorticity term is $\nabla^2\psi$. Since the geostrophic relations give $\psi \sim LU$, its magnitude is $\nabla^2\psi \sim U/L$. The vertical-stretching term, arising from layer-thickness variations, scales as $f_0^2 U L/(N^2 H^2)$. Their ratio is therefore $(U/L)/(f_0^2 U L/(N^2 H^2)) = N^2 H^2/(f_0^2 L^2) = Bu$, the Burger number. Thus small $Bu$ ($NH \ll f_0 L$) means vertical stretching dominates, while large $Bu$ ($NH \gg f_0 L$) means relative vorticity dominates.

**Thinking:**

1. The potential-vorticity expression has three contributions: planetary vorticity, relative vorticity $\nabla^2\psi$, and a linearized vertical-stretching term from layer-thickness variations.
2. From the geostrophic relations, the streamfunction scales as $\psi \sim LU$, so the relative vorticity scales as $\nabla^2\psi \sim \psi/L^2 \sim LU/L^2 = U/L$.
3. The vertical-stretching contribution scales as $f_0^2 U L/(N^2 H^2)$, using the vertical scale $H$ and buoyancy frequency $N$.
4. Taking the ratio of relative vorticity to vertical stretching gives $(U/L)/(f_0^2 U L/(N^2 H^2)) = N^2 H^2/(f_0^2 L^2)$.
5. This ratio is the Burger number $Bu = N^2 H^2/(f_0^2 L^2)$.
6. For small $Bu$ ($NH \ll f_0 L$), vertical stretching dominates; for large $Bu$ ($NH \gg f_0 L$), relative vorticity dominates and vertical coupling is reduced.

---

## 60. trap_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb1::base2::trap`

**Question:** With $\psi \sim LU$, the ratio of the relative-vorticity contribution to the vertical-stretching contribution in the linearized quasi-geostrophic potential vorticity scales as $Bu = f_0^2 L^2/(N^2 H^2)$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb1::base2::mc`

**Answer:**

The claim is incorrect: the stated ratio is the reciprocal of the Burger number. With $\psi \sim LU$, the relative-vorticity term $\nabla^2\psi$ scales as $U/L$, while the linearized vertical-stretching term scales as $f_0^2 U L/(N^2 H^2)$. Their ratio is therefore $(U/L)\big/(f_0^2 U L/(N^2 H^2)) = N^2 H^2/(f_0^2 L^2) = Bu$, not $f_0^2 L^2/(N^2 H^2)$. Thus small $Bu$ ($NH \ll f_0 L$) means vertical stretching dominates, whereas large $Bu$ ($NH \gg f_0 L$) means relative vorticity dominates.

**Thinking:**

1. The potential-vorticity expression has three contributions: planetary vorticity, relative vorticity $\nabla^2\psi = \partial v/\partial x - \partial u/\partial y$, and a linearized vertical-stretching term arising from layer-thickness variations.
2. Given $\psi \sim LU$, the relative vorticity scales as $\nabla^2\psi \sim LU/L^2 = U/L$.
3. The vertical-stretching term scales as $f_0^2 U L/(N^2 H^2)$, using the vertical scale $H$ and stratification $N$.
4. Dividing the two magnitudes gives $(U/L)/(f_0^2 U L/(N^2 H^2)) = N^2 H^2/(f_0^2 L^2)$.
5. This ratio is the Burger number $Bu = N^2 H^2/(f_0^2 L^2)$, so the proposed expression $f_0^2 L^2/(N^2 H^2)$ is its inverse and the claim fails at the inversion step.
6. Consequently, $NH \ll f_0 L$ (small $Bu$) makes vertical stretching dominant, while $NH \gg f_0 L$ (large $Bu$) makes relative vorticity dominant, with reduced vertical coupling and quasi-two-dimensional behavior at each level.

---

## 61. base_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb1::base3`

**Question:** Explain how the Burger number $Bu = N^2 H^2/(f_0^2 L^2)$ governs the behavior of quasi-geostrophic motion in the limits $Bu \ll 1$ and $Bu \gg 1$, including which contribution to potential vorticity dominates and what happens to vertical coupling.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb1::base3::mc`

**Answer:**

In the linearized quasi-geostrophic potential-vorticity expression, the relative-vorticity term scales as $U/L$ while the vertical-stretching term scales as $f_0^2 U L/(N^2 H^2)$, so their ratio is the Burger number $Bu = N^2 H^2/(f_0^2 L^2)$. When $Bu \ll 1$ (equivalently $NH \ll f_0 L$, weak stratification or long horizontal scales), vertical stretching dominates the potential vorticity; the motion then resembles homogeneous rotating flow in near-geostrophic balance, and topographic variations can exert strong influence. When $Bu \gg 1$ ($NH \gg f_0 L$, strong stratification or short scales), relative vorticity dominates, stratification suppresses vertical coupling, and each level behaves quasi-two-dimensionally, stirred by its own vorticity pattern largely independently of the levels above and below.

**Thinking:**

1. The potential-vorticity expression contains three contributions: planetary vorticity, relative vorticity $\nabla^2\psi = \partial v/\partial x - \partial u/\partial y$, and a middle term arising from layer-thickness variations in the denominator of the classical definition, i.e. a linearized vertical-stretching term.
2. With horizontal scales $L$ and $U$ and streamfunction scaling $\psi \sim LU$, the relative vorticity scales as $\nabla^2\psi \sim LU/L^2 = U/L$.
3. The vertical-stretching term scales as $f_0^2 U L/(N^2 H^2)$, where $H$ is the vertical scale and $N$ the buoyancy frequency.
4. Taking the ratio of relative vorticity to vertical stretching gives $(U/L) / (f_0^2 U L/(N^2 H^2)) = N^2 H^2/(f_0^2 L^2) = Bu$, the Burger number.
5. For $Bu \ll 1$, i.e. $NH \ll f_0 L$ (weak stratification or long length scales), the ratio is small, so vertical stretching dominates; the flow is akin to homogeneous rotating flow in near-geostrophic balance, where topographic variations can strongly influence the motion.
6. For $Bu \gg 1$, i.e. $NH \gg f_0 L$ (strong stratification or short length scales), the ratio is large, so relative vorticity dominates; stratification reduces vertical coupling and each level behaves two-dimensionally, stirred by its own vorticity pattern independently of what occurs above and below.

---

## 62. trap_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb1::base3::trap`

**Question:** For large Burger numbers ($NH \gg f_0 L$), vertical stretching dominates the potential vorticity and stratification enhances vertical coupling between levels.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb1::base3::mc`

**Answer:**

The claim is incorrect. In the linearized potential-vorticity expression, the relative-vorticity term scales as $U/L$ while the vertical-stretching term scales as $f_0^2 U L/(N^2 H^2)$, so their ratio is $Bu = N^2 H^2/(f_0^2 L^2)$. For large Burger numbers, $NH \gg f_0 L$, this ratio is large, meaning relative vorticity dominates rather than vertical stretching. In that regime strong stratification reduces vertical coupling, so each level tends to behave two-dimensionally, stirred by its own vorticity pattern independently of the levels above and below.

**Thinking:**

1. Identify the two competing contributions to the linearized potential vorticity: relative vorticity $\nabla^2\psi$ and the vertical-stretching term arising from layer-thickness variations in the denominator of the classical potential-vorticity definition.
2. With horizontal scales $L$ and $U$ and streamfunction scaling $\psi \sim LU$, the relative vorticity scales as $\nabla^2\psi \sim LU/L^2 = U/L$.
3. The vertical-stretching contribution scales as $f_0^2 U L/(N^2 H^2)$, using the vertical scale $H$ and stratification $N$.
4. Forming the ratio gives $(U/L) / [f_0^2 U L/(N^2 H^2)] = N^2 H^2/(f_0^2 L^2) = Bu$, the Burger number.
5. For large Burger numbers, $NH \gg f_0 L$, so $Bu \gg 1$: the ratio of relative vorticity to vertical stretching is large, hence relative vorticity dominates. This directly contradicts the claim that vertical stretching dominates.
6. Physically, strong stratification suppresses vertical coupling, so each horizontal level behaves in a two-dimensional fashion driven by its own vorticity pattern, again contradicting the claim that stratification enhances vertical coupling.
7. Therefore the statement is false; the corrected result is that large $Bu$ means relative-vorticity dominance and reduced vertical coupling, while small $Bu$ ($NH \ll f_0 L$) is the regime where vertical stretching dominates and motion resembles homogeneous rotating flow in near-geostrophic balance.

---

## 63. base_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb3::base1`

**Question:** In the potential-vorticity form of the quasi-geostrophic governing equation, the two terms on the left-hand side are assumed to be of the same order. Taking $Q$ as the scale of potential vorticity, $L$ as the horizontal length scale, $U$ as the nominal speed, and $T$ as the time scale, derive the resulting time scale $T$ and explain why it is independent of whether $Q$ is dominated by relative vorticity or by vertical stretching.

**Math audit (ch15-16-math-audit-v1):** Corrected balance to (UL/L)(Q/L)=UQ/L (dimensions T^-2), so cancelling Q gives T~L/U. Final T is unchanged. Upstream reference also used (U/L)(Q/L).

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb3::base1::tf`

**Answer:**

Balancing the two left-hand-side terms of the potential-vorticity equation gives $Q/T \sim (UL/L)(Q/L)=UQ/L$, where $Q$ is the potential-vorticity scale and $UL$ is the streamfunction scale. The same factor $Q$ appears on both sides, so it cancels before any assumption is made about what dominates $Q$: $1/T\sim U/L$, hence $T \sim L/U$. This result holds equally whether $Q \sim U/L$ (relative-vorticity dominated) or $Q \sim f_0^2 U L/(N^2 H^2)$ (vertical-stretching dominated), because in either case the identical $Q$ multiplies both terms. The time scale is therefore advective: the quasi-geostrophic structure evolves significantly on the time a particle takes to traverse the length $L$ at the nominal speed $U$.

**Thinking:**

1. Start from the potential-vorticity form of the quasi-geostrophic equation and assume its two left-hand-side terms are of the same order, as the balance requires.
2. Estimate the first term as $Q/T$, with $Q$ the scale of potential vorticity and $T$ the time scale.
3. Estimate the advective term as $(UL/L)(Q/L)=UQ/L$: the streamfunction scale $UL$ divided by $L$ gives the velocity scale $U$, and the potential-vorticity gradient over the length scale $L$ gives $Q/L$.
4. Equating the two orders gives $Q/T \sim UQ/L$ (both sides have dimensions $T^{-2}$).
5. Cancel the common factor $Q$ from both sides, which is legitimate because the same scale $Q$ appears in both terms; this yields $1/T \sim U/L$, i.e. $T \sim L/U$.
6. Note that the cancellation occurs before specifying the composition of $Q$, so the result is unchanged whether $Q \sim U/L$ (relative vorticity) or $Q \sim f_0^2 U L/(N^2 H^2)$ (vertical stretching); in both cases the identical $Q$ multiplies both terms.
7. Interpret $T \sim L/U$ as the advective time: the flow pattern evolves appreciably over the time a particle needs to travel the distance $L$ at speed $U$, consistent with the small-Rossby-number premise $Ro = U/(\Omega L) \ll 1$, which implies $T \gg 1/\Omega$.

---

## 64. trap_qa — `Introduction to Geophysical Fluid Dynamics::c111::qb3::base1::trap`

**Question:** In the potential-vorticity form of the quasi-geostrophic equation, the balance $Q/T \sim (UL/L)(Q/L)=UQ/L$ implies that the time scale depends on which contribution dominates $Q$: if vertical stretching dominates, the time scale is longer than $L/U$, whereas if relative vorticity dominates, it is shorter than $L/U$.

**Math audit (ch15-16-math-audit-v1):** Trap stem, Answer, Thinking all used the dimensionally wrong (U/L)(Q/L); corrected to (UL/L)(Q/L)=UQ/L and cleaned the self-correction in Thinking. Final T~L/U unchanged; upstream reference also wrong.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c111::qb3::base1::tf`

**Answer:**

The claim is incorrect. In the balance $Q/T \sim (UL/L)(Q/L)=UQ/L$, the same potential-vorticity scale $Q$ appears on both sides and cancels: $1/T\sim U/L$, hence $T\sim L/U$. This result holds whether $Q$ is dominated by relative vorticity, $Q \sim U/L$, or by vertical stretching, $Q \sim f_0^2 U L/(N^2 H^2)$; the dominant contribution changes the magnitude of $Q$ but not the time scale. Thus the quasi-geostrophic time scale is the advective time $L/U$, not a regime-dependent multiple of it, and it is consistent with the small-Rossby-number premise because $Ro = U/(\Omega L) \ll 1$ implies $T \sim L/U \gg 1/\Omega$.

**Thinking:**

1. Start from the two-term balance in the potential-vorticity equation: $Q/T \sim (UL/L)(Q/L)=UQ/L$, where $Q$ is the scale of potential vorticity, $L$ the horizontal length scale, and $U$ the nominal speed.
2. The streamfunction scale $UL$ divided by $L$ gives $U$; multiplying by the potential-vorticity gradient $Q/L$ gives $UQ/L$. Both $Q/T$ and $UQ/L$ have dimensions $T^{-2}$.
3. Divide both sides by $Q$: $1/T \sim U/L$, hence $T \sim L/U$.
4. The decisive point is that $Q$ appears as a common factor on both sides and cancels before its composition is specified; the result $T \sim L/U$ contains no reference to how $Q$ is made.
5. Whether $Q \sim U/L$ (relative vorticity dominated) or $Q \sim f_0^2 U L/(N^2 H^2)$ (vertical stretching dominated), substituting either expression for the same $Q$ changes only its magnitude, not the cancellation or the time scale.
6. Hence the claim that the time scale is longer than $L/U$ in the stretching-dominated case and shorter in the vorticity-dominated case is false: both regimes give the same advective time $T \sim L/U$.
7. Consistency check: the quasi-geostrophic formalism assumes $Ro = U/(\Omega L) \ll 1$, which rearranges to $L/U \gg 1/\Omega$, so $T \sim L/U \gg 1/\Omega$; the advective time is indeed long compared with the rotation period.

---

## 65. base_qa — `Introduction to Geophysical Fluid Dynamics::c112::qb3::base2`

**Question:** For a continuously stratified Boussinesq fluid with constant reference density $\rho_0>0$, stable stratification $N^2>0$, and weak vertical displacements, state the time rate of change of the available potential energy $d(APE)/dt$ in terms of the density perturbation $\rho'$ and the vertical velocity $w$, and explain which sign combinations of $\rho'$ and $w$ increase $APE$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c112::qb3::base2::mc`

**Answer:**

For a continuously stratified Boussinesq fluid, the available potential energy is $APE=\iiint \tfrac{1}{2}\rho_0 N^2 a^2\,dxdydz$, where the vertical displacement $a$ is related to the density perturbation by $\rho'\simeq -a\,d\bar{\rho}/dz=(\rho_0 N^2/g)a$ under the weak-displacement assumption. Its time rate of change is
$$\frac{d(APE)}{dt}=g\iiint \rho' w\,dxdydz.$$
Thus $APE$ increases whenever the integrand $\rho' w$ is positive: heavy fluid rises ($\rho'>0$, $w>0$) or light fluid sinks ($\rho'<0$, $w<0$). It decreases when $\rho'$ and $w$ have opposite signs, i.e. when heavy fluid sinks or light fluid rises.

**Thinking:**

1. Start from the continuous-stratification expression for available potential energy, $APE=\iiint \tfrac{1}{2}\rho_0 N^2 a^2\,dxdydz$, with $N^2=-(g/\rho_0)d\bar{\rho}/dz>0$.
2. Under weak vertical displacements, expand the background density about the parcel's original level: $\rho'=\bar{\rho}(z-a)-\bar{\rho}(z)\simeq -a\,d\bar{\rho}/dz$.
3. Substitute $d\bar{\rho}/dz=-(\rho_0 N^2/g)$ to obtain $\rho'=(\rho_0 N^2/g)a$, so $a=g\rho'/(\rho_0 N^2)$.
4. Differentiate $APE$ with respect to time: $d(APE)/dt=\iiint \rho_0 N^2 a\,\partial a/\partial t\,dxdydz$.
5. Since $w=\partial a/\partial t$ for a parcel displacement, and $\rho_0 N^2 a=g\rho'$, this becomes $d(APE)/dt=g\iiint \rho' w\,dxdydz$.
6. The sign of the integrand determines growth: $\rho'w>0$ when $\rho'>0,w>0$ (heavy fluid rising) or $\rho'<0,w<0$ (light fluid sinking), so $APE$ increases in those cases and decreases when the signs are opposite.

---

## 66. trap_qa — `Introduction to Geophysical Fluid Dynamics::c112::qb3::base2::trap`

**Question:** In a continuously stratified Boussinesq fluid with stable stratification and weak vertical displacements, the time rate of change of available potential energy is $d(APE)/dt=g\iiint \rho' w\,dxdydz$, so $APE$ increases when heavy fluid parcels rise ($\rho'>0$, $w>0$) and when light fluid parcels sink ($\rho'<0$, $w<0$), whereas $APE$ decreases when $\rho'$ and $w$ have opposite signs.

**Trap metadata defect:** `statement_is_correct` — upstream trap says there is no false premise; the answer legitimately affirms the statement as correct.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c112::qb3::base2::mc`

**Answer:**

The statement is correct. In a continuously stratified Boussinesq fluid, the available potential energy is $APE=\iiint \tfrac{1}{2}\rho_0 N^2 a^2\,dxdydz$ with $N^2=-(g/\rho_0)d\bar{\rho}/dz>0$, and under weak vertical displacements the density perturbation satisfies $\rho'\simeq -a\,d\bar{\rho}/dz=(\rho_0 N^2/g)a$. Substituting the streamfunction relation for $\rho'$ and integrating by parts on the Jacobian term gives $d(APE)/dt=g\iiint \rho' w\,dxdydz$. Since $g>0$, the integrand $g\rho' w$ is positive when $\rho'$ and $w$ share a sign—heavy fluid rising ($\rho'>0$, $w>0$) or light fluid sinking ($\rho'<0$, $w<0$)—so $APE$ grows in those cases, and it decreases when $\rho'$ and $w$ have opposite signs.

**Thinking:**

1. Start from the continuous-stratification expression for available potential energy, $APE=\iiint \tfrac{1}{2}\rho_0 N^2 a^2\,dxdydz$, with $N^2=-(g/\rho_0)d\bar{\rho}/dz>0$ for stable stratification and $a$ the vertical parcel displacement.
2. Under the weak-displacement assumption, Taylor-expand the background density: $\rho'(x,y,z,t)=\bar{\rho}[z-a]-\bar{\rho}(z)\simeq -a\,d\bar{\rho}/dz=(\rho_0 N^2/g)a$. This ties the density anomaly directly to the displacement.
3. Express $\rho'$ in terms of the streamfunction via the geostrophic relation $\rho'=(\rho_0 f_0/g)\,\partial\psi/\partial z$; combining with step 2 gives $APE=\iiint \tfrac{1}{2}\rho_0 (f_0^2/N^2)(\partial\psi/\partial z)^2\,dxdydz$, the integral appearing in the energy budget.
4. Differentiate $APE$ in time and substitute the streamfunction forms of $\rho'$ and $w$; the Jacobian contribution integrates by parts to a vanishing boundary term, leaving $d(APE)/dt=g\iiint \rho' w\,dxdydz$.
5. Read off the sign: $g>0$, so the integrand is positive precisely when $\rho'$ and $w$ have the same sign. Heavy fluid rising ($\rho'>0$, $w>0$) and light fluid sinking ($\rho'<0$, $w<0$) both give $\rho' w>0$, hence $d(APE)/dt>0$; opposite signs give $\rho' w<0$ and $d(APE)/dt<0$.
6. This matches the stated sign conditions exactly, so the claim contains no false premise and requires no correction; the answer should affirm it and show the derivation.

---

## 67. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb1::base`

**Question:** In the quasi-geostrophic framework on a beta plane with constant $f_0$ and $\beta_0$, constant stratification frequency $N$, and no dissipation, which wave types are excluded from the quasi-geostrophic description, and what governing equation and vertical-structure equation follow for planetary waves in a continuously stratified fluid when the streamfunction is written as $\psi(x,y,z,t)=\phi(z)\cos(k_x x+k_y y-\omega t)$?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb1::tf`

**Answer:**

The quasi-geostrophic formalism excludes inertia-gravity waves, which are superinertial ($\omega\geq f$), and Kelvin waves, which require a fundamentally ageostrophic balance in one horizontal direction; it can instead describe slow waves, notably planetary (Rossby) waves on the beta plane. Linearizing the quasi-geostrophic equation with constant $N$, constant $f_0$ and $\beta_0$, and no dissipation gives $$\frac{\partial}{\partial t}\left(\nabla^2\psi+\frac{f_0^2}{N^2}\frac{\partial^2\psi}{\partial z^2}\right)+\beta_0\frac{\partial\psi}{\partial x}=0.$$ Substituting $\psi=\phi(z)\cos(k_x x+k_y y-\omega t)$ yields the vertical-structure equation $$\frac{d^2\phi}{dz^2}-\frac{N^2}{f_0^2}\left(k_x^2+k_y^2+\frac{\beta_0 k_x}{\omega}\right)\phi=0.$$ This equation determines the vertical amplitude only after vertical boundary conditions are imposed, so the three-dimensional planetary-wave structure is not fixed by the wave ansatz alone.

**Thinking:**

1. The quasi-geostrophic approximation retains slow, nearly geostrophic motion, so waves whose dynamics are superinertial ($\omega\geq f$) or that rely on an ageostrophic balance in one horizontal direction fall outside it; these are inertia-gravity waves and Kelvin waves, respectively.
2. What remains within the formalism are slow waves, in particular planetary (Rossby) waves on the beta plane, where the restoring mechanism is the variation of the Coriolis parameter with latitude.
3. With constant stratification frequency $N$, constant $f_0$ and $\beta_0$, and no dissipation, the linearized quasi-geostrophic potential-vorticity equation is $\partial_t(\nabla^2\psi+(f_0^2/N^2)\partial_{zz}\psi)+\beta_0\partial_x\psi=0$, where the first term is the time rate of change of the quasi-geostrophic potential vorticity anomaly.
4. Insert the wave ansatz $\psi=\phi(z)\cos(k_x x+k_y y-\omega t)$: the horizontal Laplacian contributes $-(k_x^2+k_y^2)\phi$, the time derivative contributes $\omega\sin(\cdot)$ times the bracket, and $\beta_0\partial_x\psi$ contributes $-\beta_0 k_x\phi\sin(\cdot)$.
5. Collecting the $\sin$ terms gives $\omega\left[-(k_x^2+k_y^2)\phi+(f_0^2/N^2)\phi''\right]-\beta_0 k_x\phi=0$, i.e. $(f_0^2/N^2)\phi''-(k_x^2+k_y^2+\beta_0 k_x/\omega)\phi=0$.
6. Multiplying by $N^2/f_0^2$ produces the vertical-structure equation $\phi''-(N^2/f_0^2)(k_x^2+k_y^2+\beta_0 k_x/\omega)\phi=0$, whose coefficient depends on the frequency through the planetary-wave term $\beta_0 k_x/\omega$.
7. Because this is a second-order ODE in $z$, its solution requires two vertical boundary conditions (for example, vanishing vertical velocity at a flat bottom and a free-surface condition at the top); only then is the vertical structure, and hence the dispersion relation, determined.

---

## 68. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb1::trap`

**Question:** In the quasi-geostrophic framework on a beta plane with constant $f_0$ and $\beta_0$, constant stratification frequency $N$, and no dissipation, the linearized planetary-wave equation is $\partial_t(\nabla^2\psi + (f_0^2/N^2)\partial_{zz}\psi) + \beta_0\partial_x\psi = 0$, and substituting $\psi=\phi(z)\cos(k_x x+k_y y-\omega t)$ yields the vertical-structure equation $d^2\phi/dz^2 - (N^2/f_0^2)(k_x^2+k_y^2+\beta_0 k_x/\omega)\phi = 0$; this vertical-structure equation already determines the vertical structure completely, so no vertical boundary conditions are needed.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb1::tf`

**Answer:**

The claim is incorrect: the vertical-structure equation does not by itself determine the vertical structure. Because $d^2\phi/dz^2 - (N^2/f_0^2)(k_x^2+k_y^2+\beta_0 k_x/\omega)\phi = 0$ is a second-order ordinary differential equation in $z$, its general solution contains two arbitrary constants (equivalently, a superposition of two independent vertical modes), so it cannot fix $\phi(z)$ uniquely. Vertical boundary conditions are therefore required—here, vanishing vertical velocity at the bottom, which gives $\partial^2\psi/\partial z\partial t = 0$ at $z=0$, together with the free-surface condition at the top—to select the admissible vertical modes and determine the corresponding dispersion relation. Only after these conditions are imposed is the vertical structure of the planetary wave fully determined.

**Thinking:**

1. The quasi-geostrophic formalism applies to slow motions, so it captures planetary (Rossby) waves on the beta plane but not superinertial inertia-gravity waves ($\omega \geq f$) or Kelvin waves, which require an ageostrophic balance in one horizontal direction.
2. Linearizing the quasi-geostrophic equation with constant $N$, constant $f_0$ and $\beta_0$, and no dissipation gives $\partial_t(\nabla^2\psi + (f_0^2/N^2)\partial_{zz}\psi) + \beta_0\partial_x\psi = 0$.
3. Substituting $\psi = \phi(z)\cos(k_x x + k_y y - \omega t)$ produces the vertical-structure equation $d^2\phi/dz^2 - (N^2/f_0^2)(k_x^2+k_y^2+\beta_0 k_x/\omega)\phi = 0$.
4. This is a second-order linear ODE in $z$ with constant coefficients, so its general solution is a combination of two independent exponentials (or oscillatory modes) carrying two arbitrary constants; the equation alone therefore leaves the vertical structure undetermined.
5. The false premise is the assertion that this equation already determines the vertical structure completely and that no vertical boundary conditions are needed; in fact, boundary conditions are necessary in the vertical.
6. The relevant conditions are the bottom condition of vanishing vertical velocity, which from the linearized thermodynamic relation implies $\partial^2\psi/\partial z\partial t = 0$ at $z = 0$, and the free-surface condition at the top.
7. Imposing these conditions quantizes the vertical modes and yields the dispersion relation linking $\omega$ to $k_x$, $k_y$ and the vertical mode number; hence the corrected statement is that the vertical-structure equation requires vertical boundary conditions to determine the admissible modes and eigenvalues.

---

## 69. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb3::base`

**Question:** In a continuously stratified quasi-geostrophic fluid with constant stratification frequency $N$, constant $f_0$ and $\beta_0$, a rigid bottom at $z=0$ and a free surface at $z=H$, how is the free-surface condition at $z=H$ expressed in terms of the wave amplitude $\phi(z)$ of the streamfunction $\psi=\phi(z)\cos(k_xx+k_yy-\omega t)$, and what eigenvalue condition on the vertical wavenumber $k_z$ follows when the bottom condition is also imposed?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb3::sc`

**Answer:**

Eliminating the free-surface displacement $\eta$ from the linearized surface pressure condition $\partial p'/\partial t=\rho_0 g w$ and expressing $p'$ and $w$ through the streamfunction gives $\partial_t(\partial_z\psi+(N^2/g)\psi)=0$ at $z=H$. For a wave of the form $\psi=\phi(z)\cos(k_xx+k_yy-\omega t)$, this becomes the amplitude condition $d\phi/dz+(N^2/g)\phi=0$ at $z=H$. The rigid bottom requires $d\phi/dz=0$ at $z=0$, so the vertical structure equation admits $\phi(z)=A\cos k_zz$; imposing the free-surface condition then yields the eigenvalue equation $\tan k_zH=(N^2H/g)/(k_zH)$. Since $N^2H/g=\Delta\rho/\rho_0$ is small, the roots form an infinite discrete set with the first root near the origin, where $\tan k_zH\approx k_zH$ gives $k_zH=NH/\sqrt{gH}$; only $k_z>0$ need be retained because negative $k_z$ produces the same $\phi$ and frequency $\omega=-\beta_0k_x/(k_x^2+k_y^2+k_z^2f_0^2/N^2)$.

**Thinking:**

1. Start from the linearized free-surface condition obtained after eliminating $\eta$: $\partial p'/\partial t=\rho_0 g w$ at $z=H$, with $p'$ and $w$ expressed in terms of the streamfunction $\psi$.
2. Writing this in streamfunction form gives $\partial_t(\partial_z\psi+(N^2/g)\psi)=0$ at $z=H$; for a harmonic wave $\psi=\phi(z)\cos(k_xx+k_yy-\omega t)$ the time derivative removes the oscillation and leaves $d\phi/dz+(N^2/g)\phi=0$ at $z=H$.
3. The rigid bottom at $z=0$ imposes $w=0$, hence $d\phi/dz=0$ at $z=0$; together with the vertical structure equation this is an eigenvalue problem for $k_z$.
4. The bottom condition is satisfied by $\phi(z)=A\cos k_zz$, since its derivative vanishes at $z=0$.
5. Substituting $\phi=A\cos k_zz$ into the surface condition gives $-Ak_z\sin k_zH+(N^2/g)A\cos k_zH=0$, i.e. $\tan k_zH=(N^2H/g)/(k_zH)$.
6. Because $N^2H/g=\Delta\rho/\rho_0$ is small, the roots are an infinite discrete set with the first near the origin; there $\tan k_zH\approx k_zH$, so $(k_zH)^2\approx N^2H/g$ and $k_zH=NH/\sqrt{gH}$.
7. Negative $k_z$ gives the same $\cos k_zz$ and the same frequency $\omega=-\beta_0k_x/(k_x^2+k_y^2+k_z^2f_0^2/N^2)$, so only $k_z>0$ need be kept.

---

## 70. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb3::trap`

**Question:** At the free surface $z=H$ of a continuously stratified quasi-geostrophic fluid with constant $N$, the wave amplitude $\phi(z)$ of the streamfunction satisfies the condition $d\phi/dz-(N^2/g)\phi=0$ at $z=H$, obtained by eliminating the free-surface displacement $\eta$ from $\partial p'/\partial t=\rho_0 g w$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb3::sc`

**Answer:**

The claim is incorrect: the free-surface condition carries a plus sign, not a minus sign. Eliminating $\eta$ from $\partial p'/\partial t=\rho_0 g w$ and expressing the perturbation pressure through the streamfunction gives $\partial_t(\partial_z\psi+(N^2/g)\psi)=0$ at $z=H$, so for a wave of the form $\psi=\phi(z)\cos(k_xx+k_yy-\omega t)$ the amplitude obeys $d\phi/dz+(N^2/g)\phi=0$ at $z=H$. With the bottom condition $d\phi/dz=0$ at $z=0$, the vertical structure is $\phi=A\cos k_zz$, and the corrected surface condition yields $\tan k_zH=(N^2H/g)/(k_zH)$, whose smallest root is approximately $k_zH=NH/\sqrt{gH}$ when $N^2H/g=\Delta\rho/\rho_0\ll1$. The minus-sign version would instead produce a different eigenvalue condition and is not the condition obtained from the stated elimination.

**Thinking:**

1. Start from the linearized free-surface relation $\partial p'/\partial t=\rho_0 g w$ at $z=H$, which follows from eliminating the small free-surface displacement $\eta$.
2. Express the perturbation pressure and vertical velocity in terms of the streamfunction: $p'=\rho_0 f_0\psi$ and $w=\partial\psi/\partial z$ (with the sign convention used in the quasi-geostrophic formulation), so the relation becomes $\partial_t(f_0\psi)=\rho_0 g\,\partial_z\psi$; after using the stratification definition $N^2=-(g/\rho_0)d\bar\rho/dz$, the combined condition is $\partial_t(\partial_z\psi+(N^2/g)\psi)=0$ at $z=H$.
3. For a wave $\psi=\phi(z)\cos(k_xx+k_yy-\omega t)$, the time derivative contributes a factor $-\omega$, which is nonzero for a propagating wave, so the bracket itself must vanish: $d\phi/dz+(N^2/g)\phi=0$ at $z=H$. This is the plus-sign condition; the claimed minus sign is the faulty step.
4. Imposing the rigid-bottom condition $d\phi/dz=0$ at $z=0$ selects $\phi=A\cos k_zz$.
5. Substituting this into the surface condition gives $-Ak_z\sin k_zH+(N^2/g)A\cos k_zH=0$, i.e. $\tan k_zH=(N^2/g)/k_z=(N^2H/g)/(k_zH)$.
6. Since $N^2H/g=\Delta\rho/\rho_0\ll1$, the first root lies near the origin where $\tan k_zH\approx k_zH$, giving $(k_zH)^2=N^2H/g$ and hence $k_zH=NH/\sqrt{gH}$.
7. The minus-sign version would give $-k_z\sin k_zH-(N^2/g)\cos k_zH=0$, i.e. $\tan k_zH=-(N^2H/g)/(k_zH)$, a different eigenvalue condition; therefore the stated condition is false and must be corrected to the plus sign.

---

## 71. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb5::base1`

**Question:** In a quasi-geostrophic stratified fluid of constant depth H, constant stratification frequency N, and constant Coriolis parameter f0, which deformation radius controls the barotropic mode and which controls the baroclinic modes? Using the midlatitude atmospheric example (f0 = 1.03×10⁻⁴ s⁻¹, H = 10 km, N = 0.01 s⁻¹) and the ocean example (H = 3 km, N = 2×10⁻³ s⁻¹), compute both radii in each case and state how the disparity between them differs between atmosphere and ocean.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb5::base1::tf`

**Answer:**

In a quasi-geostrophic stratified fluid the barotropic component is governed by the external (barotropic) radius of deformation $L_{\mathrm{ext}}=\sqrt{gH}/f_0$, while the baroclinic modes are governed by the much shorter internal radius $L_{\mathrm{int}}=NH/f_0$. For the atmospheric case, $\sqrt{gH}/f_0=\sqrt{9.81\times10^{4}}/(1.03\times10^{-4})\approx 3.05\times10^{6}\,\mathrm{m}=3050\,\mathrm{km}$ and $NH/f_0=(0.01)(10^{4})/(1.03\times10^{-4})\approx 9.72\times10^{5}\,\mathrm{m}=972\,\mathrm{km}$, so the two radii are of comparable magnitude (the ratio $N^2H/g=0.102$ is not very small). For the ocean, $\sqrt{gH}/f_0=\sqrt{9.81\times3000}/(1.03\times10^{-4})\approx 1.67\times10^{6}\,\mathrm{m}=1670\,\mathrm{km}$ and $NH/f_0=(2\times10^{-3})(3000)/(1.03\times10^{-4})\approx 5.8\times10^{4}\,\mathrm{m}=58\,\mathrm{km}$, so the disparity is far more pronounced: the internal radius is roughly a factor of 30 smaller than the external one, whereas in the atmosphere the ratio is only about 3.

**Thinking:**

1. The barotropic mode has no vertical structure, so its horizontal scale is set by the external (surface gravity wave) deformation radius $L_{\mathrm{ext}}=\sqrt{gH}/f_0$, which depends on the full depth $H$ and gravity $g$.
2. The baroclinic modes have vertical structure with buoyancy restoring force, so their horizontal scale is the internal deformation radius $L_{\mathrm{int}}=NH/f_0$, which depends on the stratification frequency $N$ and depth $H$ rather than on $g$.
3. Atmospheric numbers: $\sqrt{gH}=\sqrt{9.81\times10^{4}}\approx 313\,\mathrm{m\,s^{-1}}$, giving $L_{\mathrm{ext}}\approx 313/(1.03\times10^{-4})\approx 3.05\times10^{6}\,\mathrm{m}=3050\,\mathrm{km}$; and $NH=(0.01)(10^{4})=100\,\mathrm{m\,s^{-1}}$, giving $L_{\mathrm{int}}\approx 100/(1.03\times10^{-4})\approx 9.72\times10^{5}\,\mathrm{m}=972\,\mathrm{km}$.
4. The atmospheric ratio is $L_{\mathrm{ext}}/L_{\mathrm{int}}\approx 3.1$, and equivalently $N^2H/g=(10^{-4})(10^{4})/9.81\approx 0.102$, which is not small; hence the two radii are comparable and the barotropic/baroclinic separation is weak.
5. Ocean numbers: $\sqrt{gH}=\sqrt{9.81\times3000}\approx 171.6\,\mathrm{m\,s^{-1}}$, giving $L_{\mathrm{ext}}\approx 171.6/(1.03\times10^{-4})\approx 1.67\times10^{6}\,\mathrm{m}=1670\,\mathrm{km}$; and $NH=(2\times10^{-3})(3000)=6\,\mathrm{m\,s^{-1}}$, giving $L_{\mathrm{int}}\approx 6/(1.03\times10^{-4})\approx 5.8\times10^{4}\,\mathrm{m}=58\,\mathrm{km}$.
6. The ocean ratio is $L_{\mathrm{ext}}/L_{\mathrm{int}}\approx 29$, so the internal radius is much shorter than the external one, making the disparity between barotropic and baroclinic scales far more pronounced in the ocean than in the atmosphere.
7. Conclusion: barotropic motion is controlled by $\sqrt{gH}/f_0$ and baroclinic motion by $NH/f_0$; the atmosphere shows comparable radii (3050 km vs 972 km) while the ocean shows a large disparity (1670 km vs 58 km).

---

## 72. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb5::base1::trap`

**Question:** In the quasi-geostrophic stratified model with constant f0, N, and H, the baroclinic planetary waves are controlled by the external radius of deformation √(gH)/f0, while the barotropic mode is controlled by the shorter internal radius NH/f0.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb5::base1::tf`

**Answer:**

The claim is incorrect: it reverses the two deformation radii. In the quasi-geostrophic stratified model with constant $f_0$, $N$, and $H$, the barotropic component is governed by the large external radius of deformation $\sqrt{gH}/f_0$, whereas the baroclinic waves are governed by the much shorter internal radius $NH/f_0$. The physical reason is that the barotropic mode has no vertical structure and feels the full depth $H$ through the free-surface (external) deformation, while baroclinic modes have vertical structure set by $N$ and $H$, giving the internal deformation radius. Numerically, for a midlatitude atmosphere ($f_0=1.03\times10^{-4}\,\mathrm{s}^{-1}$, $H=10\,\mathrm{km}$, $N=0.01\,\mathrm{s}^{-1}$) these are $\sqrt{gH}/f_0\approx3050\,\mathrm{km}$ and $NH/f_0\approx972\,\mathrm{km}$, a modest disparity; for the ocean ($H=3\,\mathrm{km}$, $N=2\times10^{-3}\,\mathrm{s}^{-1}$) they are $\sqrt{gH}/f_0\approx1670\,\mathrm{km}$ and $NH/f_0\approx58\,\mathrm{km}$, a very large disparity. Consistently, the baroclinic zonal phase speed $c_n=\omega_n/k_x=-\beta_0/[k_x^2+k_y^2+(n\pi f_0/NH)^2]$ is always negative, so baroclinic planetary waves propagate westward.

**Thinking:**

1. The statement assigns the external radius $\sqrt{gH}/f_0$ to baroclinic waves and the internal radius $NH/f_0$ to the barotropic mode; this is the reverse of the correct pairing.
2. In the quasi-geostrophic stratified model with constant $f_0$, $N$, $H$, the barotropic mode is vertically uniform, so its restoring effect comes from the free surface and the full depth $H$; its deformation radius is the external one, $L_D^{\mathrm{ext}}=\sqrt{gH}/f_0$.
3. Baroclinic modes have vertical structure controlled by stratification $N$ and depth $H$; their deformation radius is the internal one, $L_D^{\mathrm{int}}=NH/f_0$, which is shorter because $N^2H/g<1$.
4. Check the numbers: atmosphere with $f_0=1.03\times10^{-4}\,\mathrm{s}^{-1}$, $H=10\,\mathrm{km}$, $N=0.01\,\mathrm{s}^{-1}$ gives $\sqrt{gH}/f_0\approx3050\,\mathrm{km}$ and $NH/f_0\approx972\,\mathrm{km}$, with $N^2H/g\approx0.102$ not very small, so the two radii are comparable.
5. Ocean with $H=3\,\mathrm{km}$, $N=2\times10^{-3}\,\mathrm{s}^{-1}$ gives $\sqrt{gH}/f_0\approx1670\,\mathrm{km}$ and $NH/f_0\approx58\,\mathrm{km}$, so the disparity is much larger.
6. The baroclinic dispersion relation gives $c_n=\omega_n/k_x=-\beta_0/[k_x^2+k_y^2+(n\pi f_0/NH)^2]$, which is negative for all wavenumbers, confirming westward propagation and that the internal radius $NH/f_0$ enters the baroclinic dynamics.
7. Therefore the corrected pairing is barotropic $\leftrightarrow$ external radius $\sqrt{gH}/f_0$ and baroclinic $\leftrightarrow$ internal radius $NH/f_0$.

---

## 73. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2`

**Question:** Consider the first baroclinic quasi-geostrophic planetary mode ($n=1$) with $k_y=0$ in a continuously stratified fluid with constant $N$, $f_0$ and $\beta_0$ on a $\beta$-plane. Given the streamfunction $\psi=A\cos k_z z\cos(k_x x-\omega t)$, derive the geostrophic zonal velocity $u$, the meridional velocity $v$, the vertical velocity $w$, the pressure perturbation $p'$ and the density perturbation $\rho'$, and explain why the leading ageostrophic zonal component must be considered.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2::sc`

**Answer:**

For the first baroclinic mode with $k_y=0$, the geostrophic zonal velocity is $u=-\partial\psi/\partial y=0$, while the meridional velocity is $v=\partial\psi/\partial x=-k_x A\cos k_z z\sin(k_x x-\omega t)$. The vertical velocity follows from $w=-(f_0/N^2)\,\partial^2\psi/\partial t\partial z$: since $\partial_t\psi=A\omega\cos k_z z\sin(k_x x-\omega t)$ and $\partial_z\psi=-k_z A\sin k_z z\cos(k_x x-\omega t)$, one obtains $w=(f_0\omega k_z/N^2)A\sin k_z z\sin(k_x x-\omega t)$. The pressure perturbation is $p'=\rho_0 f_0\psi=\rho_0 f_0 A\cos k_z z\cos(k_x x-\omega t)$, and the density perturbation is $\rho'=-(\rho_0 f_0/g)\,\partial\psi/\partial z=(\rho_0 f_0 k_z/g)A\sin k_z z\cos(k_x x-\omega t)$. Because the geostrophic zonal velocity vanishes identically for this $k_y=0$ mode, the zonal motion that carries the westward propagation must reside in the leading ageostrophic component, so that component must be retained.

**Thinking:**

1. Start from the streamfunction $\psi=A\cos k_z z\cos(k_x x-\omega t)$ with $k_y=0$, so $\partial/\partial y=0$ identically. The geostrophic relations are $u=-\partial\psi/\partial y$ and $v=\partial\psi/\partial x$.
2. Hence $u=0$ exactly, and $v=\partial_x\psi=-k_x A\cos k_z z\sin(k_x x-\omega t)$, which is in phase in the vertical with $\psi$ and $90^\circ$ out of phase in $x$.
3. For the vertical velocity use $w=-(f_0/N^2)\,\partial^2\psi/\partial t\partial z$. First $\partial_t\psi=A\omega\cos k_z z\sin(k_x x-\omega t)$, then $\partial_z$ of that gives $-k_z A\omega\sin k_z z\sin(k_x x-\omega t)$; multiplying by $-f_0/N^2$ yields $w=(f_0\omega k_z/N^2)A\sin k_z z\sin(k_x x-\omega t)$.
4. The pressure perturbation is geostrophically linked to the streamfunction by $p'=\rho_0 f_0\psi=\rho_0 f_0 A\cos k_z z\cos(k_x x-\omega t)$, with $\rho_0>0$ the constant reference density.
5. The density perturbation follows from hydrostatic balance, $\rho'=-(\rho_0 f_0/g)\,\partial\psi/\partial z$. Since $\partial_z\psi=-k_z A\sin k_z z\cos(k_x x-\omega t)$, this gives $\rho'=(\rho_0 f_0 k_z/g)A\sin k_z z\cos(k_x x-\omega t)$, i.e. a $\sin k_z z$ vertical structure and a $\cos$ zonal phase like $p'$.
6. The key logical point: because $u=0$ identically for the $k_y=0$ mode, the geostrophic zonal flow cannot account for the westward phase propagation of the planetary wave. The zonal motion must therefore come from the next order in the Rossby number, the leading ageostrophic zonal component, which is why it must be considered.
7. Consistency check: the vertical structure alternates between $\cos k_z z$ (for $\psi$, $v$, $p'$) and $\sin k_z z$ (for $w$, $\rho'$), reflecting the single vertical reversal of the $n=1$ baroclinic mode, and the signs of $v$, $w$, $p'$, $\rho'$ match the stated geostrophic and hydrostatic relations.

---

## 74. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2::trap`

**Question:** For the first baroclinic quasi-geostrophic planetary mode ($n=1$) with $k_y=0$ and streamfunction $\psi=A\cos k_z z\cos(k_x x-\omega t)$, the geostrophic zonal velocity is $u=-\partial\psi/\partial y=-k_x A\cos k_z z\sin(k_x x-\omega t)$, the meridional velocity is $v=\partial\psi/\partial x=0$, and the density perturbation is $\rho'=-(\rho_0 f_0/g)\,\partial\psi/\partial z=(\rho_0 f_0 k_z/g)A\sin k_z z\cos(k_x x-\omega t)$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c113::qb6::base2::sc`

**Answer:**

The claim is incorrect: the geostrophic velocities are interchanged. With $k_y=0$ the streamfunction $\psi=A\cos k_z z\cos(k_x x-\omega t)$ is independent of $y$, so $u=-\partial\psi/\partial y=0$ identically, while $v=\partial\psi/\partial x=-k_x A\cos k_z z\sin(k_x x-\omega t)$ is nonzero. The density perturbation is correctly given by $\rho'=-(\rho_0 f_0/g)\,\partial\psi/\partial z=(\rho_0 f_0 k_z/g)A\sin k_z z\cos(k_x x-\omega t)$, since $\partial_z\cos k_z z=-k_z\sin k_z z$. Because the geostrophic zonal velocity vanishes for this zonal ($k_y=0$) mode, the leading ageostrophic zonal component must be considered to describe the wave's zonal motion.

**Thinking:**

1. Start from the first baroclinic streamfunction with $k_y=0$: $\psi=A\cos k_z z\cos(k_x x-\omega t)$, which contains no $y$-dependence.
2. Apply the geostrophic relations $u=-\partial\psi/\partial y$ and $v=\partial\psi/\partial x$. Since $\partial\psi/\partial y=0$, $u=0$ identically.
3. Differentiating in $x$: $\partial\psi/\partial x=-k_x A\cos k_z z\sin(k_x x-\omega t)$, so $v=-k_x A\cos k_z z\sin(k_x x-\omega t)\neq 0$. The claim that $v=0$ and $u$ equals this expression is therefore false; the two velocities have been swapped.
4. Check the density perturbation: $\partial\psi/\partial z=-k_z A\sin k_z z\cos(k_x x-\omega t)$, so $\rho'=-(\rho_0 f_0/g)\partial\psi/\partial z=(\rho_0 f_0 k_z/g)A\sin k_z z\cos(k_x x-\omega t)$, which matches the stated expression and is correct.
5. Since the geostrophic zonal velocity is identically zero for $k_y=0$, the wave's zonal motion is carried by the leading ageostrophic component, which must be retained rather than the geostrophic $u$.

---

## 75. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb7::base`

**Question:** For the lowest baroclinic quasi-geostrophic planetary wave in a continuously stratified fluid on a beta plane, with linear inviscid dynamics, constant $N$ and $f_0$, and a rigid bottom at $z=0$ and a free surface at $z=H$ (so that $d\phi/dz=0$ at $z=0$ and $d\phi/dz+(N^2/g)\phi=0$ at $z=H$), the streamfunction is $\psi=A\cos(k_z z)\cos(k_x x-\omega t)$ with $k_y=0$. (a) Derive the zonal velocity $u$ from the linear inviscid relation $u=-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\,\partial x}$ and state how its amplitude compares with the meridional velocity. (b) Describe the vertical structure of the vertical displacement and density anomaly for this lowest baroclinic mode, and explain how the resulting bottom pressure pattern drives the meridional flow and its vertical reversal.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb7::tf`

**Answer:**

With $p'=\rho_0 f_0\psi$ and $\psi=A\cos(k_z z)\cos(k_x x-\omega t)$, the linear inviscid relation gives $u=-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\,\partial x}=-\frac{k_x\omega}{f_0}A\cos(k_z z)\cos(k_x x-\omega t)$, so the zonal velocity amplitude is only the fraction $\omega/f_0$ of the meridional velocity amplitude. For the lowest baroclinic mode the vertical displacement vanishes at the rigid bottom and at the free surface (the free-surface motion being negligible for a baroclinic mode) and has a single maximum at midlevel; where the middle density surface upwells, heavier, colder fluid is lifted to form a cold anomaly, and half a wavelength away subsidence produces a warm anomaly. Because cold fluid is denser, bottom pressure is higher beneath cold anomalies and lower beneath warm anomalies, and the resulting zonal pressure gradient drives an alternating meridional flow that, in the Northern Hemisphere, is southward east of the highs and northward east of the lows. Since the wave is baroclinic, the velocity reverses with height, so the flow near the top is counter to that below.

**Thinking:**

1. The pressure perturbation is tied to the streamfunction by $p'=\rho_0 f_0\psi$, so with $\psi=A\cos(k_z z)\cos(k_x x-\omega t)$ we have $p'=\rho_0 f_0 A\cos(k_z z)\cos(k_x x-\omega t)$.
2. Differentiating, $\partial p'/\partial x=-\rho_0 f_0 k_x A\cos(k_z z)\sin(k_x x-\omega t)$ and $\partial^2 p'/\partial t\,\partial x=\rho_0 f_0 k_x\omega A\cos(k_z z)\cos(k_x x-\omega t)$.
3. Substituting into $u=-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\,\partial x}$ gives $u=-\frac{k_x\omega}{f_0}A\cos(k_z z)\cos(k_x x-\omega t)$, whose amplitude is $\frac{\omega}{f_0}$ times the meridional amplitude, i.e. a small fraction since $\omega\ll f_0$ for quasi-geostrophic planetary waves.
4. The boundary conditions $d\phi/dz=0$ at $z=0$ and $d\phi/dz+(N^2/g)\phi=0$ at $z=H$ select the vertical modes; for the lowest baroclinic mode the vertical displacement vanishes at both boundaries (the free-surface displacement is negligible for baroclinic modes) and has one maximum at midlevel.
5. Upwelling of the middle density surface brings denser, colder fluid upward, creating a cold anomaly; half a wavelength away, subsidence brings lighter, warmer fluid down, creating a warm anomaly.
6. The denser cold column raises bottom pressure and the lighter warm column lowers it, so bottom pressure is high under cold anomalies and low under warm anomalies; the associated zonal pressure gradient drives an alternating meridional flow.
7. In the Northern Hemisphere ($f_0>0$) the higher pressure lies to the right of the flow, giving southward flow east of the highs and northward flow east of the lows; because the mode is baroclinic, the velocity reverses with height, so the flow near the top is opposite to that below.

---

## 76. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb7::trap`

**Question:** For the lowest baroclinic quasi-geostrophic planetary wave in a continuously stratified fluid, the zonal velocity amplitude is of the same order as the meridional velocity amplitude, and the meridional flow has the same direction at the top and at the bottom because the wave is quasi-geostrophic.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb7::tf`

**Answer:**

The claim is incorrect on both counts. Under linear, inviscid quasi-geostrophic dynamics, the zonal velocity is $u=-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\,\partial x}=-\frac{k_x\omega}{f_0}A\cos(k_z z)\cos(k_x x-\omega t)$, so its amplitude is only the small fraction $\omega/f_0$ of the meridional amplitude, not of the same order. Moreover, because the wave is baroclinic, the velocity reverses with height: the flow near the top is counter to that below, so the meridional flow does not keep the same direction at top and bottom. The vertical structure is consistent with the lowest baroclinic mode, which has a single midlevel displacement maximum, cold anomalies where the middle density surface upwells and warm anomalies half a wavelength away, higher bottom pressure under cold anomalies and lower under warm ones, and an alternating meridional flow in the Northern Hemisphere with higher pressure on its right.

**Thinking:**

1. Start from the linear, inviscid quasi-geostrophic relation for the zonal velocity component, $u=-\frac{1}{\rho_0 f_0^2}\frac{\partial^2 p'}{\partial t\,\partial x}$, with $f_0>0$ and $\rho_0>0$ constant.
2. For the lowest baroclinic mode, take the pressure/streamfunction structure $\psi=A\cos(k_z z)\cos(k_x x-\omega t)$ with $k_y=0$; differentiating twice in $t$ and $x$ gives $u=-\frac{k_x\omega}{f_0}A\cos(k_z z)\cos(k_x x-\omega t)$.
3. Comparing with the meridional component, whose amplitude is set by $k_x A$, the zonal amplitude carries the extra factor $\omega/f_0$; since $\omega/f_0\ll 1$ in the quasi-geostrophic regime, the zonal amplitude is a small fraction of the meridional amplitude, not of the same order. This is where the first part of the claim fails.
4. The $\cos(k_z z)$ factor makes the velocity change sign with height: for the lowest baroclinic mode there is one midlevel displacement maximum and the velocities near the top are counter to those below. This is where the second part of the claim fails, since quasi-geostrophic balance does not force the same direction at top and bottom.
5. The vertical structure is consistent with the boundary conditions: vertical displacements are prohibited at top and bottom (with only the barotropic mode having a significant free-surface signature), and there is no density anomaly there; in between, upwelling of the middle density surface brings heavier, colder fluid upward to form a cold anomaly, while subsidence half a wavelength away forms a warm anomaly.
6. Because colder fluid is heavier and warmer fluid is lighter, bottom pressure is higher under cold anomalies and lower under warm anomalies; the resulting zonal pressure gradient drives an alternating meridional flow, which in the Northern Hemisphere has higher pressure on its right, giving southward flow east of highs and northward flow east of lows.
7. Therefore the statement is false: the zonal amplitude is reduced by $\omega/f_0$, and the meridional flow reverses with height rather than maintaining the same direction at top and bottom.

---

## 77. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb8::base`

**Question:** On a beta plane in the Northern Hemisphere (f > 0, df/dy = β > 0), explain how the northward increase of f acts on a meridional flow under a uniform zonal pressure gradient ($\partial p/\partial x$), and describe how the resulting convergence–divergence pattern is relieved by transverse motions and how it ultimately produces a steady westward translation of the wave pattern.

**Math audit (ch15-16-math-audit-v1):** A meridional flow v is driven by a ZONAL pressure gradient d p/dx; Answer said 'meridional pressure gradient'. Question/Thinking clarified; final result unchanged.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb8::sc`

**Answer:**

On a beta plane in the Northern Hemisphere, $f>0$ and $\beta=df/dy>0$, so under a uniform zonal pressure gradient the geostrophic meridional velocity $v_g=(1/(\rho_0 f))\,\partial p/\partial x$ decreases with latitude; northward flow therefore decelerates and converges, while southward flow diverges. This convergence–divergence pattern cannot be balanced by the meridional flow alone, so it calls for transverse velocities—both zonal and vertical—each partially relieving the meridional convergence–divergence. At midlevel the vertical velocities produce subsidence below a convergence and above a divergence, and upwelling half a wavelength away where the vertical structure is reversed; subsidence generates a warm anomaly and upwelling a cold anomaly. Because these new anomalies appear a quarter of a wavelength to the west of the existing anomalies, they shift the wave pattern westward over time, and the net result is a wave pattern that translates steadily to the west.

**Thinking:**

1. On the beta plane, $f=f_0+\beta y$ with $f>0$ and $\beta=df/dy>0$ in the Northern Hemisphere, so $f$ increases northward.
2. Under a uniform zonal pressure gradient, geostrophic balance gives $v_g=(1/(\rho_0 f))\,\partial p/\partial x$; since $f$ grows northward, the meridional velocity decreases northward. Hence northward flow decelerates and converges, while southward flow diverges, producing a meridional convergence–divergence pattern.
3. Continuity requires transverse motion to relieve this pattern: both zonal and vertical velocities come into play, each partially compensating the meridional convergence–divergence.
4. The vertical velocities at midlevel give subsidence below a convergence and above a divergence, and upwelling half a wavelength away where the vertical structure is reversed.
5. Subsidence generates a warm anomaly and upwelling generates a cold anomaly; these new anomalies appear a quarter of a wavelength to the west of the existing anomalies.
6. The quarter-wavelength westward displacement of the anomalies shifts the wave pattern westward over time, so the net result is a wave pattern that steadily translates to the west.

---

## 78. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb8::trap`

**Question:** On a beta plane in the Northern Hemisphere, the northward increase of f under a uniform zonal pressure gradient ($\partial p/\partial x$) makes northward flow accelerate and diverge, while southward flow decelerates and converges; the resulting vertical motions place the new warm and cold anomalies a quarter of a wavelength to the east of the existing anomalies, so the wave pattern translates steadily eastward.

**Math audit (ch15-16-math-audit-v1):** Answer had written u_g ~ (1/f) d p/dy for the northward flow; corrected to v_g ~ (1/(rho0 f)) d p/dx (zonal pressure gradient drives meridional velocity). Thinking/trap stem clarified.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb8::sc`

**Answer:**

The claim is incorrect. On a beta plane in the Northern Hemisphere, $f$ increases northward, so under a uniform zonal pressure gradient the geostrophic meridional velocity $v_g=(1/(\rho_0 f))\,\partial p/\partial x$ decreases with latitude; northward flow therefore decelerates and converges, while southward flow diverges. This meridional convergence–divergence is relieved by transverse (zonal and vertical) motions: subsidence beneath convergence and above divergence produces a warm anomaly, while upwelling half a wavelength away produces a cold anomaly. These new anomalies appear a quarter of a wavelength to the west of the existing ones, so the wave pattern shifts westward and translates steadily westward, not eastward.

**Thinking:**

1. On the beta plane, $f = f_0 + \beta y$ with $\beta > 0$ in the Northern Hemisphere, so $f$ increases northward.
2. Under a uniform zonal pressure gradient, geostrophic balance gives $v_g = (1/(\rho_0 f))\,\partial p/\partial x$; since $f$ increases northward, the meridional velocity magnitude decreases northward. Thus northward flow decelerates and converges, while southward flow diverges — the opposite of the claim's "accelerate and diverge."
3. The resulting convergence–divergence pattern requires transverse velocities; both zonal and vertical components partially relieve it, with midlevel vertical velocities causing subsidence below convergence and above divergence, and upwelling half a wavelength away.
4. Subsidence generates a warm anomaly and upwelling generates a cold anomaly; these appear a quarter of a wavelength to the west of the existing anomalies.
5. The westward displacement of the anomalies induces a westward shift of the wave pattern over time, so the pattern translates steadily westward, not eastward.
6. Therefore the statement's sign of convergence/divergence and its eastward translation are both wrong; the corrected result is northward convergence, southward divergence, and steady westward translation.

---

## 79. base_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb9::base`

**Question:** Consider the lowest baroclinic mode of a quasi-geostrophic planetary wave in a continuously stratified fluid on a beta plane, with vertical displacements prohibited at the bottom and density anomalies nil at the surface. Explain how the midlevel vertical displacement produces cold and warm density anomalies, how these anomalies set the sign of the bottom pressure, and how the resulting zonal pressure gradient drives an alternating geostrophic meridional flow whose direction reverses with height in the Northern Hemisphere.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb9::sc`, `Introduction to Geophysical Fluid Dynamics::c113::qb9::mc`

**Answer:**

For the lowest baroclinic mode the vertical displacement $\eta$ vanishes at the rigid bottom and at the surface but has a single maximum at midlevel. Where the middle density surface is displaced upward, denser (colder) fluid from below is lifted into the midlevel, producing a cold anomaly; half a wavelength away the displacement is downward, so lighter (warmer) fluid is brought down and a warm anomaly results. Since colder fluid is heavier and warmer fluid is lighter, the bottom pressure is higher beneath the cold anomalies and lower beneath the warm anomalies, giving a zonal pressure gradient $\partial p_b/\partial x$ that alternates in sign with the wave. At lowest order this gradient is balanced geostrophically, $f_0 v = \partial p_b/\partial x$ (with $p_b$ the pressure anomaly), so the meridional velocity $v$ alternates in sign as well; in the Northern Hemisphere ($f_0>0$) the higher pressure lies to the right of the velocity, which makes the flow southward east of the high-pressure (cold) anomalies and northward east of the low-pressure (warm) anomalies. Because the mode is baroclinic, the perturbation pressure and hence the geostrophic velocity change sign with height, so the velocities near the top are opposite to those below.

**Thinking:**

1. The lowest baroclinic mode satisfies $\eta = 0$ at the bottom (rigid, no vertical displacement) and zero density anomaly at the surface, with a single midlevel extremum of $\eta$; thus the displacement field is one-signed in the lower half and reverses in the upper half.
2. Upward displacement of the midlevel density surface brings denser, colder fluid from below, giving a negative temperature (positive density) anomaly; half a wavelength away the displacement is downward, bringing lighter, warmer fluid down, giving a warm (negative density) anomaly.
3. Under the Boussinesq approximation the density anomaly is proportional to the temperature anomaly, so the cold anomaly is heavier and the warm anomaly lighter; integrating hydrostatically to the bottom gives higher bottom pressure under the cold anomaly and lower bottom pressure under the warm anomaly.
4. The resulting zonal pressure gradient $\partial p_b/\partial x$ alternates with the wave and, at lowest order, is balanced geostrophically: $f_0 v = \partial p_b/\partial x$, so $v$ alternates in sign with the same wavelength.
5. In the Northern Hemisphere $f_0>0$, so geostrophic balance places higher pressure to the right of the velocity: east of a high-pressure (cold) anomaly the flow is southward, and east of a low-pressure (warm) anomaly it is northward.
6. Because the mode is baroclinic, the perturbation pressure field reverses sign between the lower and upper parts of the fluid, so the geostrophic meridional velocity reverses with height and the near-surface velocities are counter to those below.

---

## 80. trap_qa — `Introduction to Geophysical Fluid Dynamics::c113::qb9::trap`

**Question:** In the lowest baroclinic mode of a quasi-geostrophic planetary wave, the midlevel vertical displacement has a single maximum, and where the middle density surface upwells the heavier fluid from below produces a cold anomaly; because colder fluid is heavier, the bottom pressure is lower under these cold anomalies and higher under the warm anomalies half a wavelength away, so the zonal pressure gradient drives a geostrophic meridional flow that is northward east of the cold anomalies in the Northern Hemisphere.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c113::qb9::sc`, `Introduction to Geophysical Fluid Dynamics::c113::qb9::mc`

**Answer:**

The claim is incorrect: it reverses the sign of the bottom pressure anomaly. In the lowest baroclinic mode, vertical displacement vanishes at the bottom and surface and has a single maximum at midlevel, so upwelling of the middle density surface brings denser, colder fluid upward and creates a cold anomaly, while subsidence half a wavelength away creates a warm anomaly. Because colder fluid is heavier, the bottom pressure is higher under the cold anomalies and lower under the warm anomalies, not the reverse. In the Northern Hemisphere ($f_0>0$), geostrophic balance places higher pressure to the right of the velocity, so the meridional flow is southward east of the cold, high-pressure anomalies and northward east of the warm, low-pressure anomalies. Since the wave is baroclinic, this meridional velocity reverses with height, with velocities near the top opposite to those below.

**Thinking:**

1. The lowest baroclinic mode has zero vertical displacement at the bottom and surface and a single maximum at midlevel, so the midlevel density surface is displaced upward where the wave is in its upwelling phase and downward half a wavelength away.
2. Upwelling brings denser, colder fluid from below to midlevel, producing a cold anomaly; subsidence brings lighter, warmer fluid down, producing a warm anomaly half a wavelength away.
3. Because colder fluid is heavier, the hydrostatic weight of the column is greater under the cold anomaly, so bottom pressure is higher under cold anomalies and lower under warm anomalies. The stated relation (lower pressure under cold anomalies) has the wrong sign.
4. The resulting zonal pressure gradient drives a geostrophic meridional flow at lowest order. In the Northern Hemisphere, $f_0>0$, and geostrophic balance places higher pressure on the right of the velocity vector.
5. With high pressure to the right, the flow east of the cold (high-pressure) anomalies is southward, and east of the warm (low-pressure) anomalies is northward; the claim that the flow is northward east of the cold anomalies is therefore also reversed.
6. Because the mode is baroclinic, the meridional velocity changes sign with depth, so velocities near the top are opposite to those below, consistent with the midlevel displacement structure.

---

## 81. base_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb3::base`

**Question:** In the discrete integral $\Delta x\Delta y\sum \tilde{\psi}\,J$ over all grid points of a two-dimensional quasi-geostrophic model, why does using only the second-order Jacobian $J^{++}$ fail to conserve the integral, and which combination of the three second-order discrete Jacobians $J^{++}$, $J^{+\times}$, and $J^{\times+}$ does conserve it? Assume suitable boundary conditions (constant $\psi$ on the boundary, periodic, or decaying at infinity) and that the discrete Jacobians are defined by the second-order finite-difference forms (16.57a) and its analogues, with grid values $\tilde{\psi}_0,\tilde{\psi}_4,\tilde{\psi}_5,\tilde{\psi}_6$ and $\tilde{q}_2,\tilde{q}_3,\tilde{q}_4,\tilde{q}_5,\tilde{q}_6$.

**Math audit (ch15-16-math-audit-v1):** Sum psi J and sum q J are NOT equivalent: J+× conserves qJ but not psiJ; J×+ alone and J+++J+× conserve psiJ; all three conserve both. Corrected equivalence and 'only all three for psiJ' claims. Upstream reference also wrong.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb3::mc`

**Answer:**

With $J^{++}$ alone, the two grid points that share the product $\tilde{\psi}_0\tilde{\psi}_4$ contribute $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{++}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)+\cdots$ and $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{++}=-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$; the multiplicative factors $(\tilde{q}_6-\tilde{q}_2)$ and $(\tilde{q}_5-\tilde{q}_3)$ are different, so their sum need not vanish. The $J^{+\times}$ form supplies exactly the reversed factors, $\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)$ at point 0 and $-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)$ at point 4, so $(J^{++}+J^{+\times})$ cancels all $\tilde{\psi}_0\tilde{\psi}_4$ terms (and, by the same argument, the $\tilde{\psi}_0\tilde{\psi}_6$ terms). However, products of the type $\tilde{\psi}_0\tilde{\psi}_5$ do not occur in either $J^{++}$ or $J^{+\times}$; they appear only in $J^{\times+}$, where the point-0 and point-5 contributions $\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_6-\tilde{q}_4)$ and $\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_4-\tilde{q}_6)$ cancel each other. Therefore the discrete integral $\Delta x\Delta y\sum\tilde{\psi}J$ is already conserved by $(J^{++}+J^{+\times})$, and also by $J^{\times+}$ alone or by all three forms together, provided the boundary conditions make the boundary contributions vanish. This is a statement about $\sum\tilde{\psi}J$, not about $\sum qJ$: the two integrals are not equivalent, since $\sum qJ$ is conserved by $J^{+\times}$ and by $(J^{++}+J^{\times+})$ (and all three conserve both).

**Thinking:**

1. The quantity to test is the discrete integral $\Delta x\Delta y\sum\tilde{\psi}J$ over all grid points; conservation requires that every product $\tilde{\psi}_i\tilde{\psi}_j$ appearing in the sum be multiplied by factors that cancel between the two grid points involved.
2. For $J^{++}$, the point-0 contribution is $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{++}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)+\cdots$, while the point-4 contribution is $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{++}=-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$. The factors $(\tilde{q}_6-\tilde{q}_2)$ and $(\tilde{q}_5-\tilde{q}_3)$ are unrelated, so the $\tilde{\psi}_0\tilde{\psi}_4$ terms do not cancel and $J^{++}$ alone does not conserve the integral.
3. For $J^{+\times}$, the corresponding contributions are $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{+\times}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$ and $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{+\times}=-\tilde{\psi}_4\tilde{\psi}_0(\tilde{q}_6-\tilde{q}_2)+\cdots$, i.e. the factors are exactly interchanged relative to $J^{++}$.
4. Adding the two forms, the $\tilde{\psi}_0\tilde{\psi}_4$ terms cancel pairwise: $(\tilde{q}_6-\tilde{q}_2)-(\tilde{q}_5-\tilde{q}_3)+(\tilde{q}_5-\tilde{q}_3)-(\tilde{q}_6-\tilde{q}_2)=0$. The same reasoning applies to the pair of points 0 and 6, so $(J^{++}+J^{+\times})$ removes all products of that class.
5. Neither $J^{++}$ nor $J^{+\times}$ generates products of the form $\tilde{\psi}_0\tilde{\psi}_5$; these arise only in $J^{\times+}$, where $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{\times+}=\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_6-\tilde{q}_4)+\cdots$ and $4\Delta x\Delta y\,\tilde{\psi}_5 J_5^{\times+}=\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_4-\tilde{q}_6)+\cdots$ already cancel each other.
6. Hence $(J^{++}+J^{+\times})$ already conserves $\Delta x\Delta y\sum\tilde{\psi}J$ (the first two cancel the $\tilde{\psi}_0\tilde{\psi}_4$ and $\tilde{\psi}_0\tilde{\psi}_6$ products), and $J^{\times+}$ alone also conserves it by cancelling the $\tilde{\psi}_0\tilde{\psi}_5$ pair; all three forms together therefore conserve $\sum\tilde{\psi}J$ as well. This must not be identified with conservation of $\sum qJ$: the qJ-conserving family is $J^{+\times}$ and $(J^{++}+J^{\times+})$, so only the all-three Arakawa combination conserves both sums.

---

## 82. trap_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb3::trap`

**Question:** In the discrete integral $\Delta x\Delta y\sum \tilde{\psi}\,J$ over all grid points, using only the second-order Jacobian $J^{++}$ already conserves the integral, because the $\tilde{\psi}_0\tilde{\psi}_4$ contributions from grid points 0 and 4 carry the same multiplicative factor and therefore cancel.

**Math audit (ch15-16-math-audit-v1):** 'Only all three conserve psiJ' is false; corrected psiJ and qJ conserving families and retained the valid all-three combination. Upstream reference also wrong.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb3::mc`

**Answer:**

The claim is incorrect. For the second-order Jacobian $J^{++}$, the contribution from grid point 0 is $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{++}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)+\cdots$, while the contribution from point 4 is $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{++}=-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$. The multiplicative factors $(\tilde{q}_6-\tilde{q}_2)$ and $(\tilde{q}_5-\tilde{q}_3)$ are different, so the $\tilde{\psi}_0\tilde{\psi}_4$ terms do not cancel when only $J^{++}$ is used. Adding $J^{+\times}$ supplies the opposite factors, so $(J^{++}+J^{+\times})$ cancels the $\tilde{\psi}_0\tilde{\psi}_4$ terms (and similarly the point-0/point-6 products), while $J^{\times+}$ cancels the $\tilde{\psi}_0\tilde{\psi}_5$ products that appear in neither of the other two. Thus $J^{++}$ alone does not conserve $\Delta x\Delta y\sum\tilde{\psi}J$; $(J^{++}+J^{+\times})$ already conserves it (as does $J^{\times+}$ alone, or all three forms together). This is distinct from $\sum qJ$, whose conserving family is $J^{+\times}$ and $(J^{++}+J^{\times+})$; the all-three Arakawa combination conserves both, under suitable boundary conditions.

**Thinking:**

1. The discrete integral to test is $\Delta x\Delta y\sum\tilde{\psi}J$, so each grid point contributes $4\Delta x\Delta y\,\tilde{\psi}_i J_i$ when the Jacobian is written in the second-order form of (16.57a).
2. For $J^{++}$ at point 0, the term involving the product $\tilde{\psi}_0\tilde{\psi}_4$ is $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{++}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)+\cdots$.
3. For $J^{++}$ at point 4, the corresponding term is $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{++}=-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$. The two factors $(\tilde{q}_6-\tilde{q}_2)$ and $(\tilde{q}_5-\tilde{q}_3)$ are not equal, so their sum is not zero; the claim that the factors are the same and cancel is false.
4. For $J^{+\times}$, the point-0 term is $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{+\times}=\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_5-\tilde{q}_3)+\cdots$, and the point-4 term is $4\Delta x\Delta y\,\tilde{\psi}_4 J_4^{+\times}=-\tilde{\psi}_0\tilde{\psi}_4(\tilde{q}_6-\tilde{q}_2)+\cdots$. These factors are exactly the negatives of those from $J^{++}$, so in $(J^{++}+J^{+\times})$ the $\tilde{\psi}_0\tilde{\psi}_4$ terms cancel; the same argument applies to the point-0/point-6 products.
5. Neither $J^{++}$ nor $J^{+\times}$ produces a $\tilde{\psi}_0\tilde{\psi}_5$ product; that product appears only in $J^{\times+}$, where $4\Delta x\Delta y\,\tilde{\psi}_0 J_0^{\times+}=\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_6-\tilde{q}_4)+\cdots$ and $4\Delta x\Delta y\,\tilde{\psi}_5 J_5^{\times+}=\tilde{\psi}_0\tilde{\psi}_5(\tilde{q}_4-\tilde{q}_6)+\cdots$, which cancel each other.
6. Therefore $J^{++}$ alone does not conserve $\Delta x\Delta y\sum\tilde{\psi}J$; $(J^{++}+J^{+\times})$ already does (and $J^{\times+}$ alone, or all three, also do). This $\psi J$ condition is different from the $qJ$ condition, whose conserving family is $J^{+\times}$ and $(J^{++}+J^{\times+})$; the all-three combination conserves both.

---

## 83. base_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1`

**Question:** For the discrete Jacobian combination $J=(1-\alpha-\beta)J^{++}+\alpha J^{+\times}+\beta J^{\times+}$ on a periodic grid, which linear combinations conserve $\sum qJ$ over all grid points, which satisfy the anti-symmetry condition $J(\psi,q)=-J(q,\psi)$, and what values of $\alpha$ and $\beta$ satisfy both constraints simultaneously?

**Math audit (ch15-16-math-audit-v1):** Corrected the Jacobian constraint algebra: qJ conservation is w++=w×+ -> alpha+2 beta=1; anti-symmetry alpha=beta; together alpha=beta=1/3. Removed bogus normalization and false alpha=beta from integral constraint; upstream reference also wrong.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1::mc`

**Answer:**

Write the general second-order combination as $J=(1-\alpha-\beta)J^{++}+\alpha J^{+\times}+\beta J^{\times+}$. On a periodic grid the product cancellations give two distinct integral constraints. For $\sum qJ$, conservation holds for $J^{++}+J^{\times+}$ and for $J^{+\times}$, hence for any linear combination of these; requiring the weights of $J^{++}$ and $J^{\times+}$ to be equal gives $1-\alpha-\beta=\beta$, i.e. $\alpha+2\beta=1$ (not $\alpha=\beta$). For anti-symmetry, $J^{++}$ is automatically anti-symmetric, while $J^{+\times}$ and $J^{\times+}$ are not individually; only their sum $J^{+\times}+J^{\times+}$ is symmetric, so anti-symmetry requires $\alpha=\beta$. Solving $\alpha=\beta$ together with $\alpha+2\beta=1$ gives $3\beta=1$, hence $\alpha=\beta=1/3$ and weight $1/3$ on $J^{++}$: the Arakawa Jacobian $J=\tfrac13(J^{++}+J^{+\times}+J^{\times+})$, which conserves $\sum qJ$ and is anti-symmetric. (For comparison, $\sum\psi J$ conservation requires the different condition $1-\alpha-\beta=\alpha$, i.e. $2\alpha+\beta=1$; the two integrals are not equivalent, though all three forms conserve both.) Time discretization can still spoil these conservation properties.

**Thinking:**

1. Start from the general linear combination $J=(1-\alpha-\beta)J^{++}+\alpha J^{+\times}+\beta J^{\times+}$; write its weights as $w_{++}=1-\alpha-\beta$, $w_{+\times}=\alpha$, $w_{\times+}=\beta$.
2. For the $\sum qJ$ constraint, conservation holds for $J^{++}+J^{\times+}$ and for $J^{+\times}$, hence for any linear combination of these two. Requiring the weights of $J^{++}$ and $J^{\times+}$ to be equal gives $1-\alpha-\beta=\beta$, i.e. $\alpha+2\beta=1$ — not $\alpha=\beta$.
3. For the symmetry constraint, $J^{++}$ automatically obeys $J(\psi,q)=-J(q,\psi)$, but $J^{+\times}$ and $J^{\times+}$ do not individually; their sum $J^{+\times}+J^{\times+}$ is the symmetric version. Thus anti-symmetry forces the coefficients of $J^{+\times}$ and $J^{\times+}$ to be equal, $\alpha=\beta$.
4. Combining $\alpha=\beta$ with $\alpha+2\beta=1$ gives $3\beta=1$, so $\alpha=\beta=1/3$ and $w_{++}=1/3$, i.e. $J=\tfrac13(J^{++}+J^{+\times}+J^{\times+})$, the Arakawa Jacobian.
5. For comparison, $\sum\psi J$ conservation is a different condition: its product cancellation requires $w_{++}=w_{+\times}$, i.e. $2\alpha+\beta=1$; it is not equivalent to the $\sum qJ$ condition, although all three forms with $\alpha=\beta=1/3$ conserve both.
6. Note the caveat that time discretization effects can alter the conservation properties, so the discrete conservation holds for the spatial discretization as stated.

---

## 84. trap_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1::trap`

**Question:** In the general discrete Jacobian $J=(1-\alpha-\beta)J^{++}+\alpha J^{+\times}+\beta J^{\times+}$, the anti-symmetry condition $J(\psi,q)=-J(q,\psi)$ is automatically satisfied by each of the three second-order forms $J^{++}$, $J^{+\times}$ and $J^{\times+}$ individually, so any choice of $\alpha$ and $\beta$ preserves anti-symmetry.

**Math audit (ch15-16-math-audit-v1):** Corrected false claim that J++ alone conserves qJ and the missing alpha+2 beta=1 condition; final alpha=beta=1/3 unchanged. Upstream reference for item 84 lacks the wrong J++ listing but was clarified.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1::tf`, `Introduction to Geophysical Fluid Dynamics::c114::qb4::base1::mc`

**Answer:**

The claim is incorrect: anti-symmetry is automatic for $J^{++}$, but not for $J^{+\times}$ or $J^{\times+}$ individually. Only the combination $J^{+\times}+J^{\times+}$ is symmetric, so requiring $J(\psi,q)=-J(q,\psi)$ for the general form forces $\alpha=\beta$. For the integral constraint, $\sum qJ$ is conserved by $J^{+\times}$ and by $(J^{++}+J^{\times+})$ (not by $J^{++}$ alone); requiring the weights of $J^{++}$ and $J^{\times+}$ to be equal gives $1-\alpha-\beta=\beta$, i.e. $\alpha+2\beta=1$. Combining this with $\alpha=\beta$ yields $\alpha=\beta=1/3$ and weight $1/3$ on $J^{++}$, the Arakawa Jacobian. Thus not every choice of $\alpha$ and $\beta$ preserves anti-symmetry.

**Thinking:**

1. Write the general discrete Jacobian as $J=(1-\alpha-\beta)J^{++}+\alpha J^{+\times}+\beta J^{\times+}$ and test the anti-symmetry condition $J(\psi,q)=-J(q,\psi)$ term by term.
2. The form $J^{++}$ satisfies the anti-symmetry condition automatically, so its contribution is acceptable for any weight.
3. The forms $J^{+\times}$ and $J^{\times+}$ do not satisfy anti-symmetry individually; their separate contributions would violate $J(\psi,q)=-J(q,\psi)$ unless their weights are tied.
4. The combination $J^{+\times}+J^{\times+}$ is symmetric in the required sense, so anti-symmetry of $J$ requires the coefficients of the two non-symmetric pieces to be equal: $\alpha=\beta$.
5. For the integral constraint, $\sum qJ$ over all grid points is conserved for $J^{+\times}$ and for any linear combination of $(J^{++}+J^{\times+})$ and $J^{+\times}$ — not for $J^{++}$ alone. Requiring the weights of $J^{++}$ and $J^{\times+}$ to be equal gives $1-\alpha-\beta=\beta$, i.e. $\alpha+2\beta=1$. Together with the symmetry condition $\alpha=\beta$, this yields $3\beta=1$, so $\alpha=\beta=1/3$.
6. Therefore the premise that each of the three forms is individually anti-symmetric is false; only $J^{++}$ is automatic, and the corrected result is $\alpha=\beta=1/3$ (the Arakawa Jacobian), with time-discretization effects potentially altering the conservation properties.

---

## 85. base_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2`

**Question:** After the quasi-geostrophic vorticity $q$ has been advanced in time, what equation must be solved to obtain the streamfunction $\psi$ in a rigid-lid, $f$-plane model, and what numerical method was used for this inversion in the first quasi-geostrophic models?

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2::mc`

**Answer:**

Once the quasi-geostrophic vorticity $q$ has been advanced by the time-stepping scheme, the streamfunction is recovered from the rigid-lid, $f$-plane relation $\partial^2\psi/\partial x^2+\partial^2\psi/\partial y^2=q$ (16.72), i.e. $\nabla^2\psi=q$. This is a Poisson problem that must be inverted at every time step, with boundary conditions making the inversion well posed. In the first quasi-geostrophic models the inversion was carried out by successive overrelaxation, possibly using a red-black ordering on vector computers.

**Thinking:**

1. The evolution equation advances $q$ (the quasi-geostrophic potential vorticity), not $\psi$ directly, so after each time step a diagnostic relation is needed to recover $\psi$ from the new $q$.
2. For a rigid-lid model on the $f$-plane, the relation between $\psi$ and $q$ reduces to $\partial^2\psi/\partial x^2+\partial^2\psi/\partial y^2=q$, i.e. $\nabla^2\psi=q$ (16.72).
3. This is a Poisson equation for $\psi$ with $q$ as the known right-hand side; it must be solved (inverted) once per time step, subject to boundary conditions that make the problem well posed.
4. The earliest quasi-geostrophic models solved this inversion iteratively by successive overrelaxation, and a red-black ordering of the grid points was used to exploit vector computers.
5. Hence the answer: invert $\nabla^2\psi=q$ at each step, using successive overrelaxation (red-black on vector machines).

---

## 86. trap_qa — `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2::trap`

**Question:** In a rigid-lid, $f$-plane quasi-geostrophic model, the streamfunction $\psi$ is obtained from the vorticity $q$ by solving the Helmholtz equation $\nabla^2\psi-\psi=q$ once at the start of the integration, after which $\psi$ is simply advected with $q$.

**Triggered by both-wrong questions:** `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2::tf`, `Introduction to Geophysical Fluid Dynamics::c114::qb4::base2::mc`

**Answer:**

The claim is incorrect. In a rigid-lid, $f$-plane quasi-geostrophic model the streamfunction and vorticity are related by the Poisson equation $\nabla^2\psi = q$, i.e. $\partial^2\psi/\partial x^2 + \partial^2\psi/\partial y^2 = q$ (16.72), not by a Helmholtz equation $\nabla^2\psi - \psi = q$. Moreover, this Poisson equation is not solved once at the start: the quasi-geostrophic equation advances $q$ in time, and after each new vorticity value is obtained the Poisson problem must be inverted again to recover $\psi$. Thus $\psi$ is diagnostically determined from $q$ at every time step rather than being advected as an independent prognostic variable.

**Thinking:**

1. The model assumptions are a rigid lid and an $f$-plane, so the quasi-geostrophic relation between streamfunction $\psi$ and potential vorticity $q$ reduces to the two-dimensional balance given by (16.72).
2. That relation is $\partial^2\psi/\partial x^2 + \partial^2\psi/\partial y^2 = q$, i.e. $\nabla^2\psi = q$: a Poisson equation with no $-\psi$ term. A Helmholtz equation $\nabla^2\psi - \psi = q$ would correspond to a different (deformation-radius) balance and is not the rigid-lid $f$-plane relation.
3. The evolution equation (16.55) advances $q$ in time; $\psi$ does not have its own prognostic equation in this formulation. Hence $\psi$ is diagnostic, obtained from $q$ by inversion.
4. Because $q$ changes at every time step, the Poisson problem must be re-solved at each step once the new $q$ is known, not once at initialization.
5. Therefore both parts of the claim fail: the operator is $\nabla^2$ rather than $\nabla^2 - 1$, and the solve is repeated every time step rather than performed once and followed by advection of $\psi$.

---


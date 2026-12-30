# Chapter 15–16 question-quality audit

Eval: `question-quality-audit-smoke` · generated: 2026-12-30T20:26:06.149Z

| kind | total | valid | defect |
|---|---:|---:|---:|
| counterexample | 2 | 1 | 1 |

Invalid: **1**.

## Introduction to Geophysical Fluid Dynamics::c112::qb3::base2::trap — counterexample / trap_qa

**Confidence:** high

**Question:** In a continuously stratified Boussinesq fluid with stable stratification and weak vertical displacements, the time rate of change of available potential energy is $d(APE)/dt=g\iiint \rho' w\,dxdydz$, so $APE$ increases when heavy fluid parcels rise ($\rho'>0$, $w>0$) and when light fluid parcels sink ($\rho'<0$, $w<0$), whereas $APE$ decreases when $\rho'$ and $w$ have opposite signs.

**Defects:**
- pseudo_trap: trap has no real false premise/correction (falsePremise="None: the statement's sign conditions are correct under the block.")
- pseudo_trap: trap reference/answer/thinking says the statement/claim is correct; a trap must be genuinely false

**Reason:** trap has no real false premise/correction (falsePremise="None: the statement's sign conditions are correct under the block."); trap reference/answer/thinking says the statement/claim is correct; a trap must be genuinely false

**Suggested fix:** Fix the deterministic open-item defect(s) before any LLM pass; see defects.

---


# Recheck — `Introduction to Geophysical Fluid Dynamics::c13::qb3::base1::mc`

## Item

> A frame rotates counterclockwise at constant angular velocity $\Omega$ about an origin common with an inertial frame. In the rotating coordinates $x,y$, the relative velocity components are $u=dx/dt$ and $v=dy/dt$, and $U,V$ are the components of the absolute velocity in the rotating basis. Which statements are correct?
> A $U=u-\Omega y$ · B $V=v-\Omega x$ · C $V=v+\Omega x$ · D the absolute velocity equals the relative velocity plus the entraining velocity due to the rotation of the frame.

## Independent verification of the key

For a frame rotating counterclockwise at $\Omega$ about a common origin, let $\mathbf e_x,\mathbf e_y$ be the rotating basis. Then $d\mathbf e_x/dt=\Omega\mathbf e_y$ and $d\mathbf e_y/dt=-\Omega\mathbf e_x$. With $\mathbf r=x\mathbf e_x+y\mathbf e_y$:

$$\mathbf U_{\rm abs}=\dot{\mathbf r}=(\dot x-\Omega y)\mathbf e_x+(\dot y+\Omega x)\mathbf e_y=(u-\Omega y)\mathbf e_x+(v+\Omega x)\mathbf e_y.$$

So $U=u-\Omega y$ (A true), $V=v+\Omega x$ (C true), $V=v-\Omega x$ (B false), and absolute = relative + entraining velocity $\boldsymbol\Omega\times\mathbf r$ (D true). Therefore **key A, C, D is correct**, and this is a basic, unambiguous kinematics item (no pressure/Coriolis-force sign convention involved).

Both independent audit passes (`question_audit`, `question_critic`) and the independent answer audit (`answer_audit`) agree: valid item, key A,C,D, `ds answer incorrect`, reason `missing_true_option: A`, `wrong_sign: model claimed U = u + Ωy ...`. DS post-analysis: `fault = model`, `faultCategory = option_set_incomplete_or_overcomplete`.

## Did DS really answer incorrectly, or was the analysis right but the choice mis-mapped/parsed?

Checked the raw answer, deterministic parse, option table and audit row:

- DS raw `modelAnswer` → `answer: ["C","D"]`.
- `answerParsed` = `["C","D"]` (identical; no parser mismatch).
- DS's own `option_truth` true set = `{C,D}` = its final answer (internally consistent).
- DS `option_truth.A`: `truth:false`, reason: *"Coriolis sign: U = u − Ωy is wrong; should be u + Ωy."* → **wrong sign in the answer-stage analysis**.
- DS `option_truth.B`: false; `C`: true; `D`: true.
- Final grade: model answered C,D vs key A,C,D → missing A → wrong.

So this is **not** a parsing bug, key problem, question ambiguity, or UI mismatch: DS genuinely misjudged option A at answer time.

One nuance: the later post-hoc `wrongReason` says *"For counterclockwise rotation, the entraining velocity is Ω×r = (−Ωy, Ωx), so U = u − Ωy and V = v + Ωx; thus C is correct and B's sign is wrong, while D correctly states ..."*. This post-hoc summary now gives the correct $U=u-\Omega y$ but never states that A is true, and it contradicts DS's own `option_truth.A` reason. This is an **answer-stage sign error plus an incomplete post-hoc mapping**, not a case where the full analysis was right and only the final label was mistyped. Our `reasonAnswerInconsistency` check (TF conclusion/letter conflicts only) correctly stays false because the post-hoc text states no different final answer; the actionable error is the wrong `option_truth.A` sign `U=u+Ωy`.

Qwen4 also answered C,D for the same item (its option table likewise marks A false with a contradictory sign reason), so it is an LLM error too.

## Notation issue found on the same item

Old Notation: `U — horizontal velocity scale`; **`V` missing entirely**; also `x,y,z`/`u,v,w` generic and extra `z` in a 2-D item. The notation builder used a generic symbol dictionary rather than the item's actual definitions.

Fixed by the LLM notation audit (see `docs/notation-audit-ch2-6-2027-01-02.md`): the corrected notation defines `$U$` and `$V$` as the x/y components of the absolute velocity in the rotating basis, `$u$`, `$v$` as relative velocity components, plus `$x,y$`, `$\Omega$`; no unused `z`/`w`, no "horizontal velocity scale".

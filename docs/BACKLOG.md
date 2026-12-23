# Gauntlet Protocol backlog

Current work ledger, reviewed 22 December 2026 against main `f6d4073`. Closing sweep #254, with the fix of B-015-T03: B-014 and B-016 closed and archived, B-015-T01 and B-015-T02 closed, B-015-T03 recorded and implemented; five waits written only in text made readable. CI green on #242, #244, #246 to #248 and #250 to #252, and on main.
[Areas](areas.json) · [Rules](BACKLOG-RULES.md) · [Archive](archive/README.md) · [Reading the records](#how-to-use-this-file).

<!-- totals:start -->
**Remaining effort:** 17 h agent + 2.25 h owner across 26 open steps of 11 features and 6 other records. 0.75 h of actual effort recorded on 1 step. Generated from the task files.
<!-- totals:end -->

## Work items

Bugs (B-) and features (F-) in one list, most urgent first.

### <a id="b-019"></a>[🐞 B-019](#top)

**A night run stops at the first model that gets one answer wrong**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟢 Small | 1 h | — | [B-020-T01](#b-020-t01) | 🤖 | — | — |

💻 **→** Next: B-019-T01 — Failing test first: a stage with wrong answers does not stop the night (Ready).

| | |
|---|---|
| **Issue** | runNightPlan (src/night-runner.ts) counts a stage as failed unless every case passed, and `gauntlet run` exits 1 on any wrong answer; every later stage is then skipped. A wrong answer is a result, not a broken stage. In NERV's ledger (2026-12-20) 43 of 68 pack and model pairs have a failed case, so a night of several models would mostly measure the first. Tests missed it: their only failed stage is a crash with no report. |
| **Reproduce** | No model needed: give runNightPlan an approved four-stage plan, a fake clock and runtime, and an executeStage that writes a complete report with 3 of 8 cases passed and returns exit code 1. Stage 1 is failed, stages 2 to 4 are skipped with "Stopped after failed stage" (2026-12-23, c2f5608). |
| **Check** | A night with several models runs every planned stage although some answers are wrong or one case timed out; a crash, or a missing or invalid report, still stops it. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-019-t01"></a>B-019-T01 — Failing test first: a stage with wrong answers does not stop the night | — | 0 h | 1 h | Ready | — | [B-020-T01](#b-020-t01) | runner-and-tools | PR #260 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 1 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-019.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-019-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="b-020"></a>[🐞 B-020](#top)

**A night run repeats cases the plan left out as already run**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 1.5 h | [B-019-T01](#b-019-t01) | — | ⏳ | — | — |

💻 **→** Next: B-020-T01 — Failing test first: night-run executes only the cases its plan names (Ready).

| | |
|---|---|
| **Issue** | night-plan picks and times only the cases the ledger lacks, but night-run starts `gauntlet run` without `--pending`, so the whole pack runs again. The plan for 2026-12-22 had 8 and 12 pending cad-3d cases for two models; the run would have done 18 each, 36 instead of 20. The time estimate is short by the same amount, so the end-time guard is wrong too. |
| **Reproduce** | Compare `pendingCases` and `estimate.cases` of a stage in a night plan with the arguments bin/gauntlet.mjs gives its child in night-run: no `--pending` and no `--ledger`. |
| **Check** | night-run executes exactly the cases its plan names; the others are `not-run` / `skipped-current`, as in `run --pending`; the report still validates for the ledger, and the ledger is only read. A test covers plan, runner and report together. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="b-020-t01"></a>B-020-T01 — Failing test first: night-run executes only the cases its plan names | — | 0 h | 1.5 h | Ready | [B-019-T01](#b-019-t01) | — | runner-and-tools | PR #260 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 1.5 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-020.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-020-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-093"></a>[✨ F-093](#top)

**One timed-out case no longer costs the rest of a pack**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟢 Small | 0.25 h owner | — | — | — | — | 🤔 |

🧑 **→** Next: [🤔](reviews/architecture/2026-12-23.md#decision-a-one-timed-out-case) F-093-T01 — Owner: choose whether a run goes on after one timed-out case (Ready).

| | |
|---|---|
| **Issue** | When one model case ends in an error (time limit, cut-off reply), every later model case of that run is not run, because the tokens it used are unknown (B-007-T03, kept as intended on 2026-12-06). On 2026-11-27 this lost 9 cad-3d cases after one cut-off reply and, in two more packs, 5 cases each after a slow first case (the time limits were raised since). B-007 named the alternative and left it to the owner: count the failed case at the most it could have used and go on. |
| **Reproduce** | docs/PROTOCOL.md, "Inputs and execution": `Prior model execution has unverified consumption`; src/index.ts, `known = false`. |
| **Check** | The owner's choice is recorded. If it is to go on: the failed case is charged its full reserved reply, the token ceiling still holds, a changed model or runtime still stops the run, and the report stays incomplete with unknown usage, so it can qualify nothing. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-093-t01"></a>F-093-T01 — Owner: choose whether a run goes on after one timed-out case | 0 h | 0 h | 0 h agent + 0.25 h owner | Ready | runner-and-tools | [🤔](reviews/architecture/2026-12-23.md#decision-a-one-timed-out-case) | PR #260 recorded |
| 🟢 Small | **Total** | 0 h | 0 h (0 of 1 steps recorded) | 0.25 h owner | 0 of 1 completed | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-093.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-093-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-090"></a>[✨ F-090](#top)

**Reconcile 🦺 Harness 14.9.0 to 14.13.0**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 1 h | — | [F-089-T01](#f-089-t01) | 🤖 | — | — |

💻 **→** Next: F-090-T01 — Copy the changed files from v14.13.0, reconcile the adapted ones and move the stamp (Implemented; verification pending).

| | |
|---|---|
| **Issue** | 🦺 Harness 14.13.0 is out: a safer lander and sweep, claims recovered before they expire, records-only PRs that skip the heavy CI steps. Gauntlet is on 14.9.0. |
| **Reproduce** | npm run check:freshness lists the template files changed since v14.9.0. |
| **Check** | check-harness --strict matches v14.13.0: every copied file byte-identical with the tag, adapted files carry the template diff with every project line kept; checks and CI green. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-090-t01"></a>F-090-T01 — Copy the changed files from v14.13.0, reconcile the adapted ones and move the stamp | — | 0 h | 0.5 h | Implemented; verification pending | — | [F-089-T01](#f-089-t01) | maintenance | PR #256 recorded |
| 🟢 Small | <a id="f-090-t02"></a>F-090-T02 — Harness 14.13.0 to 14.14.0: cleaning up worktrees loses no commit | — | 0 h | 0.5 h | Implemented; verification pending | — | — | maintenance | PR #258 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 2 steps recorded) | 1 h | 0 of 2 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-090.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-090-T01: PR #256 recorded · F-090-T02: PR #258 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="b-015"></a>[🐞 B-015](#top)

**`gauntlet scout` misreads the size of GGUF repos and pre-quantized Hugging Face builds**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0.25 h | — | — | 🤖 | — | — |

💻 **→** Next: B-015-T03 — Scout sizes a GGUF repo from its own model files, failing test first (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The live scout for the 36 GB Mac on 2026-12-21 (F-040-T03) sized six of 40 Hugging Face rows wrongly against the public model API: GGUF repos whose `gguf.total` describes one small file (~0.0 GiB for a 35B model), a `safetensors.total` far below its per-type parameter counts, and NVFP4 builds whose 4-bit weights packed in U8 halve the count (~12.1 GiB against a 23.4 GB download). Those rows "fit" a machine they may not fit. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=40 --json` on 2026-12-21, then `https://huggingface.co/api/models/<id>?expand[]=safetensors&expand[]=gguf` for the rows in the [evaluation page](evaluations/2026-12-21-scout-mac-36gb.md). |
| **Check** | B-015-T01: recorded live-shaped rows as failing tests; pre-quantized builds sized from their file size, a wrong total replaced by the per-type sum, a near-zero GGUF size never fits; a live rerun recorded. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-015-t03"></a>B-015-T03 — Scout sizes a GGUF repo from its own model files, failing test first | 1.5 h | 0 h | 0.25 h | Implemented; verification pending | runner-and-tools | PR #254 recorded and implemented |
| 🟢 Small | **Total** | 3.5 h | 0 h (0 of 3 steps recorded) | 0.25 h | 2 of 3 completed | | |

<details><summary>Done steps (2)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="b-015-t01"></a>B-015-T01 — Scout sizes Hugging Face builds from per-type parameters and file sizes, not a wrong total | 1 h | 0 h | Completed | PR #229 recorded from the F-040-T03 live scout run; PR #242 opened by NERV; PR #254 closing sweep 2026-12-22 |
| — | <a id="b-015-t02"></a>B-015-T02 — Scout uses totalFileSize whenever the weights are packed, failing test first | 1 h | 0 h | Completed | PR #248 recorded (review of #242); PR #250 implemented; PR #254 closing sweep 2026-12-22 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-015.md) · [Notes](work/notes/B-015/)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-015-T01: PR #229 recorded from the F-040-T03 live scout run; PR #242 opened by NERV; PR #254 closing sweep 2026-12-22 · B-015-T02: PR #248 recorded (review of #242); PR #250 implemented; PR #254 closing sweep 2026-12-22 · B-015-T03: PR #254 recorded and implemented. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-21 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="b-017"></a>[🐞 B-017](#top)

**`gauntlet scout` says a model fits without counting its context memory**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0.25 h | — | — | 🤖 | — | — |

💻 **→** Next: B-017-T01 — Failing test first: the scout counts context memory beside the weights when it says a model fits (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The fit rule is the weights' size against 70 % of the machine's memory (maxMemoryFraction in src/scout.ts). The memory a model needs for its context is not counted, and neither is the machine's other load: a 27 GB model "fits" a 36 GiB Mac, which leaves about 11.6 GB for the context, the system and every other program. |
| **Reproduce** | Read the scout's fitsMachines for a 27 GB build on a 36 GiB machine profile: the budget is 25.2 GiB (27.1 GB), so it fits. |
| **Check** | The scout counts an estimate of the context memory for a stated context length beside the weights, says what it assumed, and a build that fits only without its context is not offered as fitting. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-017-t01"></a>B-017-T01 — Failing test first: the scout counts context memory beside the weights when it says a model fits | 2 h | 0 h | 0.25 h | Implemented; verification pending | runner-and-tools | PR #251 recorded; PR #253 the queue job's failing test, then the fix |
| 🟢 Small | **Total** | 2 h | 0 h (0 of 1 steps recorded) | 0.25 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-017.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-017-T01: PR #251 recorded; PR #253 the queue job's failing test, then the fix. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="b-018"></a>[🐞 B-018](#top)

**README lists every pack and names no outdated version**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0.25 h | — | — | 🤖 | — | — |

💻 **→** Next: B-018-T01 — README lists every pack and names no outdated version (Implemented; verification pending).

| | |
|---|---|
| **Issue** | README.md opens with version 0.11.0 (package.json: 0.13.0) and project-harness 4.8.0, calls six packs 1.0.0 although two are 2.1.0, gives cad-3d 10 cases (it has 18), and misses the aero-design and search-memory packs. docs/areas.json describes finished packs as to come and names an archived roadmap. |
| **Reproduce** | Read README.md beside the code, npm and the step records on origin/main (2026-12-23); compare with docs/test-index.md and examples/*.json. |
| **Check** | README links CHANGELOG.md, the pack index and .harness.json instead of numbers and describes every pack in docs/test-index.md; the packs scope in docs/areas.json matches, words only. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-018-t01"></a>B-018-T01 — README lists every pack and names no outdated version | — | 0 h | 0.25 h | Implemented; verification pending | packs | PR #257 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.25 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-018.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-018-T01: PR #257 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="b-021"></a>[🐞 B-021](#top)

**The project pack guide names a tag form and a waiting feature that are out of date**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-021-T01 — Correct the tag form, the tools check and the pin in the project pack guide (Ready).

| | |
|---|---|
| **Issue** | docs/guides/project-packs.md tells a project to tag `v0.1.0`, while NERV, the consumer, accepts only a tag naming the pack and its version (`grover-v1-1.3.0`, nerv:F-120-T11). It says `validate --tools` comes once F-033 lands; F-033 landed on 2026-12-14 and is in 0.12.0. Its example pins 0.11.1, which lacks it. On 2026-12-23 none of five project packs is checked with `--tools`. |
| **Reproduce** | Read sections 1, 4 and 6 of the guide. |
| **Check** | The guide shows the `<pack id>-<pack version>` tag, gives `--tools` as available from 0.12.0 with how to make the snapshot, and its pin example is a release that has it. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-021-t01"></a>B-021-T01 — Correct the tag form, the tools check and the pin in the project pack guide | — | 0 h | 0.5 h | Ready | packs | PR #260 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-021.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-021-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-039"></a>[✨ F-039](#top)

**aero-design-v1: fixed-wing and solar UAV design calculations**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟣 Blocked | ◻️ P3 | 🟡 Medium | 1.75 h | — | [F-036-T09](#f-036-t09), [F-037-T07](#f-037-t07) | 🤖 | — | — |

💻 **→** Next: F-039-T05 — Night run of the aero pack on local models (Planned).

| | |
|---|---|
| **Issue** | No pack measures whether a model can do the physics of a small autonomous fixed-wing aircraft, including solar ones: sizing ratios, stability and energy balance. The owner wants to use local models for that design work, so wrong numbers must be caught. |
| **Reproduce** | The index has no case that grades a numeric engineering calculation against a reference within a tolerance. |
| **Check** | A design decision, a deterministic reference calculator and grader (answers as structured JSON numbers, each within a stated tolerance), and examples/aero-design-v1.json: wing area, span, aspect ratio, mean aerodynamic chord and wing loading; stall and cruise speed from a lift coefficient; Reynolds number; centre of gravity, neutral point and static margin; horizontal and vertical tail volume coefficients; drag polar, required power and thrust-to-weight; battery endurance and range; solar energy balance (panel area and efficiency, irradiance by latitude and season, MPPT and storage for the night); plus wing rib and spar geometry cases reusing the cad-3d grader; a night run recorded and an owner review of realism. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-039-t05"></a>F-039-T05 — Night run of the aero pack on local models | 1 h | 0 h | 1 h | Planned | — | [F-036-T09](#f-036-t09), [F-037-T07](#f-037-t07), [F-039-T06](#f-039-t06) | packs | 🤖 | PR #139 plan; PR #231 owner answers 2026-12-21; PR #236 night of 2026-12-22, four models; PR #247 closing sweep 2026-12-22; PR #254 starting and timing the night moved here |
| 🟢 Small | <a id="f-039-t06"></a>F-039-T06 — Results summary: which model to trust for which calculation | 0.75 h | 0 h | 0.75 h | Planned | [F-039-T05](#f-039-t05) | — | packs | ⏳ 🤖 | PR #139 plan |
| 🟡 Medium | **Total** | 6.25 h (5 of 6 steps) | 0 h (0 of 6 steps recorded) | 1.75 h | 4 of 6 completed | | | | | |

<details><summary>Done steps (4)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-039-t01"></a>F-039-T01 — Design: case families, reference formulas and tolerances | 1 h | 0 h | Completed | PR #139 plan; PR #148 aero-design.md design |
| — | <a id="f-039-t02"></a>F-039-T02 — Reference calculator and numeric grader with fixtures | 2 h | 0 h | Completed | PR #139 plan; PR #148 numeric tolerance grader and aero calculator |
| — | <a id="f-039-t03"></a>F-039-T03 — Cases: about twelve numeric and three geometry cases | 1.5 h | 0 h | Completed | PR #139 plan; PR #148 aero-design-v1 pack and NACA rib cases |
| — | <a id="f-039-t04"></a>F-039-T04 — Owner review of the case set's realism | — | 0 h | Completed | PR #139 plan; PR #231 owner answers 2026-12-21 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-039.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-039-T01: PR #139 plan; PR #148 aero-design.md design · F-039-T02: PR #139 plan; PR #148 numeric tolerance grader and aero calculator · F-039-T03: PR #139 plan; PR #148 aero-design-v1 pack and NACA rib cases · F-039-T04: PR #139 plan; PR #231 owner answers 2026-12-21 · F-039-T05: PR #139 plan; PR #231 owner answers 2026-12-21; PR #236 night of 2026-12-22, four models; PR #247 closing sweep 2026-12-22; PR #254 starting and timing the night moved here · F-039-T06: PR #139 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-036"></a>[✨ F-036](#top)

**Night-run planner and runner**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.75 h owner | [F-039-T05](#f-039-t05) | — | — | ⏳ 🧑‍🔧 | ⏳ 🤔 |

💻 **→** Next: F-036-T09 — Owner approves a first real night plan and reviews the morning report (Planned).

| | |
|---|---|
| **Issue** | Overnight runs on the owner's Mac (M3 Pro, 36 GB; Ollama gemma4:26b, gemma4:12b, qwen3-coder:30b, devstral-small-2:24b, qwen2.5-coder:14b; ComfyUI image runs) are queued by hand-written shell scripts: a campaign, then a planner pack, then an image campaign, then extra packs, each waiting for the previous one and skipping if it would not end before 07:00. Found on the first such night: profiles missing from the checkout, no duration estimates, hand-chained waits. Gauntlet has the ledger (what is stale or never run) and per-case `durationMs`, but nothing turns them into a queue. Owner request 2026-11-26 in the consumer session: "maybe useful to suggest, planning for nights run". Consumer: 𖣂 nerv runs its campaigns through `tools/gauntlet.mjs` and would call these commands from its own scheduler; coordinator:F-020 (process freeze) is a reference only, and this is a feature record with no new rule, procedure or check. |
| **Reproduce** | `gauntlet --help` has no command that proposes a run order for a time window; a night is queued with ad hoc shell. |
| **Check** | `gauntlet night-plan` proposes, from the ledger, saved timing history and `limits-night.json`, an ordered sequential queue that ends before the window end (default 01:00-07:00) with owner priorities (for example Italian coverage) applied, names a missing profile, pack or limits file before showing it, and runs nothing; a runner executes only an approved plan, one stage at a time, with an end-time guard and model unloading between stages, writes one report per stage and never touches the ledger; a morning summary lists what ran, what was skipped and the exact `gauntlet ledger` commands to merge reviewed reports; a test across planner, runner and summary on fake runtimes and a fake clock passes; the owner has approved and reviewed one real night. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-036-t09"></a>F-036-T09 — Owner approves a first real night plan and reviews the morning report | 0.5 h | 0 h | 0 h agent + 0.5 h owner | Planned | [F-039-T05](#f-039-t05) | [F-036-T10](#f-036-t10) | runner-and-tools | ⏳ 🧑‍🔧 | PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #247 closing sweep 2026-12-22; PR #248 launcher (B-016); PR #254 waits for the night run |
| 🟢 Small | <a id="f-036-t10"></a>F-036-T10 — Owner: keep one night runner, Gauntlet's or NERV's | 0 h | 0 h | 0 h agent + 0.25 h owner | Planned | [F-036-T09](#f-036-t09) | — | runner-and-tools | ⏳ 🤔 | PR #260 recorded |
| 🟢 Small | **Total** | 8.5 h | 0 h (0 of 10 steps recorded) | 0.75 h owner | 8 of 10 completed | | | | | |

<details><summary>Done steps (8)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-036-t01"></a>F-036-T01 — Design: night-plan format, inputs and the 07:00 guard | 0.75 h | 0 h | Completed | PR #133 night lessons; PR #147 implemented and verified |
| — | <a id="f-036-t02"></a>F-036-T02 — Duration history: per pack and model estimates from saved reports (failing test first) | 1 h | 0 h | Completed | PR #147 implemented and verified |
| — | <a id="f-036-t03"></a>F-036-T03 — Candidates: stale and never-run pack x model pairs with owner priorities (failing test first) | 1 h | 0 h | Completed | PR #147 implemented and verified |
| — | <a id="f-036-t04"></a>F-036-T04 — Planner: fit an ordered queue to a time window (failing test first) | 1.25 h | 0 h | Completed | PR #147 implemented and verified |
| — | <a id="f-036-t05"></a>F-036-T05 — night-plan command: print the proposed queue for the owner to approve | 0.75 h | 0 h | Completed | PR #147 implemented and verified |
| — | <a id="f-036-t06"></a>F-036-T06 — Night runner: execute an approved plan sequentially with the end-time guard (failing test first) | 1.5 h | 0 h | Completed | PR #133 night lessons; PR #147 implemented and verified |
| — | <a id="f-036-t07"></a>F-036-T07 — Morning summary: what ran, what was skipped, what to review | 0.75 h | 0 h | Completed | PR #147 implemented and verified |
| — | <a id="f-036-t08"></a>F-036-T08 — Join test and guide: plan, run and summarise on fake runtimes | 1 h | 0 h | Completed | PR #147 implemented and verified |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-036.md) · [Notes](work/notes/F-036/)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-036-T01: PR #133 night lessons; PR #147 implemented and verified · F-036-T02: PR #147 implemented and verified · F-036-T03: PR #147 implemented and verified · F-036-T04: PR #147 implemented and verified · F-036-T05: PR #147 implemented and verified · F-036-T06: PR #133 night lessons; PR #147 implemented and verified · F-036-T07: PR #147 implemented and verified · F-036-T08: PR #147 implemented and verified · F-036-T09: PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #247 closing sweep 2026-12-22; PR #248 launcher (B-016); PR #254 waits for the night run · F-036-T10: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-089"></a>[✨ F-089](#top)

**A PR that changes only records skips the heavy CI steps**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 1 h | [F-090-T01](#f-090-t01), `project-harness:F-164-T01` | — | 🤖 | — | — |

💻 **→** Next: F-089-T01 — A PR that changes only records skips the heavy CI steps (Implemented; verification pending).

| | |
|---|---|
| **Issue** | CI runs every step on every PR (1.4 min, 1 job, median of eight runs on 2026-12-22), also when only records changed: the verification planner is off here. Owner 2026-12-22 in chat, about running only the tests a change needs: "shouldnt have been already ??", then "on on all". |
| **Reproduce** | Open a PR that changes only docs/work/**: every test step runs. |
| **Check** | A records-only PR skips the heavy steps, says so in the job summary and still reports every check under its own name; any other change, a train, a push to main and a failed plan run everything. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-089-t01"></a>F-089-T01 — A PR that changes only records skips the heavy CI steps | — | 0 h | 1 h | Implemented; verification pending | `project-harness:F-164-T01`, [F-090-T01](#f-090-t01) | — | maintenance | PR #246 recorded; PR #256 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 1 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-089.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-089-T01: PR #246 recorded; PR #256 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-092"></a>[✨ F-092](#top)

**Agents read one section of PROTOCOL.md, not the whole page**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-092-T01 — Add the section list and the area note (Ready).

| | |
|---|---|
| **Issue** | docs/PROTOCOL.md is 58,000 characters, about 14,500 tokens: five times what AGENTS.md costs, and 49 commits touched it between 2026-11-22 and 2026-12-23. It has 26 headings but no list of them, and no rule says to read only the section a change needs. |
| **Reproduce** | wc -c docs/PROTOCOL.md; docs/agents/areas.md names no way to read it. |
| **Check** | The page opens with a list of its sections; the Protocol area note says to read the list and the section concerned. No contract text is removed and every anchor stays valid. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-092-t01"></a>F-092-T01 — Add the section list and the area note | — | 0 h | 0.5 h | Ready | runner-and-tools | PR #260 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-092.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-092-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-037"></a>[✨ F-037](#top)

**cad-3d: small-drone component cases with exact dimensions**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2.25 h agent + 0.5 h owner | [F-039-T05](#f-039-t05), `blueprints:F-001-T10` | — | 🤖 | — | — |

💻 **→** Next: F-037-T03 — Night run of the drone-part cases on local models (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The cad-3d pack has four generic parts (L-bracket, spacer, flanged bushing, tray). The owner prints components for small multirotor and fixed-wing drones, where a part is only useful if hole patterns, diameters and angles are exact; no case measures that. |
| **Reproduce** | `examples/cad-3d-v1.json` has no case with a mounting pattern (for example 30.5 x 30.5 mm, M3) or a tilt angle. |
| **Check** | About eight new cad-3d cases (regression and holdout), about half with Italian prompts: flight-controller stack plates and spacers (30.5 and 20 mm patterns), a motor mount (16 x 16 and 19 x 19 mm, M2/M3), a camera mount tilted at a stated angle, an antenna tube holder, a battery strap plate with slots; the grader checks hole centres and diameters, angles, outer size, a closed solid and a minimum wall, proven by fixtures; a night run on local models is recorded; the owner prints and fits the two best parts. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-037-t03"></a>F-037-T03 — Night run of the drone-part cases on local models | 0.75 h | 0 h | 0.75 h | Implemented; verification pending | — | [F-037-T04](#f-037-t04), [F-037-T06](#f-037-t06) | packs | PR #139 plan; PR #197 drone-part run on four local models; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #231 owner answers 2026-12-21; PR #247 closing sweep 2026-12-22 |
| 🟢 Small | <a id="f-037-t04"></a>F-037-T04 — Owner print check of the two best generated parts | — | 0 h | 0.5 h owner | Planned | [F-037-T03](#f-037-t03) | — | packs | PR #139 plan; PR #198 swap assumption |
| 🟢 Small | <a id="f-037-t06"></a>F-037-T06 — Evaluate whether the owner's printed AOS 5 STLs are useful as references for the drone-part cases | — | 0 h | 0.5 h | Planned | [F-037-T03](#f-037-t03), `blueprints:F-001-T10` | — | packs | PR #198 recorded; PR #208 queue GBP: still blocked; PR #222 recorded |
| 🟢 Small | <a id="f-037-t07"></a>F-037-T07 — Full-pack night run of the cad-3d pack on local models, for the ledger | 1 h | 0 h | 1 h | Planned | [F-039-T05](#f-039-t05) | — | packs | PR #231 recorded from the owner's answer; PR #247 closing sweep 2026-12-22; PR #254 after F-039-T05; planned until Docker is up |
| 🟡 Medium | **Total** | 4.25 h (4 of 7 steps) | 0 h (0 of 7 steps recorded) | 2.25 h agent + 0.5 h owner | 3 of 7 completed | | | | |

<details><summary>Done steps (3)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-037-t01"></a>F-037-T01 — Design: drone-part case list, tolerances and Italian prompts | 0.5 h | 0 h | Completed | PR #139 plan; PR #148 cad-3d drone-part design |
| — | <a id="f-037-t02"></a>F-037-T02 — Cases and grader checks for hole patterns, diameters and angles | 2 h | 0 h | Completed | PR #139 plan; PR #148 cad-3d v1.1 drone cases and geometric grader |
| — | <a id="f-037-t05"></a>F-037-T05 — Rerun gemma4:12b on the drone-part cases without the 2,048-token truncation | — | 0 h | Completed | PR #197 opened by the F-037-T03 run; PR #202 implemented; awaiting CI; PR #221 closing sweep 2026-12-16 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-037.md) · [Notes](work/notes/F-037/)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-037-T01: PR #139 plan; PR #148 cad-3d drone-part design · F-037-T02: PR #139 plan; PR #148 cad-3d v1.1 drone cases and geometric grader · F-037-T03: PR #139 plan; PR #197 drone-part run on four local models; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #231 owner answers 2026-12-21; PR #247 closing sweep 2026-12-22 · F-037-T04: PR #139 plan; PR #198 swap assumption · F-037-T05: PR #197 opened by the F-037-T03 run; PR #202 implemented; awaiting CI; PR #221 closing sweep 2026-12-16 · F-037-T06: PR #198 recorded; PR #208 queue GBP: still blocked; PR #222 recorded · F-037-T07: PR #231 recorded from the owner's answer; PR #247 closing sweep 2026-12-22; PR #254 after F-039-T05; planned until Docker is up. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-091"></a>[✨ F-091](#top)

**A project's own pack can carry its own images**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-091-T01 — Failing test first: a pack outside the repository reads images from its own folder (Planned).

| | |
|---|---|
| **Issue** | docs/decisions/vision-pack.md says a consumer adds its own image cases in its own repository, but the code allows only paths under vision-v1/images/ and reads them from Gauntlet's own examples folder. Only Gauntlet's pack can ask about an image. nerv:F-142-T06 plans such cases; that work is parked, so this is not urgent. |
| **Reproduce** | Copy one case of examples/vision-v1.json into another pack and name its image my-project-v1/images/label.png: validatePack refuses it with "Invalid message image" (src/index.ts:464, src/runtimes.ts:208). |
| **Check** | A pack outside this repository names images beside itself and runs them; an absolute path, .., a link, a changed hash or an oversized file is still refused before any model call; the vision pack's case hashes do not change. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-091-t01"></a>F-091-T01 — Failing test first: a pack outside the repository reads images from its own folder | — | 0 h | 2 h | Planned | runner-and-tools | PR #260 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 2 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-091.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-091-T01: PR #260 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-040"></a>[✨ F-040](#top)

**Model-candidate scout command (`gauntlet scout`)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.25 h owner | — | — | — | — | 🤔 |

🧑 **→** Next: [🤔](evaluations/2026-12-21-scout-mac-36gb.md) F-040-T04 — Owner: pick which scout proposals get a profile and a night run (Planned).

| | |
|---|---|
| **Issue** | New or updated open-weight models appear regularly on the Ollama library and Hugging Face (owner 2026-12-02: *"search for new model candidates, like inkling 2 mini (Ternary Bonsai?)"*). Today there is no command that lists new or updated candidates that fit the owner's machines (memory, licence) and are not yet in the ledger, so scouting is done ad hoc. |
| **Reproduce** | `bin/gauntlet.mjs` has no `scout` subcommand; `src/` has no read-only model-candidate discovery or machine/licence/ledger filter. |
| **Check** | A `gauntlet scout` command (command only, no new procedure) that queries the Ollama library and Hugging Face (read-only metadata only, never downloads or runs models), filters candidates by declared machine profile memory budget, open-weight licence allow-list, recency and existing ledger/profiles, and outputs a structured JSON or Markdown proposal list with size, licence, release date, fitting machines and source links. Proven by unit and CLI contract tests with offline fixtures; owner runs it once (`F-040-T03`). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-040-t04"></a>F-040-T04 — Owner: pick which scout proposals get a profile and a night run | — | 0 h | 0 h agent + 0.25 h owner | Planned | runner-and-tools | [🤔](evaluations/2026-12-21-scout-mac-36gb.md) | PR #227 owner-step triage; PR #229 ownerLink to the proposal list |
| 🟢 Small | **Total** | 2.75 h (3 of 4 steps) | 0.75 h (1 of 4 steps recorded) | 0.25 h owner | 3 of 4 completed | | | |

<details><summary>Done steps (3)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-040-t01"></a>F-040-T01 — Scout library: Ollama and Hugging Face metadata parsers, machine/licence/ledger filters | 1.5 h | 0 h | Completed | PR #150 scout library and tests |
| — | <a id="f-040-t02"></a>F-040-T02 — CLI command &#96;gauntlet scout&#96; and protocol documentation | 1 h | 0 h | Completed | PR #150 gauntlet scout CLI command and docs |
| — | <a id="f-040-t03"></a>F-040-T03 — Run &#96;gauntlet scout&#96; for the owner's machines and record the proposed candidates | 0.25 h | 0.75 h (stated) | Completed | PR #227 owner-step triage; PR #228 lane triage 2026-12-21: set ready; PR #229 live scout run recorded; B-014 and B-015 opened |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-040.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-040-T01: PR #150 scout library and tests · F-040-T02: PR #150 gauntlet scout CLI command and docs · F-040-T03: PR #227 owner-step triage; PR #228 lane triage 2026-12-21: set ready; PR #229 live scout run recorded; B-014 and B-015 opened · F-040-T04: PR #227 owner-step triage; PR #229 ownerLink to the proposal list. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-02 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-038"></a>[✨ F-038](#top)

**mesh-generation-v1: image and text to 3D mesh pack**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟣 Blocked | ◻️ P3 | 🟡 Medium | 1.25 h agent + 0.5 h owner | — | — | 🤖 | — | — |

💻 **→** Next: F-038-T02 — Agent: install the chosen image-to-3D generator and run one example (Ready).

| | |
|---|---|
| **Issue** | No pack measures image-to-3D or text-to-3D generators (for example TRELLIS.2 or Hunyuan3D 2.1 running locally through ComfyUI). The owner wants game and web assets (avatars, props) and organic printable shapes (for example a drone canopy); quality today is judged by eye only. |
| **Reproduce** | The index maps no case to mesh generation; F-021 covers 2D images only. |
| **Check** | A recorded design decision (runtime, generators, grader), then a runner and grader as decided and examples/mesh-generation-v1.json: valid glTF/GLB with a texture, a closed mesh where the case asks for printing, triangle count and file size within a stated web/game budget, silhouette agreement with the input image from the same view, size after scaling, and the F-021 vision judge for appearance; text-to-3D as text-to-image then image-to-3D; a night run recorded and an owner visual review. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-038-t02"></a>F-038-T02 — Agent: install the chosen image-to-3D generator and run one example | 0.5 h | 0 h | 0.5 h | Ready | — | [F-038-T05](#f-038-t05) | packs | 🤖 | PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #240 DINOv3 access: convnext accepted, vitl16 open; PR #254 the wait made readable (hold) |
| 🟢 Small | <a id="f-038-t05"></a>F-038-T05 — Night run of the mesh pack | 0.75 h | 0 h | 0.75 h | Planned | [F-038-T02](#f-038-t02) | [F-038-T06](#f-038-t06) | packs | ⏳ 🤖 | PR #139 plan |
| 🟢 Small | <a id="f-038-t06"></a>F-038-T06 — Owner visual review of generated meshes | — | 0 h | 0.5 h owner | Planned | [F-038-T05](#f-038-t05) | — | packs | ⏳ 🤖 | PR #139 plan |
| 🟡 Medium | **Total** | 7.75 h (6 of 8 steps) | 0 h (0 of 8 steps recorded) | 1.25 h agent + 0.5 h owner | 5 of 8 completed | | | | | |

<details><summary>Done steps (5)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-038-t01"></a>F-038-T01 — Design: runtime, generators and mesh grader | 1 h | 0 h | Completed | PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval; PR #211 decision recorded |
| — | <a id="f-038-t03"></a>F-038-T03 — Runner and deterministic mesh grader with fixtures | 2.5 h | 0 h | Completed | PR #139 plan; PR #211 queue GA2: runner and deterministic grader; PR #220 derived closing 2026-12-16 |
| — | <a id="f-038-t04"></a>F-038-T04 — Cases: avatars, props and printable organic shapes | 1 h | 0 h | Completed | PR #139 plan; PR #211 queue GA2: cases; PR #220 derived closing 2026-12-16 |
| — | <a id="f-038-t07"></a>F-038-T07 — Owner approves the mesh-generation option and the D+V grader | — | 0 h | Completed | PR #171 added at the 13.1.1 reconcile from the record's Decision cue |
| — | <a id="f-038-t08"></a>F-038-T08 — Appearance judge (V): render views and reuse the F-021 judge | 2 h | 0 h | Completed | PR #211 follow-up recorded; PR #217 queue GA3: appearance judge; PR #220 derived closing 2026-12-16 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-038.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-038-T01: PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval; PR #211 decision recorded · F-038-T02: PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #240 DINOv3 access: convnext accepted, vitl16 open; PR #254 the wait made readable (hold) · F-038-T03: PR #139 plan; PR #211 queue GA2: runner and deterministic grader; PR #220 derived closing 2026-12-16 · F-038-T04: PR #139 plan; PR #211 queue GA2: cases; PR #220 derived closing 2026-12-16 · F-038-T05: PR #139 plan · F-038-T06: PR #139 plan · F-038-T07: PR #171 added at the 13.1.1 reconcile from the record's Decision cue · F-038-T08: PR #211 follow-up recorded; PR #217 queue GA3: appearance judge; PR #220 derived closing 2026-12-16. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### <a id="f-041"></a>[✨ F-041](#top)

**Evaluate FreeHand, a minimal agent harness, against Claude Code**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟣 Blocked | ◻️ P3 | 🟡 Medium | 3.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-041-T02 — Isolate FreeHand for the evaluation: a throwaway container that reaches only the local model (Planned).

| | |
|---|---|
| **Issue** | Owner 2026-12-09 in a 𖣂 NERV session, on [FreeHand](https://microsoft.github.io/FreeHand/) (Microsoft Research, MIT, alpha, December 2026): "Gauntlet evaluation ok". FreeHand gives a model one bash tool, a prompt of about 200 words and control of its own context; its paper ([arXiv 2612.02442](https://arxiv.org/abs/2612.02442)) reports that it beats first-party harnesses with frontier models but not with weaker ones. No Gauntlet run compares harnesses today, only models. |
| **Reproduce** | The Gauntlet ledger has no entry that runs the same case under two harnesses. |
| **Check** | F-041-T01: the same 3 to 5 Gauntlet cases run under FreeHand and Claude Code, with one hosted and one local model, in disposable folders; results in the ledger and a short report in docs/ that also says what EvalOpt and SkillOpt offer Gauntlet's judging and 🦺 Harness skills (proposals only). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-041-t02"></a>F-041-T02 — Isolate FreeHand for the evaluation: a throwaway container that reaches only the local model | 1.5 h | 0 h | 1.5 h | Planned | — | [F-041-T01](#f-041-t01) | runner-and-tools | PR #236 recorded; PR #254 the wait made readable (hold) |
| 🟡 Medium | <a id="f-041-t01"></a>F-041-T01 — Evaluate FreeHand against Claude Code on Gauntlet cases, and read EvalOpt and SkillOpt | 2 h | 0 h | 2 h | Planned | [F-041-T02](#f-041-t02) | — | runner-and-tools | PR #165 recorded; PR #205 queue G: reading part; runs pending; PR #231 owner answers 2026-12-21; PR #236 isolation first: F-041-T02 |
| 🟡 Medium | **Total** | 3.5 h | 0 h (0 of 2 steps recorded) | 3.5 h | 0 of 2 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-041.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-041-T01: PR #165 recorded; PR #205 queue G: reading part; runs pending; PR #231 owner answers 2026-12-21; PR #236 isolation first: F-041-T02 · F-041-T02: PR #236 recorded; PR #254 the wait made readable (hold). — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---


## Other changes

Earlier reconciliations and release notes (PR #1 – v8.5.0) are archived in [Reconciliation log](archive/reconciliation-2026.md#archived-other-changes-moved-from-backlogmd-on-2026-11-13).

## How to use this file

| Status | Requirements | Next statuses and conditions | Priority cue |
|---|---|---|---|
| **🔴 Open** | Reproducible bug or agreed capability; scope and next action recorded. | - **Investigate** if cause/scope is uncertain<br>- **Implemented** when code is complete<br>- **Blocked** if a named dependency prevents progress<br>- **Closed** if cancelled/superseded, with reason. | Coloured |
| **🟠 Investigate** | Report and unanswered question recorded; next diagnostic identified. | - **Open** when scope/cause is established<br>- **Implemented** when fixed<br>- **Blocked** if evidence/dependency is unavailable<br>- **Closed** if duplicate/not reproducible after documented investigation, with reason. | Coloured |
| **🟡 Implemented** | Code exists; required verification remains pending. | - **Verified** when all acceptance checks pass (automated ones: the merged PR's green CI run)<br>- Open or Investigate if a check fails<br>- **Blocked** if a required check cannot proceed. | Coloured |
| **🟢 Verified** | All acceptance checks passed; date, method and evidence recorded, including human/device checks when required. | - **Closed** when no action remains and resolution is recorded<br>- **Open** or **Investigate** if new evidence invalidates verification. Do not leave completed items here indefinitely. | Coloured |
| **🟣 Blocked** | Specific blocker, affected work/check and resume condition recorded. | - Return to **Open**, **Investigate** or **Implemented** when unblocked<br>- **Verified** only after all checks pass<br>- **Closed** if cancelled/superseded, with reason. | Grey ◻️ |
| **🔵 Closed** | Resolution recorded and item archived. | - **Open** or **Investigate** if reopened by new evidence<br>Retain ID, original Opened date and historical closure record. | Grey ◻️ |

Follow [Backlog rules](BACKLOG-RULES.md) for updating records, reconciling PR/CI evidence, stale-state review, closure/archiving, human dependencies and table validation. Preserve stable IDs and existing user edits.

Each item shows its ID and title, a summary table (status with its colour, priority, effort size; with source-owned records also remaining time, Depends on, Unlocks and Procedures and Decisions, 🧑 where the record or one of its ready steps waits on that kind of human action), the human or next action, and Issue / Reproduce / Check. Expand the closed details for next actions, estimate rationale, PR history, dates and verification. Effort, from the remaining agent hours (owner time apart): 🟢 Small ≤1 h · 🟡 Medium ≤4 h · 🔴 Large ≤8 h · 🟣 Very large more; work still estimated in days: 🟢 Small ≤1 day · 🟡 Medium 2–3 days · 🔴 Large ≥4 days. Status and verification evidence describe progress; effort is an estimate of work still required. A `---` line ends every item.

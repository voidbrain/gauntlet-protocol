# Gauntlet Protocol backlog

Current work ledger, reviewed 23 December 2026 against main `c2f5608`. Closing sweep #259, records only: PRs #253, #254 and #256–#258 merged on green CI. Closed B-015, B-017, B-018 and F-090. The derived-closing PR #255's three steps were already closed by #254.
[Areas](areas.json) · [Rules](BACKLOG-RULES.md) · [Archive](archive/README.md) · [Reading the records](#how-to-use-this-file).

<!-- totals:start -->
**Remaining effort:** 18.25 h agent + 2.25 h owner across 25 open steps of 9 features and 5 other records. 0.75 h of actual effort recorded on 1 step. Generated from the task files.
<!-- totals:end -->

## Work items

Bugs (B-) and features (F-) in one list, most urgent first.

### <a id="b-022"></a>[🐞 B-022](#top)

**A busy machine makes a finished stage count as changed and stops the night**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔺 P1 | 🟡 Medium | 1.75 h | — | — | 🤖 | — | — |

💻 **→** Next: B-022-T01 — Failing test first: a server process that cannot be read in time is asked again, not taken as changed (Implemented; verification pending).

| | |
|---|---|
| **Issue** | After a run, src/evidence.ts looks up the server's process again (serverProcessAsync in src/telemetry.ts: lsof, then ps, each at most 500 ms). When a call takes longer, the answer is null, which differs from the first look, so the report is marked sourceStable false. night-run then ends the night with "The pack, profile or evaluator changed during the stage", although nothing changed. Seen on 2026-12-23 with a load near 55: over four runs of a night-run test, 5 of 16 looks at a live server came back empty, and one of them ended a good stage with that reason. (The later failures of that test had another cause, a deleted file it read; #261 fixed that.) A second way to the same result: a run whose time ended in the middle of a case left 1 ms for the look, so it always came back empty. #261 fixes that one (F-093-T02): the look has a time limit of its own. |
| **Reproduce** | Run test/night-join.test.ts (B-019, B-020) on a machine with a load above 50, or make lsof answer after more than 500 ms: the second stage is failed with that reason. |
| **Check** | A look that times out is repeated within a fixed bound; only a process that was read and differs counts as changed, and a process that stays unreadable is named as such. The reason names what differed. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-022-t01"></a>B-022-T01 — Failing test first: a server process that cannot be read in time is asked again, not taken as changed | — | 0 h | 1 h | Implemented; verification pending | — | [B-022-T02](#b-022-t02), [B-022-T03](#b-022-t03) | runner-and-tools | PR #261 With F-093-T02: the night tests failed on it under load |
| 🟢 Small | <a id="b-022-t02"></a>B-022-T02 — Failing test first: a resumed run keeps that the model server was not known | — | 0 h | 0.5 h | Implemented; verification pending | [B-022-T01](#b-022-t01) | — | runner-and-tools | PR #262 recorded; PR #280 built |
| 🟢 Small | <a id="b-022-t03"></a>B-022-T03 — The changelog of the next release says that readers need it for reports with serverUnread | — | 0 h | 0.25 h | Planned | [B-022-T01](#b-022-t01) | — | runner-and-tools | PR #262 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 3 steps recorded) | 1.75 h | 0 of 3 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-022.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-022-T01: PR #261 With F-093-T02: the night tests failed on it under load · B-022-T02: PR #262 recorded; PR #280 built · B-022-T03: PR #262 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="b-019"></a>[🐞 B-019](#top)

**A night run stops at the first model that gets one answer wrong**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 1 h | — | [B-020-T01](#b-020-t01) | 🤖 | — | — |

💻 **→** Next: B-019-T01 — Failing test first: a stage with wrong answers does not stop the night (Implemented; verification pending).

| | |
|---|---|
| **Issue** | runNightPlan (src/night-runner.ts) counts a stage as failed unless every case passed, and `gauntlet run` exits 1 on any wrong answer; every later stage is then skipped. A wrong answer is a result, not a broken stage. In NERV's ledger (2026-12-20) 43 of 68 pack and model pairs have a failed case, so a night of several models would mostly measure the first. Tests missed it: their only failed stage is a crash with no report. |
| **Reproduce** | No model needed: give runNightPlan an approved four-stage plan, a fake clock and runtime, and an executeStage that writes a complete report with 3 of 8 cases passed and returns exit code 1. Stage 1 is failed, stages 2 to 4 are skipped with "Stopped after failed stage" (2026-12-23, c2f5608). |
| **Check** | A night with several models runs every planned stage although some answers are wrong or one case timed out; a crash, or a missing or invalid report, still stops it. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-019-t01"></a>B-019-T01 — Failing test first: a stage with wrong answers does not stop the night | — | 0 h | 1 h | Implemented; verification pending | — | [B-020-T01](#b-020-t01) | runner-and-tools | PR #260 recorded; PR #261 recorded |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 1 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-019.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-019-T01: PR #260 recorded; PR #261 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-095"></a>[✨ F-095](#top)

**Owner: the merge settings of main, as in the other projects**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 0 h | — | — | — | — | — |

💻 **→** Next: all steps closed; verify and close the record.

| | |
|---|---|
| **Issue** | The repository settings of main differ from most of the sibling projects: GitHub shows no rule and no required check for it (audit of 2026-12-28, finding G3). So the check that must pass before a merge holds here by the working rules alone. Settings are the owner's to change. |
| **Reproduce** | gh api repos/voidbrain/gauntlet-protocol/rules/branches/main gives an empty list |
| **Check** | The owner has chosen, and the choice is noted here: - A, recommended: as in the sibling projects. A merge to main needs a pull request and a passed CI check, also for admins; main cannot be deleted or rewritten. The landing queue already works that way there. - B: leave it as it is; the working rules in AGENTS.md alone hold the check. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Who | PRs |
|---|---|---|---|---|---|:---:|---|
| — | **Total** | — | 0 h (0 of 1 steps recorded) | 0 h | 1 of 1 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-095-t01"></a>F-095-T01 — Owner: choose the merge settings of main | — | 0 h | Completed | PR #265 recorded; PR #278 closed |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-095.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-095-T01: PR #265 recorded; PR #278 closed. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

### <a id="b-020"></a>[🐞 B-020](#top)

**A night run repeats cases the plan left out as already run**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟡 Medium | 1.5 h | [B-019-T01](#b-019-t01) | — | 🤖 | — | — |

💻 **→** Next: B-020-T01 — Failing test first: night-run executes only the cases its plan names (Implemented; verification pending).

| | |
|---|---|
| **Issue** | night-plan picks and times only the cases the ledger lacks, but night-run starts `gauntlet run` without `--pending`, so the whole pack runs again. The plan for 2026-12-22 had 8 and 12 pending cad-3d cases for two models; the run would have done 18 each, 36 instead of 20. The time estimate is short by the same amount, so the end-time guard is wrong too. |
| **Reproduce** | Compare `pendingCases` and `estimate.cases` of a stage in a night plan with the arguments bin/gauntlet.mjs gives its child in night-run: no `--pending` and no `--ledger`. |
| **Check** | night-run executes exactly the cases its plan names; the others are `not-run` / `skipped-current`, as in `run --pending`; the report still validates for the ledger, and the ledger is only read. A test covers plan, runner and report together. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="b-020-t01"></a>B-020-T01 — Failing test first: night-run executes only the cases its plan names | — | 0 h | 1.5 h | Implemented; verification pending | [B-019-T01](#b-019-t01) | — | runner-and-tools | PR #260 recorded; PR #261 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 1.5 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-020.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-020-T01: PR #260 recorded; PR #261 recorded. — |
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
| 🟡 Implemented | 🔶 P2 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-093-T02 — Failing test first: a run goes on after a timed-out or cut-off reply (Implemented; verification pending).

| | |
|---|---|
| **Issue** | When one model case ends in an error (time limit, cut-off reply), every later model case of that run is not run, because the tokens it used are unknown (B-007-T03, kept as intended on 2026-12-06). On 2026-11-27 this lost 9 cad-3d cases after one cut-off reply and, in two more packs, 5 cases each after a slow first case (the time limits were raised since). B-007 named the alternative and left it to the owner: count the failed case at the most it could have used and go on. |
| **Reproduce** | docs/PROTOCOL.md, "Inputs and execution": `Prior model execution has unverified consumption`; src/index.ts, `known = false`. |
| **Check** | The owner's choice is recorded. If it is to go on: the failed case is charged its full reserved reply, the token ceiling still holds, a changed model or runtime still stops the run, and the report stays incomplete with unknown usage, so it can qualify nothing. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟡 Medium | <a id="f-093-t02"></a>F-093-T02 — Failing test first: a run goes on after a timed-out or cut-off reply | — | 0 h | 2 h | Implemented; verification pending | runner-and-tools | 🤖 | PR #261 recorded |
| 🟡 Medium | **Total** | 0 h (1 of 2 steps) | 0 h (0 of 2 steps recorded) | 2 h | 1 of 2 completed | | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-093-t01"></a>F-093-T01 — Owner: choose whether a run goes on after one timed-out case | 0 h | 0 h | Completed | PR #260 recorded |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-093.md) · [Notes](work/notes/F-093/)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-093-T01: PR #260 recorded · F-093-T02: PR #261 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="b-021"></a>[🐞 B-021](#top)

**The project pack guide names a tag form and a waiting feature that are out of date**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0 h | — | — | — | — | — |

💻 **→** Next: all steps closed; verify and close the record.

| | |
|---|---|
| **Issue** | docs/guides/project-packs.md tells a project to tag `v0.1.0`, while NERV, the consumer, accepts only a tag naming the pack and its version (`grover-v1-1.3.0`, nerv:F-120-T11). It says `validate --tools` comes once F-033 lands; F-033 landed on 2026-12-14 and is in 0.12.0. Its example pins 0.11.1, which lacks it. On 2026-12-23 none of five project packs is checked with `--tools`. |
| **Reproduce** | Read sections 1, 4 and 6 of the guide. |
| **Check** | The guide shows the `<pack id>-<pack version>` tag, gives `--tools` as available from 0.12.0 with how to make the snapshot, and its pin example is a release that has it. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | PRs |
|---|---|---|---|---|---|---|
| — | **Total** | — | 0 h (0 of 2 steps recorded) | 0 h | 2 of 2 completed | |

<details><summary>Done steps (2)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="b-021-t01"></a>B-021-T01 — Correct the tag form, the tools check and the pin in the project pack guide | — | 0 h | Completed | PR #260 recorded; PR #261 recorded; PR #263 derived closing 2026-12-24 |
| — | <a id="b-021-t02"></a>B-021-T02 — AGENTS.md says format:check covers the whole repository | — | 0 h | Completed | PR #261 recorded; PR #263 derived closing 2026-12-24 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-021.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-021-T01: PR #260 recorded; PR #261 recorded; PR #263 derived closing 2026-12-24 · B-021-T02: PR #261 recorded; PR #263 derived closing 2026-12-24. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="b-023"></a>[🐞 B-023](#top)

**An image file is read whole before its size limit is checked**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-023-T01 — Failing test first, then look at the image's size before reading it (Implemented; verification pending).

| | |
|---|---|
| **Issue** | imageMessages (src/runtimes.ts) reads the whole file into memory and hashes it, and only then checks the limit of 512 KiB. The result is right, an error and no model call, but a very large file named by a pack takes the memory of its size first. Until F-091-T01 (PR #264) only this package's own pictures could be named; after it a project's pack names its own files, so the case becomes possible. |
| **Reproduce** | Probe of the audit of 2026-12-28 (finding G1) on df6fd0ec (PR #264): an empty-content file of 1.5 GB named as a pack's image gives Image hash mismatch after 0.8 s and 1.5 GB of memory. The order is the same on 5c646a3. |
| **Check** | A file above 512 KiB is refused from its size, before it is read, with the reason Image is not a bounded PNG; a failing test first; the other refusals keep their reasons |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-023-t01"></a>B-023-T01 — Failing test first, then look at the image's size before reading it | — | 0 h | 0.5 h | Implemented; verification pending | runner-and-tools | PR #265 recorded; PR #266 opened by NERV from coding/b-023-t01-1591d072 |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-023.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-023-T01: PR #265 recorded; PR #266 opened by NERV from coding/b-023-t01-1591d072. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

### <a id="b-024"></a>[🐞 B-024](#top)

**Reading an Ollama model page takes time that grows with the square of its links**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-024-T01 — Failing test first, then compare the tags in one pass or read a bounded number of them (Implemented; verification pending).

| | |
|---|---|
| **Issue** | parseOllamaModelHtml (src/scout.ts) compares every tag with every other tag to leave out builds of the same model. The comment above ollamaTagSizes says that a hostile page stays linear (B-011), and that is true of the link pass, not of this comparison. A real page has some tens of tags; only a broken or hostile answer within the 2 MiB limit is slow, and the time limit of a request does not cover it. |
| **Reproduce** | Probe of the audit of 2026-12-28 (finding G2) on 5c646a3: pages with 2,000, 10,000 and 40,000 different tags (0.07, 0.36 and 1.5 MB) take 0.03, 0.6 and 8.9 s. |
| **Check** | A page of 2 MiB is read within 0.5 s and gives the same tags as before on the fixture page; a failing test first |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-024-t01"></a>B-024-T01 — Failing test first, then compare the tags in one pass or read a bounded number of them | — | 0 h | 0.5 h | Implemented; verification pending | runner-and-tools | PR #265 recorded; PR #267 opened by NERV from coding/b-024-t01-41083eb3 |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-024.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-024-T01: PR #265 recorded; PR #267 opened by NERV from coding/b-024-t01-41083eb3. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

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

### <a id="f-091"></a>[✨ F-091](#top)

**A project's own pack can carry its own images**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.25 h agent + 0.25 h owner | — | — | 🤖 | — | ⏳ 🤔 |

💻 **→** Next: F-091-T01 — Failing test first: a pack outside the repository reads images from its own folder (Implemented; verification pending).

| | |
|---|---|
| **Issue** | docs/decisions/vision-pack.md says a consumer adds its own image cases in its own repository, but the code allows only paths under vision-v1/images/ and reads them from Gauntlet's own examples folder. Only Gauntlet's pack can ask about an image. nerv:F-142-T06 plans such cases; that work is parked, so this is not urgent. |
| **Reproduce** | Copy one case of examples/vision-v1.json into another pack and name its image my-project-v1/images/label.png: validatePack refuses it with "Invalid message image" (src/index.ts:464, src/runtimes.ts:208). |
| **Check** | A pack outside this repository names images beside itself and runs them; an absolute path, .., a link, a changed hash or an oversized file is still refused before any model call; the vision pack's case hashes do not change. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-091-t01"></a>F-091-T01 — Failing test first: a pack outside the repository reads images from its own folder | 2 h | 0 h | 0.25 h | Implemented; verification pending | — | [F-091-T02](#f-091-t02) | runner-and-tools | 🤖 | PR #260 recorded; PR #264 implemented |
| 🟢 Small | <a id="f-091-t02"></a>F-091-T02 — Owner: review docs/decisions/vision-pack.md | — | 0 h | 0 h agent + 0.25 h owner | Planned | [F-091-T01](#f-091-t01) | — | runner-and-tools | ⏳ 🤔 | PR #264 recorded |
| 🟢 Small | **Total** | 2 h (1 of 2 steps) | 0 h (0 of 2 steps recorded) | 0.25 h agent + 0.25 h owner | 0 of 2 completed | | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-091.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-091-T01: PR #260 recorded; PR #264 implemented · F-091-T02: PR #264 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### <a id="f-092"></a>[✨ F-092](#top)

**Agents read one section of PROTOCOL.md, not the whole page**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0 h | — | — | — | — | — |

💻 **→** Next: all steps closed; verify and close the record.

| | |
|---|---|
| **Issue** | docs/PROTOCOL.md is 58,000 characters, about 14,500 tokens: five times what AGENTS.md costs, and 49 commits touched it between 2026-11-22 and 2026-12-23. It has 26 headings but no list of them, and no rule says to read only the section a change needs. |
| **Reproduce** | wc -c docs/PROTOCOL.md; docs/agents/areas.md names no way to read it. |
| **Check** | The page opens with a list of its sections; the Protocol area note says to read the list and the section concerned. No contract text is removed and every anchor stays valid. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | PRs |
|---|---|---|---|---|---|---|
| — | **Total** | — | 0 h (0 of 1 steps recorded) | 0 h | 1 of 1 completed | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-092-t01"></a>F-092-T01 — Add the section list and the area note | — | 0 h | Completed | PR #260 recorded; PR #261 recorded; PR #263 derived closing 2026-12-24 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-092.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-092-T01: PR #260 recorded; PR #261 recorded; PR #263 derived closing 2026-12-24. — |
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
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2.25 h agent + 0.5 h owner | [F-039-T05](#f-039-t05) | — | 🤖 | — | — |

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
| 🟢 Small | <a id="f-037-t06"></a>F-037-T06 — Evaluate whether the owner's printed AOS 5 STLs are useful as references for the drone-part cases | — | 0 h | 0.5 h | Planned | [F-037-T03](#f-037-t03) | — | packs | PR #198 recorded; PR #208 queue GBP: still blocked; PR #222 recorded |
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

### <a id="f-094"></a>[✨ F-094](#top)

**Reconcile Harness 14.16.0**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-094-T01 — Reconcile Harness 14.14.0 to 14.16.0 and do the skills review that is due (Planned).

| | |
|---|---|
| **Issue** | check:freshness on 2026-12-28: the project is on Harness 14.14.0, the template on 14.16.0; it lists the copied files to take over and AGENTS.md to reconcile by hand. The skills review is also past its interval (2026-11-24, limit 30 days). |
| **Reproduce** | npm run check:freshness |
| **Check** | check:freshness names no harness release and no review that is due; CI passes |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-094-t01"></a>F-094-T01 — Reconcile Harness 14.14.0 to 14.16.0 and do the skills review that is due | — | 0 h | 2 h | Planned | maintenance | PR #265 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 2 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-094.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-094-T01: PR #265 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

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
| 🟢 Small | <a id="f-038-t02"></a>F-038-T02 — Agent: install the chosen image-to-3D generator and run one example | 0.5 h | 0 h | 0.5 h | Ready | — | [F-038-T05](#f-038-t05) | packs | 🤖 | PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #240 DINOv3 access: convnext accepted, vitl16 open; PR #254 the wait made readable (hold); PR #279 recorded |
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
| PR / evidence | Steps: F-038-T01: PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval; PR #211 decision recorded · F-038-T02: PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21; PR #236 night plan 2026-12-22 / F-038-T02 owner prerequisite; PR #240 DINOv3 access: convnext accepted, vitl16 open; PR #254 the wait made readable (hold); PR #279 recorded · F-038-T03: PR #139 plan; PR #211 queue GA2: runner and deterministic grader; PR #220 derived closing 2026-12-16 · F-038-T04: PR #139 plan; PR #211 queue GA2: cases; PR #220 derived closing 2026-12-16 · F-038-T05: PR #139 plan · F-038-T06: PR #139 plan · F-038-T07: PR #171 added at the 13.1.1 reconcile from the record's Decision cue · F-038-T08: PR #211 follow-up recorded; PR #217 queue GA3: appearance judge; PR #220 derived closing 2026-12-16. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-12-30 |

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

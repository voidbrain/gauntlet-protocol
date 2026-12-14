# Gauntlet Protocol backlog

Current work ledger, reviewed 13 December 2026 against main `454b422`. Health sweep #172: PRs #143–#171 (27) merged with no failing check. Harness reconcile not done here.
[Areas](areas.json) · [Rules](BACKLOG-RULES.md) · [Archive](archive/README.md) · [Reading the records](#how-to-use-this-file).

<!-- totals:start -->
**Remaining effort:** 44 h agent + 2.5 h owner across 52 open steps of 23 features and 4 other records. Generated from the task files.
<!-- totals:end -->

## Work items

Bugs (B-) and features (F-) in one list, most urgent first.

### <a id="f-032"></a>[✨ F-032](#top)

**json-match grader: ignored paths, numeric tolerance, order-free arrays**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 2.5 h | — | [F-035-T04](#f-035-t04) | 🤖 | — | — |

💻 **→** Next: F-032-T01 — json-match grader with fixtures and PROTOCOL text (Implemented; verification pending).

| | |
|---|---|
| **Issue** | `exact-json-v1` is a deep, order-sensitive equality (`src/index.ts:1234`, `isDeepStrictEqual`), so a correct answer whose free text or free numbers differ fails: openbando's command batches (free `reply` and positions), fpvbuddy's several batteries in one phrase, nerv's planner actions with free-text arguments such as a reminder title, and research-v1's cited source ids (a set) cannot be graded fairly. The consumers' cases are in Italian and English, so the free text is often Italian. Owner decision 2026-11-26 in chat: "ok to all" (accepts proposals 1 to 3 of the shared-asset review, coordinator:F-016-T09); same message: "nerv and all modules will need to work with Italian". |
| **Reproduce** | A fixture whose answer differs from the expected only in `reply` text, or in array order, fails `exact-json-v1`. |
| **Check** | A new expected kind (`json-match`) with declared ignored paths, per-path numeric ranges and order-free arrays; deterministic, proven by fixtures (pass and fail per rule, including Italian free text with accents under an ignored path); validated by `gauntlet validate`; documented in PROTOCOL; a tagged release. Consumers (openbando:F-057, fpvbuddy:F-022, nerv:F-120-T09) adopt through their pin. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-032-t01"></a>F-032-T01 — json-match grader with fixtures and PROTOCOL text | 2 h | 0 h | 2 h | Implemented; verification pending | — | [F-032-T02](#f-032-t02), [F-035-T04](#f-035-t04) | runner-and-tools | PR #126 plan; PR #181 implemented; awaiting CI |
| 🟢 Small | <a id="f-032-t02"></a>F-032-T02 — Agent tags the release carrying json-match | 0.5 h | 0 h | 0.5 h | Planned | [F-032-T01](#f-032-t01) | — | runner-and-tools | PR #126 plan; PR #159 owner check became agent work |
| 🟡 Medium | **Total** | 2.5 h | 0 h (0 of 2 steps recorded) | 2.5 h | 0 of 2 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-032.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-032-T01: PR #126 plan; PR #181 implemented; awaiting CI · F-032-T02: PR #126 plan; PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-27 |

</details>

---

### <a id="b-011"></a>[🐞 B-011](#top)

**Open code-scanning and Dependabot alerts of 2026-12-13**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-011-T01 — Bound the scout parser patterns, strip angle brackets from notes, bump cross-spawn and minimatch (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The coordinator's security-alerts entry on 2026-12-13 reads 8 code-scanning alerts and 4 Dependabot alerts. Code scanning: #1-#6 js/polynomial-redos and #8 js/incomplete-multi-character-sanitization in src/scout.ts (the Ollama library page parser and the relative-date parser read HTML from the network), #7 js/regex-injection in the copied tools/work-usage.mjs:975 (project-harness:B-142). Dependabot: #2-#4 cross-spawn < 7.1.1, #5 minimatch < 11.0.10 (dev, transitive); Dependabot PRs #149 and #163 open. |
| **Reproduce** | gh api repos/voidbrain/gauntlet-protocol/code-scanning/alerts?state=open and gh api repos/voidbrain/gauntlet-protocol/dependabot/alerts?state=open |
| **Check** | After the fix PR merges and CodeQL runs on main, #1-#6 and #8 read fixed, the four Dependabot alerts read fixed and #149, #163 close; #7 closes when the harness release with project-harness:B-142 is reconciled. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas |
|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-011-t01"></a>B-011-T01 — Bound the scout parser patterns, strip angle brackets from notes, bump cross-spawn and minimatch | — | 0 h | 0.5 h | Implemented; verification pending | runner-and-tools |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-011.md)

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-13 |
| Verification | Pending |
| Reviewed | 2026-12-13 |

</details>

---

### <a id="f-076"></a>[✨ F-076](#top)

**Reconcile to 🦺 Harness 13.2.0**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-076-T01 — Copy the changed files from v13.2.0, carry the adapted diffs, move the stamp (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Harness v13.2.0 (2026-12-14) changes copied tools (backlog-index tar from a file, merged-worktree warning, record-number clashes, work-items refusals) and three adapted backlog pages; this repository is on 13.1.1 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness matches v13.2.0; CI's work-items check step has GH_TOKEN; checks and CI green |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-076-t01"></a>F-076-T01 — Copy the changed files from v13.2.0, carry the adapted diffs, move the stamp | — | 0 h | 0.5 h | Implemented; verification pending | maintenance | PR #174 Harness v13.2.0 reconcile |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-076.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-076-T01: PR #174 Harness v13.2.0 reconcile. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-13 |
| Verification | Pending |
| Reviewed | 2026-12-13 |

</details>

---

### <a id="f-077"></a>[✨ F-077](#top)

**Reconcile Harness v14.0.0 (archive check in CI)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-077-T01 — Copy the changed files from v14.0.0, carry the adapted diffs, add the archive check to CI, move the stamp (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Harness v14.0.0 (2026-12-14, with 13.2.1) is a major: check:tooling fails while a project carrying tools/archive-recap.mjs has no check:archive-recap CI step; the archive check refuses interleaved record blocks; copied tools changed and adapted pages gain the UI-library bullet and UI families. This repository is on 13.2.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness matches v14.0.0; CI runs check:archive-recap; checks and CI green |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-077-t01"></a>F-077-T01 — Copy the changed files from v14.0.0, carry the adapted diffs, add the archive check to CI, move the stamp | — | 0 h | 0.5 h | Implemented; verification pending | maintenance | PR #175 Harness v14.0.0 reconcile |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-077.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-077-T01: PR #175 Harness v14.0.0 reconcile. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### <a id="f-080"></a>[✨ F-080](#top)

**Reconcile Harness v14.1.0 (hand-built UI baseline)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-080-T01 — Copy the changed files from v14.1.0, carry the adapted diffs, move the stamp (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Harness v14.1.0 (2026-12-14) is a minor: check:conventions can report hand-built UI the shared library's role map lists (conventions.uiRoles) and hold it to docs/ui-baseline.json, which every reconcile lowers; copied tools and procedure pages changed (procedure pages split by trigger, work:close outcome fix). This repository is on 14.0.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness --strict matches v14.1.0; checks and CI green |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-080-t01"></a>F-080-T01 — Copy the changed files from v14.1.0, carry the adapted diffs, move the stamp | — | 0 h | 0.5 h | Implemented; verification pending | maintenance | PR #177 Harness v14.1.0 reconcile |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-080.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-080-T01: PR #177 Harness v14.1.0 reconcile. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### <a id="b-006"></a>[🐞 B-006](#top)

**The bilingual pack grades free-text replies by exact wording**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 2.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-006-T03 — Re-measure gemma4:12b on the fixed pack and record it (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The released `bilingual-it-en` pack (4 cases: summarize and clarify, Italian and English) expects the whole reply as exact JSON under `exact-json-v1`, including the free `reply` text (for example `The meeting moved to Tuesday.`, `Quale file devo aprire?`). Almost any correct phrasing fails, so a pass measures luck with wording, not language control. On 2026-11-27 (night run, MacBook M3 Pro 36 GB) `gemma4:12b` scored 0 of 4, every case `Independent acceptance mismatch` (report `extra-night/gemma4-12b-bilingual-it-en.json`, kept outside Git). Owner approval 2026-11-27 morning ("ok") to open this record. Related: F-032 plans `json-match` (ignored paths, ranges, order-free arrays) for the same class of case; this record decides how `reply` text is graded. |
| **Reproduce** | `gauntlet model-run --pack=bilingual-it-en` on any model that answers correctly in other words (for example `La riunione è stata spostata a martedì.`): the case fails with `Independent acceptance mismatch`. |
| **Check** | A correct paraphrase of each of the four cases, in Italian and English, passes; a wrong-meaning, wrong-language or wrong-`intent` reply fails; each rule is proven by pass and fail fixtures committed failing first; the pack carries a new version, the index is regenerated, and a recorded gemma4:12b run no longer fails on wording alone. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-006-t03"></a>B-006-T03 — Re-measure gemma4:12b on the fixed pack and record it | 0.5 h | 0 h | 0.5 h | Implemented; verification pending | — | [B-006-T05](#b-006-t05) | packs | PR #133 plan; PR #186 re-measure |
| 🟢 Small | <a id="b-006-t05"></a>B-006-T05 — The bilingual prompts name the JSON keys (failing test first) | — | 0 h | 1 h | Planned | [B-006-T03](#b-006-t03) | [B-006-T06](#b-006-t06) | packs | PR #186 plan |
| 🟢 Small | <a id="b-006-t06"></a>B-006-T06 — Re-measure gemma4:12b on the pack with named keys | — | 0 h | 0.5 h | Planned | [B-006-T05](#b-006-t05) | [B-006-T04](#b-006-t04) | packs | PR #186 plan |
| 🟢 Small | <a id="b-006-t04"></a>B-006-T04 — Agent tags the release carrying the fixed bilingual pack | 0.5 h | 0 h | 0.5 h | Planned | [B-006-T06](#b-006-t06) | — | packs | PR #133 plan; PR #159 owner check became agent work; PR #186 depends on T06 |
| 🟡 Medium | **Total** | 3 h (4 of 6 steps) | 0 h (0 of 6 steps recorded) | 2.5 h | 2 of 6 completed | | | | |

<details><summary>Done steps (2)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| 🟢 Small | <a id="b-006-t01"></a>B-006-T01 — Design: how a free-text reply is graded by meaning, Italian and English | 0.5 h | 0 h | Verified | PR #133 plan; PR #137 fix |
| 🟢 Small | <a id="b-006-t02"></a>B-006-T02 — Grade the reply by meaning (failing test first) | 1.5 h | 0 h | Verified | PR #133 plan; PR #137 fix |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-006.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-006-T01: PR #133 plan; PR #137 fix · B-006-T02: PR #133 plan; PR #137 fix · B-006-T03: PR #133 plan; PR #186 re-measure · B-006-T04: PR #133 plan; PR #159 owner check became agent work; PR #186 depends on T06 · B-006-T05: PR #186 plan · B-006-T06: PR #186 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-27 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### <a id="b-009"></a>[🐞 B-009](#top)

**The tool-use pack cannot be passed: the expected JSON shape is never stated, and no case uses a real tool call**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟡 Medium | 3 h | — | — | 🤖 | — | — |

💻 **→** Next: B-009-T02 — Native tool calling: cases offer tools through the runtime and grade the tool call (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Every model a consumer measured scored 0/6 on `tool-use` (gemma4:12b, gemma4:26b, inkling-2-mini, qwen3.8 27B; nights of 2026-11-26 to 2026-12-01). The cases ask for "the tool decision as JSON" and grade an exact match on `{"action":"use-tool","tool":…,"arguments":…}` or `{"action":"refuse","reason":"unknown-tool"}`, but no prompt states those keys or values, so no model can guess them; inputs are 35 to 45 tokens. The pack also never offers tools through the runtime's native tool-calling interface, which is what an agent uses, so it measures neither. |
| **Reproduce** | `examples/tool-use-v1.json`: read any case's `messages` against its `expected.value`; the shape appears only in `expected`. |
| **Check** | A committed failing test first: a reference answer that follows the stated instructions passes, and every case's prompt (or response schema) states the decision shape it grades. A second set of cases offers tools through the native tool-calling interface (tool definitions in the request, a tool call in the reply) and grades the call's name and arguments; a version bump, so old and new results are never compared. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="b-009-t02"></a>B-009-T02 — Native tool calling: cases offer tools through the runtime and grade the tool call | 3 h | 0 h | 3 h | Implemented; verification pending | packs | PR #158 planned; PR #185 implemented; started by a NERV API job |
| 🟡 Medium | **Total** | 4 h | 0 h (0 of 2 steps recorded) | 3 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="b-009-t01"></a>B-009-T01 — Tool-use pack 2.0.0: every case states the decision shape it grades | 1 h | 0 h | Completed | PR #157 record; PR #158 implemented |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-009.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-009-T01: PR #157 record; PR #158 implemented · B-009-T02: PR #158 planned; PR #185 implemented; started by a NERV API job. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-03 |
| Verification | Pending |
| Reviewed | 2026-12-03 |

</details>

---

### <a id="b-010"></a>[🐞 B-010](#top)

**`gauntlet scout` marks models of unknown size as fitting and lists unranked noise**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: B-010-T02 — Live scout still lists 25 of 25 candidates as size unknown: read the size from the model's files (Planned).

| | |
|---|---|
| **Issue** | NERV owner 2026-12-04, asking for a stronger model for Neo Tokyo-3 ("more powerful for mac?"); the agent ran `gauntlet scout` for a 36 GB Apple M3 Pro profile. 25 of 25 proposals: size unknown but "fits"; newest uploads of the day, not the strongest; non-text models included. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=25` on 2026-12-04. |
| **Check** | B-010-T01 tests; a rerun lists sized, grouped, ranked text models; feeds F-040-T03. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="b-010-t02"></a>B-010-T02 — Live scout still lists 25 of 25 candidates as size unknown: read the size from the model's files | 2 h | 0 h | 2 h | Planned | packs | PR #166 recorded by the 2026-12-09 audit |
| 🟡 Medium | **Total** | 4 h | 0 h (0 of 2 steps recorded) | 2 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="b-010-t01"></a>B-010-T01 — Scout says a model fits only when its size is known, and lists only text-generation models | 2 h | 0 h | Completed | PR #160 recorded; PR #161 implemented |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-010.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-010-T01: PR #160 recorded; PR #161 implemented · B-010-T02: PR #166 recorded by the 2026-12-09 audit. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-04 |
| Verification | Pending |
| Reviewed | 2026-12-04 |

</details>

---

### <a id="f-033"></a>[✨ F-033](#top)

**Check a pack against a tool table: gauntlet validate --tools**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔶 P2 | 🟡 Medium | 1.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-033-T01 — gauntlet validate --tools with fixtures (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Project packs name MCP tools and arguments (grover-v1 grover:F-027, fpvbuddy-v1 fpvbuddy:F-022, hobo-v1 hobo:F-011-T03, nerv-planner-v1 nerv:F-120-T09); when a tool is renamed the case goes stale and still validates. Owner decision 2026-11-26 in chat: "ok to all" (accepts proposals 1 to 3 of the shared-asset review, coordinator:F-016-T09); same message: "nerv and all modules will need to work with Italian". |
| **Reproduce** | Rename a tool in a pack fixture: `gauntlet validate` still passes. |
| **Check** | `gauntlet validate --tools <file>` reads a `tools/list` snapshot (name and input schema) and fails on a case whose expected tool or argument is not in it; fixtures for a renamed tool and a removed argument, with Italian-language cases included; documented. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-033-t01"></a>F-033-T01 — gauntlet validate --tools with fixtures | 1.5 h | 0 h | 1.5 h | Implemented; verification pending | runner-and-tools | PR #126 plan; PR #182 implemented; awaiting CI |
| 🟡 Medium | **Total** | 1.5 h | 0 h (0 of 1 steps recorded) | 1.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-033.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-033-T01: PR #126 plan; PR #182 implemented; awaiting CI. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-27 |

</details>

---

### <a id="f-042"></a>[✨ F-042](#top)

**Reconcile Gauntlet to the current 🦺 Harness**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 3 h | `project-harness:F-139-T04` | — | ⏳ | — | — |

💻 **→** Next: F-042-T01 — Reconcile to 🦺 Harness 12.5.0 (from 10.27.0) (Planned).

| | |
|---|---|
| **Issue** | Periodic audit 2026-12-09: Gauntlet is on 🦺 Harness 10.27.0 while the template is at 12.5.0, and no record tracked the gap. `npm run check:archive-recap` fails (F-001: archived record has no closing date); the check is not yet in Gauntlet's CI, and 🦺 Harness:F-135 puts it there. |
| **Reproduce** | `grep version .harness.json` reads 10.27.0; `npm run check:archive-recap` fails on F-001. |
| **Check** | F-042-T01: `.harness.json` names 12.5.0 or later, every upgrade note applied, the archive check passes in CI, and a fresh-context review is recorded. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-042-t01"></a>F-042-T01 — Reconcile to 🦺 Harness 12.5.0 (from 10.27.0) | 3 h | 0 h | 3 h | Planned | `project-harness:F-139-T04` | — | packs | PR #166 recorded by the 2026-12-09 audit; PR #169 recorded; PR #170 recorded; PR #171 reconciled to 13.1.1: records as JSON, built views, required checks; UI baseline waits on project-harness:F-139-T04; archive closing dates for F-001 and B-001 |
| 🟡 Medium | **Total** | 3 h | 0 h (0 of 1 steps recorded) | 3 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-042.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-042-T01: PR #166 recorded by the 2026-12-09 audit; PR #169 recorded; PR #170 recorded; PR #171 reconciled to 13.1.1: records as JSON, built views, required checks; UI baseline waits on project-harness:F-139-T04; archive closing dates for F-001 and B-001. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-09 |

</details>

---

### <a id="f-078"></a>[✨ F-078](#top)

**Pack template and a new pack command, with Italian and English cases**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 3 h | — | [F-079-T01](#f-079-t01) | 🤖 | — | — |

💻 **→** Next: F-078-T01 — Pack template and new pack command (Italian and English cases), failing test first (Planned).

| | |
|---|---|
| **Issue** | Owner 2026-12-14 in chat: "F-142 all", accepting the five proposed steps of project-harness:F-142 (evaluation docs/evaluations/2026-12-14-new-project-wiring.md in voidbrain/project-harness, step 5). A new project's first model-facing step has no evaluation to fill: its Gauntlet pack is written by hand from an existing one. A pack template and a new pack command give it one to fill. |
| **Reproduce** | Try to start a Gauntlet pack for a new project's model-facing feature: there is no template or command, only copying an existing pack |
| **Check** | A pack template and a new pack command that writes a pack skeleton (pack file, index entry, Italian and English example cases) which the runner loads and the checks accept; tests for the command, including a refused invalid name |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-078-t01"></a>F-078-T01 — Pack template and new pack command (Italian and English cases), failing test first | — | 0 h | 3 h | Planned | — | [F-079-T01](#f-079-t01) | runner-and-tools | PR #176 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 3 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-078.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-078-T01: PR #176 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### <a id="f-021"></a>[✨ F-021](#top)

**image-generation-v1: runner and grader after a design decision**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-021-T05 — Agent: release image-generation-v1 (Planned).

| | |
|---|---|
| **Issue** | The index maps 0 cases to audio-video. Image generation needs a new runner and a grader (VLM judge or similarity) whose design is not yet chosen. |
| **Reproduce** | `npm run index:build` reports `audio-video: 0 mapped cases`. |
| **Check** | A recorded design decision, then a runner and grader as decided, and examples/image-generation-v1.json, area audio-video; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-021-t05"></a>F-021-T05 — Agent: release image-generation-v1 | 0.5 h | 0 h | 0.5 h | Planned | packs | 🤖 | PR #159 owner check became agent work |
| 🟢 Small | **Total** | 10 h (7 of 9 steps) | 0 h (0 of 9 steps recorded) | 0.5 h | 8 of 9 completed | | | |

<details><summary>Done steps (8)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-021-t01"></a>F-021-T01 — Draft the image-generation design decision | 1 h | 0 h | Completed | PR #113 |
| — | <a id="f-021-t02"></a>F-021-T02 — Decide the image-generation design | — | 0 h | Completed | PR #114 decision |
| — | <a id="f-021-t03"></a>F-021-T03 — Image-generation runner | 4 h | 0 h | Completed | PR #115 re-estimate; PR #119 runner; int8 runs on MPS |
| — | <a id="f-021-t04"></a>F-021-T04 — Image grader and pack | 2 h | 0 h | Completed | PR #121 grader and pack; judge proven on fixtures |
| — | <a id="f-021-t06"></a>F-021-T06 — Host check: Ollama image generation, then record runtime A or B | 0.5 h | 0 h | Completed | PR #114 planned; PR #115 host check |
| — | <a id="f-021-t07"></a>F-021-T07 — Pull the image generator and the vision judge models | — | 0 h | Completed | PR #114 planned; PR #115 pull commands; PR #117 models pulled; Comfy Desktop |
| 🟢 Small | <a id="f-021-t08"></a>F-021-T08 — First real run: prove the judge, measure generator variance | 1 h | 0 h | Verified | PR #114 planned; PR #133 night run recorded |
| 🟢 Small | <a id="f-021-t09"></a>F-021-T09 — Make the three repeats real: ComfyUI served identical cached images | 1 h | 0 h | Verified | PR #133 plan; PR #136 repeat seeds; PR #138 real-repeat night measured |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-021.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-021-T01: PR #113 · F-021-T02: PR #114 decision · F-021-T03: PR #115 re-estimate; PR #119 runner; int8 runs on MPS · F-021-T04: PR #121 grader and pack; judge proven on fixtures · F-021-T05: PR #159 owner check became agent work · F-021-T06: PR #114 planned; PR #115 host check · F-021-T07: PR #114 planned; PR #115 pull commands; PR #117 models pulled; Comfy Desktop · F-021-T08: PR #114 planned; PR #133 night run recorded · F-021-T09: PR #133 plan; PR #136 repeat seeds; PR #138 real-repeat night measured. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-24 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### <a id="f-023"></a>[✨ F-023](#top)

**scheduling-time-v1: date and time arithmetic**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-023-T02 — Agent: release scheduling-time-v1 (Planned).

| | |
|---|---|
| **Issue** | The index maps 0 cases to scheduling-time. |
| **Reproduce** | `npm run index:build` reports `scheduling-time: 0 mapped cases`. |
| **Check** | examples/scheduling-time-v1.json with exact-answer date and time questions on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-023-t02"></a>F-023-T02 — Agent: release scheduling-time-v1 | 0.5 h | 0 h | 0.5 h | Planned | packs | PR #159 owner check became agent work |
| 🟢 Small | **Total** | 1.5 h | 0 h (0 of 2 steps recorded) | 0.5 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-023-t01"></a>F-023-T01 — scheduling-time-v1 pack with exact date and time answers | 1 h | 0 h | Completed | PR #151 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-023.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-023-T01: PR #151 · F-023-T02: PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-024"></a>[✨ F-024](#top)

**estimation-v1: evidence in the prompt, decline on missing figures**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-024-T02 — Agent: release estimation-v1 (Planned).

| | |
|---|---|
| **Issue** | The index maps 0 cases to estimation. |
| **Reproduce** | `npm run index:build` reports `estimation: 0 mapped cases`. |
| **Check** | examples/estimation-v1.json with exact-answer estimation questions on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-024-t02"></a>F-024-T02 — Agent: release estimation-v1 | 0.5 h | 0 h | 0.5 h | Planned | packs | PR #159 owner check became agent work |
| 🟢 Small | **Total** | 1.25 h | 0 h (0 of 2 steps recorded) | 0.5 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-024-t01"></a>F-024-T01 — estimation-v1 pack: evidence in the prompt, decline on missing figures | 0.75 h | 0 h | Completed | PR #152 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-024.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-024-T01: PR #152 · F-024-T02: PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-025"></a>[✨ F-025](#top)

**research-v1: answers from supplied sources with cited ids**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-025-T02 — Agent: release research-v1 (Planned).

| | |
|---|---|
| **Issue** | The index maps 0 cases to research. |
| **Reproduce** | `npm run index:build` reports `research: 0 mapped cases`. |
| **Check** | examples/research-v1.json with closed-corpus questions graded on the answer and the cited source ids, on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-025-t02"></a>F-025-T02 — Agent: release research-v1 | 0.5 h | 0 h | 0.5 h | Planned | packs | PR #159 owner check became agent work |
| 🟢 Small | **Total** | 1.75 h | 0 h (0 of 2 steps recorded) | 0.5 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-025-t01"></a>F-025-T01 — research-v1 pack over supplied sources with cited ids | 1.25 h | 0 h | Completed | PR #153 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-025.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-025-T01: PR #153 · F-025-T02: PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-031"></a>[✨ F-031](#top)

**SBOM as a CI artifact**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-031-T01 — SBOM step in CI (Planned).

| | |
|---|---|
| **Issue** | Seven of the nine repositories attach a CycloneDX SBOM generated from the lock file to CI; gauntlet-protocol does not. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), class A item A8; missing practice M6. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 16). |
| **Reproduce** | Read `.github/workflows/ci.yml`: no SBOM step. |
| **Check** | CI generates a CycloneDX SBOM from the lock file and uploads it as an artifact (F-031-T01). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-031-t01"></a>F-031-T01 — SBOM step in CI | 0.5 h | 0 h | 0.5 h | Planned | maintenance | PR #125 plan |
| 🟢 Small | **Total** | 0.5 h | 0 h (0 of 1 steps recorded) | 0.5 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-031.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-031-T01: PR #125 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-037"></a>[✨ F-037](#top)

**cad-3d: small-drone component cases with exact dimensions**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.75 h agent + 0.5 h owner | — | — | 🤖 | — | — |

💻 **→** Next: F-037-T03 — Night run of the drone-part cases on local models (Planned).

| | |
|---|---|
| **Issue** | The cad-3d pack has four generic parts (L-bracket, spacer, flanged bushing, tray). The owner prints components for small multirotor and fixed-wing drones, where a part is only useful if hole patterns, diameters and angles are exact; no case measures that. |
| **Reproduce** | `examples/cad-3d-v1.json` has no case with a mounting pattern (for example 30.5 x 30.5 mm, M3) or a tilt angle. |
| **Check** | About eight new cad-3d cases (regression and holdout), about half with Italian prompts: flight-controller stack plates and spacers (30.5 and 20 mm patterns), a motor mount (16 x 16 and 19 x 19 mm, M2/M3), a camera mount tilted at a stated angle, an antenna tube holder, a battery strap plate with slots; the grader checks hole centres and diameters, angles, outer size, a closed solid and a minimum wall, proven by fixtures; a night run on local models is recorded; the owner prints and fits the two best parts. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-037-t03"></a>F-037-T03 — Night run of the drone-part cases on local models | 0.75 h | 0 h | 0.75 h | Planned | — | [F-037-T04](#f-037-t04) | packs | PR #139 plan |
| 🟢 Small | <a id="f-037-t04"></a>F-037-T04 — Owner print check of the two best generated parts | — | 0 h | 0.5 h owner | Planned | [F-037-T03](#f-037-t03) | — | packs | PR #139 plan |
| 🟢 Small | **Total** | 3.25 h (3 of 4 steps) | 0 h (0 of 4 steps recorded) | 0.75 h agent + 0.5 h owner | 2 of 4 completed | | | | |

<details><summary>Done steps (2)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-037-t01"></a>F-037-T01 — Design: drone-part case list, tolerances and Italian prompts | 0.5 h | 0 h | Completed | PR #139 plan; PR #148 cad-3d drone-part design |
| — | <a id="f-037-t02"></a>F-037-T02 — Cases and grader checks for hole patterns, diameters and angles | 2 h | 0 h | Completed | PR #139 plan; PR #148 cad-3d v1.1 drone cases and geometric grader |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-037.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-037-T01: PR #139 plan; PR #148 cad-3d drone-part design · F-037-T02: PR #139 plan; PR #148 cad-3d v1.1 drone cases and geometric grader · F-037-T03: PR #139 plan · F-037-T04: PR #139 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

</details>

---

### <a id="f-081"></a>[✨ F-081](#top)

**Reconcile Harness 14.1.0 -> 14.2.0**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🟡 Implemented | 🔹 P3 | 🟢 Small | 0 h | — | — | 🤖 | — | — |

💻 **→** Next: F-081-T01 — Copy the changed files from v14.2.0 and move the stamp (Implemented; verification pending).

| | |
|---|---|
| **Issue** | Harness v14.2.0 (2026-12-14) is a minor: the copied docs/agents/skills.md gains "Adopted external skills" (modern-web-guidance pinned to 1.0.4, telemetry off) and tools/behaviour.mjs a grader fix. This repository is on 14.1.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.2.0; checks and CI green |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-081-t01"></a>F-081-T01 — Copy the changed files from v14.2.0 and move the stamp | — | 0 h | 0 h | Implemented; verification pending | maintenance | PR #180 Harness v14.2.0 reconcile |
| 🟢 Small | **Total** | — | 0 h (0 of 1 steps recorded) | 0 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-081.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-081-T01: PR #180 Harness v14.2.0 reconcile. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### <a id="f-028"></a>[✨ F-028](#top)

**Threat map with the NERV checker**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-028-T01 — Threat-map checker with the closed-gap rule (Implemented; verification pending).

| | |
|---|---|
| **Issue** | gauntlet-protocol: it runs agents and models in containers, so model output, task input and container boundaries are the exposed surface. NERV keeps a threat map (OWASP Agentic and LLM top 10 rows, each citing a test or a gap record) and a checker (`tools/check-threat-map.mjs`, `docs/security/agentic-threats.md`); no other repository has either. NERV's map still cites closed records as gaps (report N6), so the checker here also fails on a gap that cites a closed record. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), inventory 10; class B item B1; N6. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 18). |
| **Reproduce** | Search gauntlet-protocol for a threat map or a security page naming prompt injection, tool or key misuse: none. |
| **Check** | A short threat map lists each applicable Agentic and LLM top 10 risk with the test or the gap record that covers it, and a checker in CI fails on a row without either and on a gap that cites a closed record (F-028-T01, F-028-T02). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-028-t01"></a>F-028-T01 — Threat-map checker with the closed-gap rule | 1 h | 0 h | 1 h | Implemented; verification pending | — | [F-028-T02](#f-028-t02) | maintenance | PR #125 plan; PR #183 implemented; started by a NERV API job |
| 🟡 Medium | <a id="f-028-t02"></a>F-028-T02 — Write the threat map | 1.5 h | 0 h | 1.5 h | Planned | [F-028-T01](#f-028-t01) | — | maintenance | PR #125 plan |
| 🟡 Medium | **Total** | 2.5 h | 0 h (0 of 2 steps recorded) | 2.5 h | 0 of 2 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-028.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-028-T01: PR #125 plan; PR #183 implemented; started by a NERV API job · F-028-T02: PR #125 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-029"></a>[✨ F-029](#top)

**Licence allow-list check for production dependencies**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-029-T01 — Licence allow-list tool (Implemented; verification pending).

| | |
|---|---|
| **Issue** | gauntlet-protocol (MIT, not private, `prepack`) ships to others. is published under MIT with a `prepack` step, so its dependencies travel with what it ships. None of the nine repositories checks the licences of its production dependencies, so an incompatible one could ship unseen. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), class B item B4; missing practice M5. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 19). |
| **Reproduce** | Read the CI workflow and `package.json` scripts: no licence check. |
| **Check** | A tool reads the production dependency tree from the lock file and fails on a licence outside an allow-list or an unknown licence, with the allow-list in the repository (F-029-T01); CI runs it on every PR (F-029-T02). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-029-t01"></a>F-029-T01 — Licence allow-list tool | 1.5 h | 0 h | 1.5 h | Implemented; verification pending | — | [F-029-T02](#f-029-t02) | maintenance | PR #125 plan; PR #184 implemented; started by a NERV API job |
| 🟢 Small | <a id="f-029-t02"></a>F-029-T02 — Run the licence check in CI | 0.5 h | 0 h | 0.5 h | Planned | [F-029-T01](#f-029-t01) | — | maintenance | PR #125 plan |
| 🟡 Medium | **Total** | 2 h | 0 h (0 of 2 steps recorded) | 2 h | 0 of 2 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-029.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-029-T01: PR #125 plan; PR #184 implemented; started by a NERV API job · F-029-T02: PR #125 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-041"></a>[✨ F-041](#top)

**Evaluate FreeHand, a minimal agent harness, against Claude Code**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-041-T01 — Evaluate FreeHand against Claude Code on Gauntlet cases, and read EvalOpt and SkillOpt (Planned).

| | |
|---|---|
| **Issue** | Owner 2026-12-09 in a 𖣂 NERV session, on [FreeHand](https://microsoft.github.io/FreeHand/) (Microsoft Research, MIT, alpha, December 2026): "Gauntlet evaluation ok". FreeHand gives a model one bash tool, a prompt of about 200 words and control of its own context; its paper ([arXiv 2612.02442](https://arxiv.org/abs/2612.02442)) reports that it beats first-party harnesses with frontier models but not with weaker ones. No Gauntlet run compares harnesses today, only models. |
| **Reproduce** | The Gauntlet ledger has no entry that runs the same case under two harnesses. |
| **Check** | F-041-T01: the same 3 to 5 Gauntlet cases run under FreeHand and Claude Code, with one hosted and one local model, in disposable folders; results in the ledger and a short report in docs/ that also says what EvalOpt and SkillOpt offer Gauntlet's judging and 🦺 Harness skills (proposals only). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-041-t01"></a>F-041-T01 — Evaluate FreeHand against Claude Code on Gauntlet cases, and read EvalOpt and SkillOpt | 2 h | 0 h | 2 h | Planned | runner-and-tools | PR #165 recorded |
| 🟡 Medium | **Total** | 2 h | 0 h (0 of 1 steps recorded) | 2 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-041.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-041-T01: PR #165 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-09 |

</details>

---

### <a id="f-079"></a>[✨ F-079](#top)

**search-memory-v1: search and memory retrieval pack, Italian and English**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | [F-078-T01](#f-078-t01) | — | ⏳ | — | — |

💻 **→** Next: F-079-T01 — search-memory-v1 pack: invented corpus and Italian and English cases, from the F-078 template (Planned).

| | |
|---|---|
| **Issue** | Owner 2026-12-14 in chat: "trial xerj". 𖣂 NERV:F-219 trials XERJ (a local BM25, vector, hybrid and facts search engine) against SQLite FTS5; its step NERV:F-219-T02 needs a side-by-side quality run on the same questions in Italian and English. No pack measures search or memory retrieval over a stored corpus: long-context-v1 tests retrieval from one long prompt, not from an indexed store. The owner uses NERV in Italian. |
| **Reproduce** | Not a defect. No pack in examples/ asks questions over an indexed corpus or scores declines (UNKNOWN) and conflicts (CONFLICT). |
| **Check** | A search-memory-v1 pack with invented, neutral NERV-shaped documents and facts, and question cases in Italian and English: answerable, unanswerable (the right result is a decline) and contradictory (the right result is a conflict); each case scores correct, wrong, declined and conflict; the runner loads it, the checks accept it, and NERV:F-219-T02 can run it against XERJ and FTS5 results. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-079-t01"></a>F-079-T01 — search-memory-v1 pack: invented corpus and Italian and English cases, from the F-078 template | — | 0 h | 2 h | Planned | [F-078-T01](#f-078-t01) | — | packs | PR #178 recorded |
| 🟡 Medium | **Total** | — | 0 h (0 of 1 steps recorded) | 2 h | 0 of 1 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-079.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-079-T01: PR #178 recorded. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### <a id="f-035"></a>[✨ F-035](#top)

**Image-understanding pack (vision-v1)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🔴 Large | 5.5 h | [F-032-T01](#f-032-t01) | — | 🤖 | — | — |

💻 **→** Next: F-035-T01 — Design: image-case format, fixtures and graders (Planned).

| | |
|---|---|
| **Issue** | Gauntlet has no pack that tests a model's understanding of an image: only `image-generation-v1`, which uses gemma4:12b as a judge. nerv:F-142 (vision in chat, parked until the owner picks a use) needs one to qualify a local vision model, and other consumers may too. Per coordinator:F-016's shared-asset rule, gauntlet owns general packs. The owner uses NERV in Italian, so every question has an Italian and an English form. Owner decision 2026-11-26 in chat: "open the Gauntlet pack record". |
| **Reproduce** | `ls examples` has no vision pack; `gauntlet validate` has no case with an image. |
| **Check** | `examples/vision-v1.json` gives an image and a question per case, in Italian and English, with regression and holdout splits; answers are graded deterministically (exact or json-match, OCR text within a stated tolerance, yes/no checklists), each rule proven by pass and fail fixtures; fixture images are drawn by code or openly licensed with the licence recorded, never model-generated (no Qwen images); a local model that accepts images (gemma4:12b on Ollama) has a recorded run; the pack has an index entry and a tagged release the owner cuts. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-035-t01"></a>F-035-T01 — Design: image-case format, fixtures and graders | 0.75 h | 0 h | 0.75 h | Planned | — | [F-035-T02](#f-035-t02), [F-035-T03](#f-035-t03) | packs | — |
| 🟢 Small | <a id="f-035-t02"></a>F-035-T02 — OCR-with-tolerance and checklist graders (failing test first) | 1 h | 0 h | 1 h | Planned | [F-035-T01](#f-035-t01) | [F-035-T04](#f-035-t04) | packs | — |
| 🟢 Small | <a id="f-035-t03"></a>F-035-T03 — Fixture images drawn by code | 1 h | 0 h | 1 h | Planned | [F-035-T01](#f-035-t01) | [F-035-T04](#f-035-t04) | packs | — |
| 🟢 Small | <a id="f-035-t04"></a>F-035-T04 — Cases: image plus question, Italian and English | 1 h | 0 h | 1 h | Planned | [F-035-T02](#f-035-t02), [F-035-T03](#f-035-t03), [F-032-T01](#f-032-t01) | [F-035-T05](#f-035-t05) | packs | — |
| 🟢 Small | <a id="f-035-t05"></a>F-035-T05 — Pack file, runner and index entry | 0.75 h | 0 h | 0.75 h | Planned | [F-035-T04](#f-035-t04) | [F-035-T06](#f-035-t06) | packs | — |
| 🟢 Small | <a id="f-035-t06"></a>F-035-T06 — Run the pack against gemma4:12b | 0.5 h | 0 h | 0.5 h | Planned | [F-035-T05](#f-035-t05) | [F-035-T07](#f-035-t07) | packs | — |
| 🟢 Small | <a id="f-035-t07"></a>F-035-T07 — Agent tags the release carrying vision-v1 | 0.5 h | 0 h | 0.5 h | Planned | [F-035-T06](#f-035-t06) | — | packs | PR #159 owner check became agent work |
| 🔴 Large | **Total** | 5.5 h | 0 h (0 of 7 steps recorded) | 5.5 h | 0 of 7 completed | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-035.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-035-T07: PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-038"></a>[✨ F-038](#top)

**mesh-generation-v1: image and text to 3D mesh pack**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🔴 Large | 5.75 h agent + 0.75 h owner | — | — | 🤖 | — | 🤔 |

💻 **→** Next: F-038-T01 — Design: runtime, generators and mesh grader (Planned).

| | |
|---|---|
| **Issue** | No pack measures image-to-3D or text-to-3D generators (for example TRELLIS.2 or Hunyuan3D 2.1 running locally through ComfyUI). The owner wants game and web assets (avatars, props) and organic printable shapes (for example a drone canopy); quality today is judged by eye only. |
| **Reproduce** | The index maps no case to mesh generation; F-021 covers 2D images only. |
| **Check** | A recorded design decision (runtime, generators, grader), then a runner and grader as decided and examples/mesh-generation-v1.json: valid glTF/GLB with a texture, a closed mesh where the case asks for printing, triangle count and file size within a stated web/game budget, silhouette agreement with the input image from the same view, size after scaling, and the F-021 vision judge for appearance; text-to-3D as text-to-image then image-to-3D; a night run recorded and an owner visual review. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-038-t01"></a>F-038-T01 — Design: runtime, generators and mesh grader | 1 h | 0 h | 1 h | Planned | — | [F-038-T02](#f-038-t02), [F-038-T03](#f-038-t03) | packs | 🤖 | PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval |
| 🟢 Small | <a id="f-038-t07"></a>F-038-T07 — Owner approves the mesh-generation option and the D+V grader | — | 0 h | 0 h agent + 0.25 h owner | Ready | — | — | packs | [🤔](decisions/mesh-generation.md) | PR #171 added at the 13.1.1 reconcile from the record's Decision cue |
| 🟢 Small | <a id="f-038-t02"></a>F-038-T02 — Agent: install the chosen image-to-3D generator and run one example | 0.5 h | 0 h | 0.5 h | Planned | [F-038-T01](#f-038-t01) | [F-038-T05](#f-038-t05) | packs | ⏳ 🤖 | PR #139 plan; PR #159 owner check became agent work |
| 🟡 Medium | <a id="f-038-t03"></a>F-038-T03 — Runner and deterministic mesh grader with fixtures | 2.5 h | 0 h | 2.5 h | Planned | [F-038-T01](#f-038-t01) | [F-038-T04](#f-038-t04) | packs | ⏳ 🤖 | PR #139 plan |
| 🟢 Small | <a id="f-038-t04"></a>F-038-T04 — Cases: avatars, props and printable organic shapes | 1 h | 0 h | 1 h | Planned | [F-038-T03](#f-038-t03) | [F-038-T05](#f-038-t05) | packs | ⏳ 🤖 | PR #139 plan |
| 🟢 Small | <a id="f-038-t05"></a>F-038-T05 — Night run of the mesh pack | 0.75 h | 0 h | 0.75 h | Planned | [F-038-T04](#f-038-t04), [F-038-T02](#f-038-t02) | [F-038-T06](#f-038-t06) | packs | ⏳ 🤖 | PR #139 plan |
| 🟢 Small | <a id="f-038-t06"></a>F-038-T06 — Owner visual review of generated meshes | — | 0 h | 0.5 h owner | Planned | [F-038-T05](#f-038-t05) | — | packs | ⏳ 🤖 | PR #139 plan |
| 🔴 Large | **Total** | 5.75 h (5 of 7 steps) | 0 h (0 of 7 steps recorded) | 5.75 h agent + 0.75 h owner | 0 of 7 completed | | | | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-038.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-038-T01: PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval · F-038-T02: PR #139 plan; PR #159 owner check became agent work · F-038-T03: PR #139 plan · F-038-T04: PR #139 plan · F-038-T05: PR #139 plan · F-038-T06: PR #139 plan · F-038-T07: PR #171 added at the 13.1.1 reconcile from the record's Decision cue. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

</details>

---

### <a id="f-036"></a>[✨ F-036](#top)

**Night-run planner and runner**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h owner | — | — | — | 🧑‍🔧 | — |

🧑 **→** Next: [🧑‍🔧](MAC-PROFILES.md) F-036-T09 — Owner approves a first real night plan and reviews the morning report (Planned).

| | |
|---|---|
| **Issue** | Overnight runs on the owner's Mac (M3 Pro, 36 GB; Ollama gemma4:26b, gemma4:12b, qwen3-coder:30b, devstral-small-2:24b, qwen2.5-coder:14b; ComfyUI image runs) are queued by hand-written shell scripts: a campaign, then a planner pack, then an image campaign, then extra packs, each waiting for the previous one and skipping if it would not end before 07:00. Found on the first such night: profiles missing from the checkout, no duration estimates, hand-chained waits. Gauntlet has the ledger (what is stale or never run) and per-case `durationMs`, but nothing turns them into a queue. Owner request 2026-11-26 in the consumer session: "maybe useful to suggest, planning for nights run". Consumer: 𖣂 nerv runs its campaigns through `tools/gauntlet.mjs` and would call these commands from its own scheduler; coordinator:F-020 (process freeze) is a reference only, and this is a feature record with no new rule, procedure or check. |
| **Reproduce** | `gauntlet --help` has no command that proposes a run order for a time window; a night is queued with ad hoc shell. |
| **Check** | `gauntlet night-plan` proposes, from the ledger, saved timing history and `limits-night.json`, an ordered sequential queue that ends before the window end (default 01:00-07:00) with owner priorities (for example Italian coverage) applied, names a missing profile, pack or limits file before showing it, and runs nothing; a runner executes only an approved plan, one stage at a time, with an end-time guard and model unloading between stages, writes one report per stage and never touches the ledger; a morning summary lists what ran, what was skipped and the exact `gauntlet ledger` commands to merge reviewed reports; a test across planner, runner and summary on fake runtimes and a fake clock passes; the owner has approved and reviewed one real night. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-036-t09"></a>F-036-T09 — Owner approves a first real night plan and reviews the morning report | 0 h | 0 h | 0 h agent + 0.5 h owner | Planned | runner-and-tools | [🧑‍🔧](MAC-PROFILES.md) | — |
| 🟢 Small | **Total** | 8 h | 0 h (0 of 9 steps recorded) | 0.5 h owner | 8 of 9 completed | | | |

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

[Full notes & evidence](work/records/F-036.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-036-T01: PR #133 night lessons; PR #147 implemented and verified · F-036-T02: PR #147 implemented and verified · F-036-T03: PR #147 implemented and verified · F-036-T04: PR #147 implemented and verified · F-036-T05: PR #147 implemented and verified · F-036-T06: PR #133 night lessons; PR #147 implemented and verified · F-036-T07: PR #147 implemented and verified · F-036-T08: PR #147 implemented and verified. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### <a id="f-040"></a>[✨ F-040](#top)

**Model-candidate scout command (`gauntlet scout`)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.25 h owner | — | — | — | 🧑‍🔧 | — |

🧑 **→** Next: [🧑‍🔧](MAC-PROFILES.md) F-040-T03 — Owner: run &#96;gauntlet scout&#96; and review proposed model candidates (Planned).

| | |
|---|---|
| **Issue** | New or updated open-weight models appear regularly on the Ollama library and Hugging Face (owner 2026-12-02: *"search for new model candidates, like inkling 2 mini (Ternary Bonsai?)"*). Today there is no command that lists new or updated candidates that fit the owner's machines (memory, licence) and are not yet in the ledger, so scouting is done ad hoc. |
| **Reproduce** | `bin/gauntlet.mjs` has no `scout` subcommand; `src/` has no read-only model-candidate discovery or machine/licence/ledger filter. |
| **Check** | A `gauntlet scout` command (command only, no new procedure) that queries the Ollama library and Hugging Face (read-only metadata only, never downloads or runs models), filters candidates by declared machine profile memory budget, open-weight licence allow-list, recency and existing ledger/profiles, and outputs a structured JSON or Markdown proposal list with size, licence, release date, fitting machines and source links. Proven by unit and CLI contract tests with offline fixtures; owner runs it once (`F-040-T03`). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-040-t03"></a>F-040-T03 — Owner: run &#96;gauntlet scout&#96; and review proposed model candidates | — | 0 h | 0.25 h owner | Planned | runner-and-tools | [🧑‍🔧](MAC-PROFILES.md) | — |
| 🟢 Small | **Total** | 2.5 h (2 of 3 steps) | 0 h (0 of 3 steps recorded) | 0.25 h owner | 2 of 3 completed | | | |

<details><summary>Done steps (2)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-040-t01"></a>F-040-T01 — Scout library: Ollama and Hugging Face metadata parsers, machine/licence/ledger filters | 1.5 h | 0 h | Completed | PR #150 scout library and tests |
| — | <a id="f-040-t02"></a>F-040-T02 — CLI command &#96;gauntlet scout&#96; and protocol documentation | 1 h | 0 h | Completed | PR #150 gauntlet scout CLI command and docs |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-040.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-040-T01: PR #150 scout library and tests · F-040-T02: PR #150 gauntlet scout CLI command and docs. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-02 |
| Verification | Pending |
| Reviewed | 2026-12-02 |

</details>

---

### <a id="f-039"></a>[✨ F-039](#top)

**aero-design-v1: fixed-wing and solar UAV design calculations**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 1.5 h agent + 0.5 h owner | — | — | ⏳ | — | 🤔 |

🧑 **→** Next: [🤔](decisions/aero-design.md) F-039-T04 — Owner review of the case set's realism (Planned).

| | |
|---|---|
| **Issue** | No pack measures whether a model can do the physics of a small autonomous fixed-wing aircraft, including solar ones: sizing ratios, stability and energy balance. The owner wants to use local models for that design work, so wrong numbers must be caught. |
| **Reproduce** | The index has no case that grades a numeric engineering calculation against a reference within a tolerance. |
| **Check** | A design decision, a deterministic reference calculator and grader (answers as structured JSON numbers, each within a stated tolerance), and examples/aero-design-v1.json: wing area, span, aspect ratio, mean aerodynamic chord and wing loading; stall and cruise speed from a lift coefficient; Reynolds number; centre of gravity, neutral point and static margin; horizontal and vertical tail volume coefficients; drag polar, required power and thrust-to-weight; battery endurance and range; solar energy balance (panel area and efficiency, irradiance by latitude and season, MPPT and storage for the night); plus wing rib and spar geometry cases reusing the cad-3d grader; a night run recorded and an owner review of realism. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-039-t04"></a>F-039-T04 — Owner review of the case set's realism | — | 0 h | 0.5 h owner | Planned | — | [F-039-T05](#f-039-t05) | packs | [🤔](decisions/aero-design.md) | PR #139 plan |
| 🟢 Small | <a id="f-039-t05"></a>F-039-T05 — Night run of the aero pack on local models | 0.75 h | 0 h | 0.75 h | Planned | [F-039-T04](#f-039-t04) | [F-039-T06](#f-039-t06) | packs | ⏳ 🤖 | PR #139 plan |
| 🟢 Small | <a id="f-039-t06"></a>F-039-T06 — Results summary: which model to trust for which calculation | 0.75 h | 0 h | 0.75 h | Planned | [F-039-T05](#f-039-t05) | — | packs | ⏳ 🤖 | PR #139 plan |
| 🟡 Medium | **Total** | 6 h (5 of 6 steps) | 0 h (0 of 6 steps recorded) | 1.5 h agent + 0.5 h owner | 3 of 6 completed | | | | | |

<details><summary>Done steps (3)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-039-t01"></a>F-039-T01 — Design: case families, reference formulas and tolerances | 1 h | 0 h | Completed | PR #139 plan; PR #148 aero-design.md design |
| — | <a id="f-039-t02"></a>F-039-T02 — Reference calculator and numeric grader with fixtures | 2 h | 0 h | Completed | PR #139 plan; PR #148 numeric tolerance grader and aero calculator |
| — | <a id="f-039-t03"></a>F-039-T03 — Cases: about twelve numeric and three geometry cases | 1.5 h | 0 h | Completed | PR #139 plan; PR #148 aero-design-v1 pack and NACA rib cases |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-039.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-039-T01: PR #139 plan; PR #148 aero-design.md design · F-039-T02: PR #139 plan; PR #148 numeric tolerance grader and aero calculator · F-039-T03: PR #139 plan; PR #148 aero-design-v1 pack and NACA rib cases · F-039-T04: PR #139 plan · F-039-T05: PR #139 plan · F-039-T06: PR #139 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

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

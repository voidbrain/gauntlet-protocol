# Reconciliation log 2026

Dated reconciliation entries, newest by date. The backlog header is generated from the newest `## <date> — <branch> `<sha>`` entry (harness 8.4.0); its first paragraph stays under 300 characters.

## 2026-11-25 — main `bc0c6d6`

PRs #106 to #108 merged on green CI (#106: F-018 to F-020 archived; #107: B-004, B-005; #108: release 0.11.1, published). B-004 and B-005 closed. Reconciled `project-harness v10.20.0` (committed backlog views kept).

## 2026-11-25 — main `019fba8`

PRs #88 (holdouts H1), #89 (logic-math-v1) and #90 (rubric grader) merged on green CI; F-017-T01 and F-018-T01 closed. F-015-T06 done on the owner's Mac.

## 2026-11-25 — main `c38f4a7`

[PR #87](https://github.com/voidbrain/gauntlet-protocol/pull/87) (owner decisions) and [PR #86](https://github.com/voidbrain/gauntlet-protocol/pull/86) (coding-v1 pack, out-of-process grader) merged on green CI; F-015-T01 closed. Holdout decision H1 recorded (F-015-T05 closed).

## 2026-11-24 — main `d6fd4ba`

[PR #85](https://github.com/voidbrain/gauntlet-protocol/pull/85) (Domain packs plan, F-015 to F-022) merged on green CI. Owner decisions recorded: F-015-T02 containers, F-016-T01 embedded area and arduino-cli; holdout store split to F-015-T05.

## 2026-11-24 — main `aadb60e`

[PR #84](https://github.com/voidbrain/gauntlet-protocol/pull/84) (harness 10.9.0 reconcile, closes F-014) merged on green CI. Domain packs milestone planned at the owner's request: F-015 to F-022.

## 2026-11-24 — main `fcce779`

[PR #83](https://github.com/voidbrain/gauntlet-protocol/pull/83) (harness 10.8.0, first skills review) merged on green CI; F-014 closed. Reconciled `project-harness v10.9.0`: `work:pr` names a PR in its records before it opens.

## 2026-11-24 — main `49d7d91`

[PR #82](https://github.com/voidbrain/gauntlet-protocol/pull/82) (harness 10.7.0) merged on green CI. Reconciled `project-harness v10.8.0` (procedures split into base and child files); skill discovery review on, first run F-014.

## 2026-11-24 — main `ad33d80`

[PR #81](https://github.com/voidbrain/gauntlet-protocol/pull/81) (harness 10.2.0 reconcile, maintenance-only, no record) merged on green CI. Reconciled `project-harness v10.7.0`: lean AGENTS, landing queue, `work:close`, friction in primary checkout, skills guide.

## 2026-11-22 — main `43f914c`

PRs [#78](https://github.com/voidbrain/gauntlet-protocol/pull/78)–[#80](https://github.com/voidbrain/gauntlet-protocol/pull/80) merged on green CI. Reconciled `project-harness v10.2.0` (`merge-when-green`, `work-items`, backlog & PR guides), full 8-area audit, token/architecture reviews.

## 2026-11-15 — main `4a424b8`

[PR #77](https://github.com/voidbrain/gauntlet-protocol/pull/77) (harness 8.15.0) merged on green CI. Harness 8.17.0 reconciled: `check-backlog`, `check-freshness`, `work-items`, `work-usage`, `steps`, `feature-plans`, and `0.9.1` release prep.

## 2026-11-15 — codex/harness-8.15.0 `9387e82`

PRs #56–#76 merged with green CI and closed F-011–F-013. Harness 8.15.0 reconciled: paused-time usage accounting and effective-elapsed estimates; no open steps need re-estimation. This update is [PR #77](https://github.com/voidbrain/gauntlet-protocol/pull/77).

Calibration triggered on 12 closed steps (median actual/baseline 0.5; F-012-T03 9×). With no open steps to revise, `workItems.estimation.since` moves to 2026-11-15. F-012-T03 predates pause accounting, so its old-method measured actual remains historical evidence rather than being guessed downward.

## 2026-11-14 — main `ea71bef`

Harness 8.14.3 reconciled: reconcile-draft (F-066 entry heading), rule-load (generated pages), re-estimation sentence. #54 (harness 8.14.2) merged on green CI; this update is [#55](https://github.com/voidbrain/gauntlet-protocol/pull/55).

## 2026-11-14 — main `87473b1`

Harness 8.14.2 reconciled: tools/rule-load.mjs (B-025, escaping found by CodeQL in NERV). #53 (harness 8.14.1) merged on green CI; this update is [#54](https://github.com/voidbrain/gauntlet-protocol/pull/54).

## 2026-11-14 — main `db7307a`

PRs #48–#52 (harness 8.9.0–8.12.0 reconciles) merged on green CI. Harness 8.14.1 reconciled: quiet outputs, reconcile:draft, work:next, code:map, record size budget.

No record owns #48–#52: each only reconciled the harness. Drafted with `reconcile:draft`; this reconcile is [#53](https://github.com/voidbrain/gauntlet-protocol/pull/53).

## 2026-11-13 — main `f418cd2`

PRs #46 (harness 8.8.0) and #47 (release-title rule) merged. Harness 8.9.0 reconciled: work-items copied; steps show an Agent column and ⏳ for owner steps that still wait.

## 2026-11-13 — main `ff473a4`

PRs #42, #44 and #45 (harness 8.6.0) merged; main CI 43481028115 passed. Harness 8.8.0 reconciled: work-items, check-backlog, backlog-queue and merge-when-green copied; BACKLOG-RULES gains step-level owner faces, ownerLink and step prerequisites.

## 2026-11-13 — main `b2f5e76`

PR #41 (harness 6.0.0) passed CI 43209718538. Harness 8.5.0 reconciled: ten copied files updated, AGENTS.md, BACKLOG-RULES and the ledger legend reconciled by hand, header generated from this log.

## 2026-11-13 — main `7c50b95`

PR #43 (harness 8.5.0) passed CI 43466132027. Roadmap planned: F-011 incremental runs, F-012 six packs, F-013 host-aware profiles (PR #42).

## 2026-11-13 — main `b4a8c63`

PR #44 (concise Other changes) passed CI 43479963697. Aligned to harness v8.6.0 (including v8.5.1): copied check-harness.mjs and reconcile-preview.mjs, updated CI ref and stamp to v8.6.0.

## Archived Other changes (moved from BACKLOG.md on 2026-11-13)

**Harness v8.5.0 reconciliation (6.1.0 to 8.4.0 included), 2026-11-13.** Copied byte-identically from v8.5.0: `tools/work-items.mjs`, `check-backlog.mjs`, `backlog-queue.mjs`, `backlog-dependencies.mjs`, `merge-backlog.mjs`, `maintenance.mjs`, `behaviour.mjs`, `task-claims.mjs`, `docs/agents/verification.md` and `docs/agents/parallel-work.md`. By hand: AGENTS.md (Documentation section, every branch in its own worktree, one fast pre-push pass, the reviewer gets the diff, read record sources first), BACKLOG-RULES (identical to v6.0.0 before, so taken as v8.5.0) and the ledger legend (effort in agent hours, Procedures and Decisions). Optional 8.4.0 adopted: `.gitattributes` union merge for `docs/archive/*.md` and the header generated from [the reconciliation log](archive/reconciliation-2026.md). 8.5.0: `npm test` runs with `--test-timeout=60000`. CI checks out template v8.5.0 (was v5.1.1). No active record needed migration (no 🧑 Yes cue, no open step). Not adopted: step `prs` in task files (`workItems.repository` unset). [PR #43](https://github.com/voidbrain/gauntlet-protocol/pull/43). Review: fresh-context mechanical review (Haiku), no blockers; its should-fix (the maintenance receipt lost the earlier rule outcome) answered by recording a rule outcome next to the tool outcome; the receipt is replaced by design and earlier ones stay in git history.

**Harness v6.0.0 reconciliation (5.5.0 and 5.6.0 included), 2026-11-12.** `tools/work-items.mjs`, `check-backlog.mjs`, `backlog-queue.mjs`, `backlog-dependencies.mjs` and `check-freshness.mjs` copied byte-identically from v6.0.0; the Record and evidence requirements, Linked prerequisites, Optional work queue, Optional upfront feature plans and Estimate calibration paragraphs of BACKLOG-RULES carried from the template diff v5.4.0..v6.0.0. The layout lists bugs and features as one `Work items` list (`{"records": "all"}`); records now show Remaining, Depends on, Unlocks and Human action in their summary table, and with feature plans every record, bugs included, needs a task step. No active record exists, so nothing is re-estimated in agent hours (5.6.0) and no step was added; `workItems.estimation.since` set to today so day-era samples stop counting. No generated queue or dependency page or script existed to retire (5.5.0). CI still checks out template v5.1.1, as before. Reconciles merged PR #40 / CI 43072438199 (success). [PR #41](https://github.com/voidbrain/gauntlet-protocol/pull/41). Review: fresh-context mechanical review (Haiku), all checks pass: copies byte-identical to v6.0.0, BACKLOG-RULES equals the template diff, layout and stamp changes only as stated, ledger reproduces from sources.

**Harness v5.1.1 reconciliation, 2026-11-11 ([PR #31](https://github.com/voidbrain/gauntlet-protocol/pull/31)).** Covers template releases 5.0.1, 5.0.2, 5.1.0 and 5.1.1. 5.0.1 and 5.0.2 need nothing here: the ESLint and Prettier ignores already exclude `.harness/` (PR #30), and the Angular change does not apply to this core-only project. 5.1.0: `tools/check-harness.mjs` (new `--strict` flag) and the reviewer agents `.claude/agents/mechanical-reviewer.md` (Haiku) and `design-reviewer.md` (Opus) are copied byte-identically from tag v5.1.1 and listed under `copied`; `node tools/check-harness.mjs --strict` passes. The Independent review paragraph of BACKLOG-RULES and its pointer in AGENTS.md are reconciled by hand: a copy-only reconcile needs no reviewer when `--strict` passes, and reviews are matched to the change; no check, never or ask-first rule, or safeguard is removed. 5.1.1: `.gitignore` ignores `node_modules` without the trailing slash, so a worktree symlink is ignored (none was committed). CI checks the copies against v5.1.1. Fresh-context review (Opus): no blockers. Its should-fix, applied in a follow-up PR because #31 was already green: `.gitignore` lacked the template's `.claude/settings.local.json` and `.claude/worktrees/` lines (missing since before 5.0.0), which matter now that `.claude/agents/` is versioned. ESLint still ignores all of `tools/**` instead of the copied tools by path (APPLY 5.0.1); every file there is a copied tool, so nothing project-owned escapes lint, but a project tool added later must be un-ignored. No behaviour runner is configured.

**Harness v5.0.0 reconciliation, 2026-11-11 ([PR #30](https://github.com/voidbrain/gauntlet-protocol/pull/30)).** Copies the 26 changed tools and the new `check-tooling.mjs` from tag v5.0.0, and adopts its two changes. (1) Formatter and linter, now required for every stack: Prettier 3.9.10 and ESLint 10.14.0 with typescript-eslint, `format`, `format:check`, `lint` and `check:tooling` scripts and a CI step. `src/`, `bin/` and `test/` were reformatted mechanically (18 files; a trivia-free TypeScript syntax-tree fingerprint of each is equal before and after), then four lint findings were fixed by hand (two unused imports, one unused binding, one useless initialiser). Protocol behaviour is unchanged and 48 deterministic tests pass, with one consequence: the engine hash is computed from the text of the engine files, so it changes with the reformat. From the next release, v0.5.0 reports stop being reusable as cached evidence, qualification asks for re-evaluation and `compare` reports an `engine` mismatch against them, as after any engine change. The published v0.5.0 artifact is unchanged and no release follows now. An independent review confirmed the copies, the reformat and the four edits, and found that the first revision failed CI because ESLint walked into the template checkout under `.harness/`; fixed by ignoring it. (2) Reconciliation is folded into the next working PR; a reconciliation-only PR is due at 10 merged PRs or one day behind. Rule sentences in AGENTS.md and BACKLOG-RULES reconciled by hand. Also reconciles merged PR #29 / CI 42973762775 (F-009 closed, v0.5.0 tagged) and releases the stale F-009-T03 claim. No model campaign; no behaviour runner is configured.

F-009 closed 2026-11-11 and released in v0.5.0 with F-008 after PR #28 / CI 42973260515 passed 48 deterministic tests and owned checks. Repeatable candidate comparisons keep full requested and observed identity, explicit mismatch reasons, error/not-run counts and unknown usage; no automatic promotion, live model campaign or consumer adoption gate.

F-008 closed 2026-11-11 after PR #22 / CI 42928961766 passed 46 deterministic tests and owned checks. The 28-case expanded pack, transcript contract, strict semantic joins and generated index are accepted without a live model campaign or consumer adoption gate.

**Harness v4.8.0 reconciliation, 2026-11-11 ([PR #16](https://github.com/voidbrain/gauntlet-protocol/pull/16)).** Adopt the published subscription-usage release by copying the updated work-usage tool and guide byte-identically and advancing the project stamp. Existing private stores require no migration; no client setting, collector, model call, allowance capture or export is enabled or run. Reconciled merged PR #15 / CI 42888597710 and advanced the ledger header to main `197531a`. Merged as `58c45b8` after CI 42926423088 passed. A report-only fresh-context review completed after merge and found no content, privacy or security blocker; because PR #16 merged before that review completed, it did not satisfy the required pre-merge review timing. [PR #17](https://github.com/voidbrain/gauntlet-protocol/pull/17) reconciles that evidence and the merged-branch cleanup. Copied files match published v4.8.0; no optional collector/client configuration/model call/export was exercised and no behaviour runner is configured. README, AGENTS, area notes, backlog rules and style guide reviewed with no further affected claim.

**Harness reconciliation and upfront plans, 2026-11-10 ([PR #15](https://github.com/voidbrain/gauntlet-protocol/pull/15)).** Adopt published v4.7.0 (harness PR97/98/99), source-owned records and optional featurePlans enforcement. Initial exact migration preserved all ledger bytes before enabling derived step tables. F-008/F-009 each have three anticipated steps with dated effort, status, dependencies and uncertainty. Native metadata imports/optional explicit launcher preserve source/privacy limits; no model call, download, client configuration, native exporter or production permission follows. No behaviour runner is configured; rule-following and actual session tokens remain unmeasured. Shared reconciliation work spans both features and is explicitly unallocated rather than duplicated. Validation:43 deterministic tests, typecheck/build/index, work/backlog/rules/harness/audit/integration and impact checks pass. Review: independent fresh-context consumer_plans_review found no content blocker; no app/model acceptance claimed.

Boundary clarification2026-11-10 ([PR #13](https://github.com/voidbrain/gauntlet-protocol/pull/13)): external-runner contract supplies no coding sandbox. Worktrees/process supervision/hashes do not enforce hidden-test confidentiality; that requires independently accepted runner/grader isolation. PROTOCOL/EVIDENCE now state these limits explicitly. Documentation-only; no new isolation implementation or live campaign. README/AGENTS/area notes/backlog rules/style guide reviewed for consistency.

F-007 accepted in v0.4.1 after PR #11 / CI42686856664 and independent review;43 deterministic tests. No real-model campaign.

F-006 released in v0.4.0 after PR #9 / CI42679371024 and independent report-only review;41 deterministic fixtures and packaging/static checks passed. Private capture and selected diagnostics are accepted independently of consumer adoption. No live model campaign or native client source verification.


F-005 released in [v0.3.0](https://github.com/voidbrain/gauntlet-protocol/tree/v0.3.0) after PR7 exacthead170611f / CI42607576561 passed all35 deterministic tests and owned packaging/contract checks. Fresh-context strict-enum finding fixed after committed failing regressione7f7183 and rechecked. No model/load campaign or consumer adoption gates the release.

F-002/F-003/F-004 released in v0.2.0 from PR #5, CI42572655186 and independent report-only review; neutral deterministic acceptance only. No consumer adoption or live model qualifies the shared release.

B-001 closed against PR #3, CI 42534614317 and independent report-only review; release v0.1.1. This documentation reconciliation adds no runtime work.

PR #1 implemented the independent protocol; CI 42533767427 and fresh-context review accepted it. F-001 archived in [2026](archive/backlog-2026.md). PR #2 reconciled and archived F-001 with CI 42534060898 passed; no model qualified.

## 2026-11-25 — main `dcc176b`

PRs #91 to #97 merged on green CI; v0.10.0 tagged and published (coding, logic-math, embedded packs). F-015, F-016 and F-017 closed.

## 2026-11-25 — main `f47e853`

PR #98 merged on green CI (F-015, F-016 and F-017 archived on v0.10.0).

## 2026-11-25 — main `c7202ae`

PRs #99 to #105 merged on green CI (#99: F-018; #100, #103, #104: F-019; #101, #102: F-020; #105: release 0.11.0). The owner tagged v0.11.0 on `c7202ae` and published it (italian-quality, cad-3d, code-review packs). F-018, F-019 and F-020 closed.

## 2026-11-26 — main `5a1e306`

PRs #109 and #110 merged on green CI (#109: harness v10.20.0, B-004, B-005; #110: F-075 opened). Reconciling `project-harness v10.21.4` (F-075).

## 2026-11-26 — main `9a61a61`

PR #111 merged on green CI (F-075: harness v10.21.4). F-075 closed and archived.

## 2026-11-26 — main `f209281`

PRs #112, #113 and #114 merged on green CI (#112: F-022 proposals, F-075 archived; #113: F-021 design draft; #114: F-021 and F-022 owner decisions). F-021-T06 host check recorded: runtime B.

## 2026-11-26 — main `67ef7e6`

PR #127 reconciles the harness to v10.24.1 (from 10.21.4); the owner authorised it in chat on 2026-11-26 ("ok to all") although the template backlog is not empty. CI pending at this entry.

## 2026-11-26 — harness v10.24.2

PR #129 reconciles the harness to v10.24.2 (from 10.24.1; project-harness B-129). The owner approved on 2026-11-26 ("yep") that coordinator-only harness files are not copied into ordinary projects: the copies of the solution refresh and gaps pages are deleted and dropped from `.harness.json` `copied`; the procedures table and `solution-profile.md` name them as coordinator paths; AGENTS.md's solution-profile row no longer says "(refresh inside)". CI pending at this entry.

## 2026-11-27 — main `c131b53`

PRs #123 and #126–#131 merged on green CI (#123 deps; #127, #129 harness v10.24.2; #130 coordinator prefix; #126 F-032–F-034; #128 F-035; #131 F-036). Closed B-003 (#99), B-004 (#118), F-022 (#112, #114), F-026 (#116), F-027 (#118, #122, #124) and F-021-T01/T03/T04/T06 (#113–#121).

## 2026-12-01 — main `5834c69`

PRs #132–#140 merged on green CI (#132 reconcile; #133 B-006/B-007/F-021/F-036; #134/#135 NIGHTS; #136/#138 F-021-T09; #137 B-006-T01/T02; #139 F-037–F-039; #140 B-008). Verified B-006-T01/T02 and F-021-T08/T09; periodic full audit 2026-12-01 added.

## 2026-12-01 — main `e35fc9c`

PRs #141 (night plan) and #142 (periodic audit) merged on green CI. Reconciling `project-harness v10.26.0` (from v10.24.2: optional step `runner` field in work-items/parallel-work/steps, `behaviour.mjs` B-127, `solution-profile.md` F-110).

## 2026-12-03 — harness v10.27.0

PR [#154](https://github.com/voidbrain/gauntlet-protocol/pull/154) reconciles `project-harness` to v10.27.0 (from v10.26.0: optional step `areas` field in work-items/parallel-work/steps). One-time owner exception (🚦 Coordinator:F-035-T01): reconciled although the harness backlog is not empty; 10.27.1 and 11.0.0 skipped.

## 2026-12-03 — areas (🚦 Coordinator:F-035-T03)

PR [#155](https://github.com/voidbrain/gauntlet-protocol/pull/155) adds `docs/areas.json` (this project's ordered area list) and tags every open step with its record's area. Owner decision 2026-12-03; the owner confirms the lists in 🚦 Coordinator:F-035-T04.
- 2026-12-03: owner ("go with all", coordinator:F-035-T05): docs/ROADMAP.md archived as [docs/archive/roadmap-2026.md](roadmap-2026.md); the Domain packs milestone moved into the packs area of docs/areas.json; F-030 (roadmap status check) closed as superseded.

## 2026-12-09 — areas pass

[#167](https://github.com/voidbrain/gauntlet-protocol/pull/167): each open step without an area takes the area of its record (owner 2026-12-09, NERV chat); the lasting fix is project-harness:B-150.

## 2026-12-13 — main `454b422`

Health sweep #172: PRs #143–#171 (27) merged with no failing check. Harness reconcile not done here.

[#172](https://github.com/voidbrain/gauntlet-protocol/pull/172), records only, solution health sweep of 2026-12-13 on main `454b422`: the CI of every PR merged since the previous entry was read (none failed); PRs named by no record until this entry, all records-only sweeps, reconciles, releases or dependency bumps: #143 (harness 10.26.0 reconcile), #144 (night plan), #164 (verify sweep), #168 (built views at the reconcile).

Conversion check: the backlog built at 0ca9474 and at 454b422 (after #171) compared per record: no step row lost its status, PRs or dependencies (rows gained the agent column only); every record PR reference is still in the JSON and prose sources; B-007, B-008 and F-034 were already closed and #171 archived them.

## 2026-12-15 — main `36c3f86`

Closing sweep for 0.13.0, records only ([#213](https://github.com/voidbrain/gauntlet-protocol/pull/213)): PRs #207–#212 merged on green CI; released 0.13.0 (tag v0.13.0, owner standing OK 2026-12-15); closed B-006-T04, F-035-T07, F-032-T02 and F-032.

#207: closing sweep (records only); #212: the 0.13.0 release. Other PRs as their records name them.

## 2026-12-15 — main `757b91a`

Closing sweep for 0.12.0, records only ([#207](https://github.com/voidbrain/gauntlet-protocol/pull/207)): PRs #189–#206 merged on green CI; released 0.12.0 (tag v0.12.0, owner OK 2026-12-15); closed F-021, F-023, F-024, F-025; F-038-T01 owner decision recorded.

#192: closing sweep (records only); #205: F-021, F-023, F-024, F-025, F-035, F-041, F-042, F-079; #206: the 0.12.0 release. Other PRs as their records name them.

## 2026-12-14 — step categories (🦺 Harness:F-127-T03)

[#179](https://github.com/voidbrain/gauntlet-protocol/pull/179), records only: every step names its category, from `work-items.mjs categories` and the owner's answer of 2026-12-14 (only the rows without a proposal named); `workItems.categoryRequired: true` records the project as migrated. 40 open steps: 35 code, 4 owner-check, 1 evaluation. 88 verified and closed steps: 75 code, 12 owner-check, 1 evaluation.

## 2026-12-14 — merge train #191

Merge train #191: #187, #188, merged together from main and tested by one CI run; each PR keeps its own merge commit and its own record names.

## 2026-12-14 — main `bf54dab`

Closing sweep, records only ([#192](https://github.com/voidbrain/gauntlet-protocol/pull/192)): PRs #173–#191 merged on green CI. Closed B-009, F-033, F-076, F-077, F-078, F-080, F-081 and steps B-006-T03, F-028-T01, F-029-T01, F-032-T01. Open PRs #189 and #190 untouched.

## 2026-12-15 — main `e8f9d74`

Closed F-084 (F-084-T01) on its merged PR #204 and green CI: the 14.2.2 reconcile is on main. Closed in #214, the 14.4.0 reconcile, because `check:overlap` read the two reconcile steps as alike.

## 2026-12-15 — main `196db95`

Closed F-085 (F-085-T01) on its merged PR #214 and green CI: the 14.4.0 reconcile is on main. Closed in the 14.5.0 reconcile (F-086), because `check:overlap` reads the two reconcile steps as alike.

## 2026-12-15 — main `74fe7be`

Closed F-086 (F-086-T01) on its merged PR #215: the 14.5.0 reconcile is on main. Closed in the 14.5.1 reconcile (F-087), because `check:overlap` reads the two reconcile steps as alike.

## 2026-12-15 — main `0ed9a01`

Closed F-087 (F-087-T01) on its merged PR #216: the 14.5.1 reconcile is on main. Closed in the 14.5.2 reconcile (F-088), because `check:overlap` reads the two reconcile steps as alike.

## 2026-12-15 — merge train #219

Merge train #219: #217, #218, merged together from main and tested by one CI run; each PR keeps its own merge commit and its own record names.

## 2026-12-16 — main `23b1c6d`

Closing sweep #221, records only, after derived-closing #220 (9 steps) merged: 8 more steps closed (F-028-T02, F-035-T01 to T05, F-037-T05, F-088-T01), and F-028, F-082, F-088, B-013, F-029, F-031, F-079 and F-083 archived.

B-010-T02 (live Hugging Face rerun), F-037-T03 (ledger write) and F-042-T01 (no fresh-context review of #171 recorded) stay implemented with dated notes.

## 2026-12-20 — main `1d5eeaf`

Periodic full audit (PR #225): [report](../audits/2026-12-20-periodic-audit.md). All eight areas checked, 0 new confirmed product defects.

Findings are annotations addressed by the in-flight reconciles (#223 harness 14.9.0, #224 records) plus a carried review obligation (F-042-T01, the #171 fresh-context review) and a tests build-order proposal. See the report for evidence and limits.
Backlog reconcile: logged #222, closed B-006-T01/T02 (verified → closed), and moved older F-035 and F-038 implementation evidence to the evidence archive to fit the record budget.

#222 (docs F-037-T06, still blocked on Blueprints) merged on green CI since the 2026-12-16 sweep and needs no record change beyond its own. B-006-T01 and B-006-T02 were verified 2026-12-01 on merged #137 (green CI) — "Verified is a transition, not a permanent holding pen". The evidence moved verbatim to [evidence-2026.md](evidence-2026.md) is F-035 (T01–T05) and F-038 (T01, T03, T04, T08), dated 2026-12-14/15; both records now sit under the 1,500-token budget.

B-010-T02 (live Hugging Face rerun), F-037-T03 (ledger write) and F-042-T01 (no fresh-context review of #171 recorded) stay implemented with dated notes. This reconcile is PR #224. The 🦺 Harness 14.9.0 reconcile is its own PR (#223, F-042-T02).

## 2026-12-21 — main `12ee5ca`

Closing sweep #226, records only: #223 and #224 merged on green CI; F-042-T02 closed; B-010-T02, F-037-T03 and F-042-T01 kept implemented. No audit due.

#223 (F-042-T02, Harness 14.5.2 to 14.9.0) and #224 (records reconcile) merged on green CI; #225 (full audit 2026-12-20) is records and audit evidence only. Main CI green on every completed run since 2026-12-16 (6 of 6) and the scheduled Maintenance freshness runs green daily, so no flake history blocks a closure.

Closed F-042-T02 on #223: design-reviewer APPROVE (fresh context) posted on the PR, check:harness on main reports v14.9.0 with copied files matching. F-042 stays open for F-042-T01 (the #223 review covers 14.5.2 to 14.9.0 only; no fresh-context review of #171 recorded). Kept: B-010-T02 (live Hugging Face scout rerun not run), F-037-T03 (ledger write neither done nor waived). All eight audit areas fresh from docs/audits/2026-12-20-periodic-audit.md.

## 2026-12-21 — merge train #233

Merge train #233: #229, #231, merged together from main and tested by one CI run; each PR keeps its own merge commit and its own record names.

## 2026-12-21 — merge train #238

Merge train #238: #230, #235, merged together from main and tested by one CI run; each PR keeps its own merge commit and its own record names.

## 2026-12-21 — merge train #239

Merge train #239: #234, #236, merged together from main and tested by one CI run; each PR keeps its own merge commit and its own record names.

## 2026-12-22 — main `1a93da7`

Closing sweep #247, records only: #226 to #240 merged on green CI (trains #233, #238 and #239 included); no step closed; F-036-T09 back to ready because the night of 2026-12-22 did not run.

Kept implemented: F-037-T03 (its ledger write waits on the full-pack night F-037-T07). F-039-T05 and F-037-T07 stay ready: no report exists from that night. #233, #238 and #239 are merge trains: their PRs' steps name them. Open job PRs: #241, #243, #244 and #245 all implement B-014-T01, one is to be chosen and the others closed; #242 (B-015-T01) fails its format, lint and tooling step. No audit due; Harness 14.11.0 is out, not reconciled in this records PR.

## 2026-12-22 — Archive entries B-010 and F-035 whole again (#252)

Records only: a merge of two entries added at the same place had moved the closing lines of B-010 into F-035 (project-harness B-219). Both are back as they were, B-010 from ac3b792afde1 and F-035 from 47f8a319d5b0, with every line main had since kept.

## 2026-12-22 — main `f6d4073`

Closing sweep #254, with the fix of B-015-T03: B-014 and B-016 closed and archived, B-015-T01 and B-015-T02 closed, B-015-T03 recorded and implemented; five waits written only in text made readable. CI green on #242, #244, #246 to #248 and #250 to #252, and on main.

A live scout run (public metadata, no model) verified B-014 and B-015: every weighted Ollama entry has a size; four of the six wrong Hugging Face sizes are right, the last two are fixed by B-015-T03 (`gguf.total` describes one file of the repo). Waits: F-038 (40 GB free, the owner's HF_TOKEN) and F-041 (a running container engine) are on hold; F-036-T09, the owner's reading of the morning summary, now depends on the night run F-039-T05, itself on hold (F-039) until the owner's go for a new night; F-037-T07 is back to planned and comes after F-039-T05. Kept: F-037-T03 (waits on F-037-T07), F-037-T06 (blueprints:F-001-T10 still planned). F-089-T01 is left to the Harness 14.12.0 reconcile. No audit due: the last full one is of 2026-12-20.

## 2026-12-23 — main `c2f5608`

Closing sweep #259, records only: PRs #253, #254 and #256–#258 merged on green CI. Closed B-015, B-017, B-018 and F-090. The derived-closing PR #255's three steps were already closed by #254.

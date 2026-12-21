# Gauntlet Protocol backlog

Current work ledger, reviewed 21 December 2026 against main `12ee5ca`. Closing sweep #226, records only: #223 and #224 merged on green CI; F-042-T02 closed; B-010-T02, F-037-T03 and F-042-T01 kept implemented. No audit due.
[Areas](areas.json) · [Rules](BACKLOG-RULES.md) · [Archive](archive/README.md) · [Reading the records](#how-to-use-this-file).

<!-- totals:start -->
**Remaining effort:** 15.5 h agent + 1.75 h owner across 18 open steps of 8 features and 4 other records. 0.75 h of actual effort recorded on 1 step. Generated from the task files.
<!-- totals:end -->

## Work items

Bugs (B-) and features (F-) in one list, most urgent first.

### <a id="b-006"></a>[🐞 B-006](#top)

**The bilingual pack grades free-text replies by exact wording**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: B-006-T06 — Re-measure gemma4:12b on the pack with named keys (Ready).

| | |
|---|---|
| **Issue** | The released `bilingual-it-en` pack (4 cases: summarize and clarify, Italian and English) expects the whole reply as exact JSON under `exact-json-v1`, including the free `reply` text (for example `The meeting moved to Tuesday.`, `Quale file devo aprire?`). Almost any correct phrasing fails, so a pass measures luck with wording, not language control. On 2026-11-27 (night run, MacBook M3 Pro 36 GB) `gemma4:12b` scored 0 of 4, every case `Independent acceptance mismatch` (report `extra-night/gemma4-12b-bilingual-it-en.json`, kept outside Git). Owner approval 2026-11-27 morning ("ok") to open this record. Related: F-032 plans `json-match` (ignored paths, ranges, order-free arrays) for the same class of case; this record decides how `reply` text is graded. |
| **Reproduce** | `gauntlet model-run --pack=bilingual-it-en` on any model that answers correctly in other words (for example `La riunione è stata spostata a martedì.`): the case fails with `Independent acceptance mismatch`. |
| **Check** | A correct paraphrase of each of the four cases, in Italian and English, passes; a wrong-meaning, wrong-language or wrong-`intent` reply fails; each rule is proven by pass and fail fixtures committed failing first; the pack carries a new version, the index is regenerated, and a recorded gemma4:12b run no longer fails on wording alone. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-006-t06"></a>B-006-T06 — Re-measure gemma4:12b on the pack with named keys | — | 0 h | 0.5 h | Ready | packs | PR #186 plan; PR #231 owner answers 2026-12-21 |
| 🟢 Small | **Total** | 3 h (4 of 6 steps) | 0 h (0 of 6 steps recorded) | 0.5 h | 5 of 6 completed | | |

<details><summary>Done steps (5)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="b-006-t01"></a>B-006-T01 — Design: how a free-text reply is graded by meaning, Italian and English | 0.5 h | 0 h | Completed | PR #133 plan; PR #137 fix |
| — | <a id="b-006-t02"></a>B-006-T02 — Grade the reply by meaning (failing test first) | 1.5 h | 0 h | Completed | PR #133 plan; PR #137 fix |
| — | <a id="b-006-t03"></a>B-006-T03 — Re-measure gemma4:12b on the fixed pack and record it | 0.5 h | 0 h | Completed | PR #133 plan; PR #186 re-measure |
| — | <a id="b-006-t04"></a>B-006-T04 — Agent tags the release carrying the fixed bilingual pack | 0.5 h | 0 h | Completed | PR #212 release 0.13.0 prepared; closes after the v0.13.0 tag; PR #133 plan; PR #159 owner check became agent work; PR #186 depends on T06 |
| — | <a id="b-006-t05"></a>B-006-T05 — The bilingual prompts name the JSON keys (failing test first) | — | 0 h | Completed | PR #186 plan; PR #194 implemented; awaiting CI; PR #220 derived closing 2026-12-16 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-006.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-006-T01: PR #133 plan; PR #137 fix · B-006-T02: PR #133 plan; PR #137 fix · B-006-T03: PR #133 plan; PR #186 re-measure · B-006-T04: PR #212 release 0.13.0 prepared; closes after the v0.13.0 tag; PR #133 plan; PR #159 owner check became agent work; PR #186 depends on T06 · B-006-T05: PR #186 plan; PR #194 implemented; awaiting CI; PR #220 derived closing 2026-12-16 · B-006-T06: PR #186 plan; PR #231 owner answers 2026-12-21. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-27 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### <a id="b-010"></a>[🐞 B-010](#top)

**`gauntlet scout` marks models of unknown size as fitting and lists unranked noise**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: B-010-T02 — Live scout still lists 25 of 25 candidates as size unknown: read the size from the model's files (Ready).

| | |
|---|---|
| **Issue** | NERV owner 2026-12-04, asking for a stronger model for Neo Tokyo-3 ("more powerful for mac?"); the agent ran `gauntlet scout` for a 36 GB Apple M3 Pro profile. 25 of 25 proposals: size unknown but "fits"; newest uploads of the day, not the strongest; non-text models included. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=25` on 2026-12-04. |
| **Check** | B-010-T01 tests; a rerun lists sized, grouped, ranked text models; feeds F-040-T03. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="b-010-t02"></a>B-010-T02 — Live scout still lists 25 of 25 candidates as size unknown: read the size from the model's files | 2 h | 0 h | 2 h | Ready | packs | PR #166 recorded by the 2026-12-09 audit; PR #189 implemented; started by a NERV API job, reworked by a steward; PR #200 closing sweep 2026-12-14; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #228 lane triage 2026-12-21: set ready |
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
| PR / evidence | Steps: B-010-T01: PR #160 recorded; PR #161 implemented · B-010-T02: PR #166 recorded by the 2026-12-09 audit; PR #189 implemented; started by a NERV API job, reworked by a steward; PR #200 closing sweep 2026-12-14; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #228 lane triage 2026-12-21: set ready. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-04 |
| Verification | Pending |
| Reviewed | 2026-12-04 |

</details>

---

### <a id="f-042"></a>[✨ F-042](#top)

**Reconcile Gauntlet to the current 🦺 Harness**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔶 P2 | 🟡 Medium | 3 h | — | — | 🤖 | — | — |

💻 **→** Next: F-042-T01 — Reconcile to 🦺 Harness 12.5.0 (from 10.27.0) (Ready).

| | |
|---|---|
| **Issue** | Periodic audit 2026-12-09: Gauntlet is on 🦺 Harness 10.27.0 while the template is at 12.5.0, and no record tracked the gap. `npm run check:archive-recap` fails (F-001: archived record has no closing date); the check is not yet in Gauntlet's CI, and 🦺 Harness:F-135 puts it there. |
| **Reproduce** | `grep version .harness.json` reads 10.27.0; `npm run check:archive-recap` fails on F-001. |
| **Check** | F-042-T01: `.harness.json` names 12.5.0 or later, every upgrade note applied, the archive check passes in CI, and a fresh-context review is recorded. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-042-t01"></a>F-042-T01 — Reconcile to 🦺 Harness 12.5.0 (from 10.27.0) | 3 h | 0 h | 3 h | Ready | packs | PR #166 recorded by the 2026-12-09 audit; PR #169 recorded; PR #170 recorded; PR #171 reconciled to 13.1.1: records as JSON, built views, required checks; UI baseline waits on project-harness:F-139-T04; archive closing dates for F-001 and B-001; PR #205 queue G: UI baseline n/a; review of #171 owed; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #228 lane triage 2026-12-21: set ready |
| 🟡 Medium | **Total** | 3 h (1 of 2 steps) | 0 h (0 of 2 steps recorded) | 3 h | 1 of 2 completed | | |

<details><summary>Done steps (1)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-042-t02"></a>F-042-T02 — Reconcile to 🦺 Harness 14.9.0 (from 14.5.2) | — | 0 h | Completed | PR #223 reconcile to 14.9.0; PR #226 closing sweep 2026-12-21 |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-042.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-042-T01: PR #166 recorded by the 2026-12-09 audit; PR #169 recorded; PR #170 recorded; PR #171 reconciled to 13.1.1: records as JSON, built views, required checks; UI baseline waits on project-harness:F-139-T04; archive closing dates for F-001 and B-001; PR #205 queue G: UI baseline n/a; review of #171 owed; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #228 lane triage 2026-12-21: set ready · F-042-T02: PR #223 reconcile to 14.9.0; PR #226 closing sweep 2026-12-21. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-09 |

</details>

---

### <a id="b-014"></a>[🐞 B-014](#top)

**`gauntlet scout` finds no sized Ollama entry: the library page markup changed**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 1 h | — | — | 🤖 | — | — |

💻 **→** Next: B-014-T01 — Scout reads the current Ollama library markup: size tags, update date and downloads (Planned).

| | |
|---|---|
| **Issue** | The live scout for the 36 GB Mac on 2026-12-21 (F-040-T03) listed no Ollama entry with a size or a date: the Ollama search page no longer carries the `x-test-size` and `x-test-updated` spans `parseOllamaLibraryHtml` reads. Every Ollama candidate is "size unknown", fits no machine and ranks below every Hugging Face row, so a `--limit` run shows none. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --sources=ollama --json` on 2026-12-21: 20 candidates, all `sizeBasis: unknown`, `releasedAt: null`, no fitting machine. |
| **Check** | B-014-T01: a recorded fragment of the current markup parses to a date and downloads, sizes come from the listing or a bounded model-page read, and a live rerun lists sized Ollama entries. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-014-t01"></a>B-014-T01 — Scout reads the current Ollama library markup: size tags, update date and downloads | 1 h | 0 h | 1 h | Planned | runner-and-tools | PR #229 recorded from the F-040-T03 live scout run |
| 🟢 Small | **Total** | 1 h | 0 h (0 of 1 steps recorded) | 1 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-014.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-014-T01: PR #229 recorded from the F-040-T03 live scout run. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-21 |
| Verification | Pending |
| Reviewed | 2026-12-21 |

</details>

---

### <a id="b-015"></a>[🐞 B-015](#top)

**`gauntlet scout` misreads the size of GGUF repos and pre-quantized Hugging Face builds**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 1 h | — | — | 🤖 | — | — |

💻 **→** Next: B-015-T01 — Scout sizes Hugging Face builds from per-type parameters and file sizes, not a wrong total (Planned).

| | |
|---|---|
| **Issue** | The live scout for the 36 GB Mac on 2026-12-21 (F-040-T03) sized six of 40 Hugging Face rows wrongly against the public model API: GGUF repos whose `gguf.total` describes one small file (~0.0 GiB for a 35B model), a `safetensors.total` far below its per-type parameter counts, and NVFP4 builds whose 4-bit weights packed in U8 halve the count (~12.1 GiB against a 23.4 GB download). Those rows "fit" a machine they may not fit. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=40 --json` on 2026-12-21, then `https://huggingface.co/api/models/<id>?expand[]=safetensors&expand[]=gguf` for the rows in the [evaluation page](evaluations/2026-12-21-scout-mac-36gb.md). |
| **Check** | B-015-T01: recorded live-shaped rows as failing tests; pre-quantized builds sized from their file size, a wrong total replaced by the per-type sum, a near-zero GGUF size never fits; a live rerun recorded. |

**Steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="b-015-t01"></a>B-015-T01 — Scout sizes Hugging Face builds from per-type parameters and file sizes, not a wrong total | 1 h | 0 h | 1 h | Planned | runner-and-tools | PR #229 recorded from the F-040-T03 live scout run |
| 🟢 Small | **Total** | 1 h | 0 h (0 of 1 steps recorded) | 1 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/B-015.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: B-015-T01: PR #229 recorded from the F-040-T03 live scout run. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-21 |
| Verification | Pending |
| Reviewed | 2026-12-21 |

</details>

---

### <a id="f-035"></a>[✨ F-035](#top)

**Image-understanding pack (vision-v1)**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-035-T06 — Run the pack against gemma4:12b (Ready).

| | |
|---|---|
| **Issue** | Gauntlet has no pack that tests a model's understanding of an image: only `image-generation-v1`, which uses gemma4:12b as a judge. nerv:F-142 (vision in chat, parked until the owner picks a use) needs one to qualify a local vision model, and other consumers may too. Per coordinator:F-016's shared-asset rule, gauntlet owns general packs. The owner uses NERV in Italian, so every question has an Italian and an English form. Owner decision 2026-11-26 in chat: "open the Gauntlet pack record". |
| **Reproduce** | `ls examples` has no vision pack; `gauntlet validate` has no case with an image. |
| **Check** | `examples/vision-v1.json` gives an image and a question per case, in Italian and English, with regression and holdout splits; answers are graded deterministically (exact or json-match, OCR text within a stated tolerance, yes/no checklists), each rule proven by pass and fail fixtures; fixture images are drawn by code or openly licensed with the licence recorded, never model-generated (no Qwen images); a local model that accepts images (gemma4:12b on Ollama) has a recorded run; the pack has an index entry and a tagged release the owner cuts. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-035-t06"></a>F-035-T06 — Run the pack against gemma4:12b | 0.5 h | 0 h | 0.5 h | Ready | packs | PR #231 owner answers 2026-12-21 |
| 🟢 Small | **Total** | 5.5 h | 0 h (0 of 7 steps recorded) | 0.5 h | 6 of 7 completed | | |

<details><summary>Done steps (6)</summary>

| Effort | Step | Estimate | Actual | Status | PRs |
|---|---|---|---|---|---|
| — | <a id="f-035-t01"></a>F-035-T01 — Design: image-case format, fixtures and graders | 0.75 h | 0 h | Completed | PR #205 queue G: design; PR #221 closing sweep 2026-12-16 |
| — | <a id="f-035-t02"></a>F-035-T02 — OCR-with-tolerance and checklist graders (failing test first) | 1 h | 0 h | Completed | PR #208 queue GBP: graders; PR #221 closing sweep 2026-12-16 |
| — | <a id="f-035-t03"></a>F-035-T03 — Fixture images drawn by code | 1 h | 0 h | Completed | PR #208 queue GBP: fixtures; PR #221 closing sweep 2026-12-16 |
| — | <a id="f-035-t04"></a>F-035-T04 — Cases: image plus question, Italian and English | 1 h | 0 h | Completed | PR #210 queue GA: cases; PR #221 closing sweep 2026-12-16 |
| — | <a id="f-035-t05"></a>F-035-T05 — Pack file, runner and index entry | 0.75 h | 0 h | Completed | PR #211 queue GA2: pack, runner and index; PR #221 closing sweep 2026-12-16 |
| — | <a id="f-035-t07"></a>F-035-T07 — Agent tags the release carrying vision-v1 | 0.5 h | 0 h | Completed | PR #212 release 0.13.0 prepared; closes after the v0.13.0 tag; PR #159 owner check became agent work |

</details>

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-035.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-035-T01: PR #205 queue G: design; PR #221 closing sweep 2026-12-16 · F-035-T02: PR #208 queue GBP: graders; PR #221 closing sweep 2026-12-16 · F-035-T03: PR #208 queue GBP: fixtures; PR #221 closing sweep 2026-12-16 · F-035-T04: PR #210 queue GA: cases; PR #221 closing sweep 2026-12-16 · F-035-T05: PR #211 queue GA2: pack, runner and index; PR #221 closing sweep 2026-12-16 · F-035-T06: PR #231 owner answers 2026-12-21 · F-035-T07: PR #212 release 0.13.0 prepared; closes after the v0.13.0 tag; PR #159 owner check became agent work. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### <a id="f-036"></a>[✨ F-036](#top)

**Night-run planner and runner**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟢 Small | 0.5 h agent + 0.5 h owner | — | — | 🤖 | 🧑‍🔧 | — |

💻 **→** Next: F-036-T09 — Owner approves a first real night plan and reviews the morning report (Ready).

| | |
|---|---|
| **Issue** | Overnight runs on the owner's Mac (M3 Pro, 36 GB; Ollama gemma4:26b, gemma4:12b, qwen3-coder:30b, devstral-small-2:24b, qwen2.5-coder:14b; ComfyUI image runs) are queued by hand-written shell scripts: a campaign, then a planner pack, then an image campaign, then extra packs, each waiting for the previous one and skipping if it would not end before 07:00. Found on the first such night: profiles missing from the checkout, no duration estimates, hand-chained waits. Gauntlet has the ledger (what is stale or never run) and per-case `durationMs`, but nothing turns them into a queue. Owner request 2026-11-26 in the consumer session: "maybe useful to suggest, planning for nights run". Consumer: 𖣂 nerv runs its campaigns through `tools/gauntlet.mjs` and would call these commands from its own scheduler; coordinator:F-020 (process freeze) is a reference only, and this is a feature record with no new rule, procedure or check. |
| **Reproduce** | `gauntlet --help` has no command that proposes a run order for a time window; a night is queued with ad hoc shell. |
| **Check** | `gauntlet night-plan` proposes, from the ledger, saved timing history and `limits-night.json`, an ordered sequential queue that ends before the window end (default 01:00-07:00) with owner priorities (for example Italian coverage) applied, names a missing profile, pack or limits file before showing it, and runs nothing; a runner executes only an approved plan, one stage at a time, with an end-time guard and model unloading between stages, writes one report per stage and never touches the ledger; a morning summary lists what ran, what was skipped and the exact `gauntlet ledger` commands to merge reviewed reports; a test across planner, runner and summary on fake runtimes and a fake clock passes; the owner has approved and reviewed one real night. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | Who | PRs |
|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-036-t09"></a>F-036-T09 — Owner approves a first real night plan and reviews the morning report | 0.5 h | 0 h | 0.5 h agent + 0.5 h owner | Ready | runner-and-tools | 🤖 [🧑‍🔧](MAC-PROFILES.md) | PR #231 owner answers 2026-12-21 |
| 🟢 Small | **Total** | 8.5 h | 0 h (0 of 9 steps recorded) | 0.5 h agent + 0.5 h owner | 8 of 9 completed | | | |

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
| PR / evidence | Steps: F-036-T01: PR #133 night lessons; PR #147 implemented and verified · F-036-T02: PR #147 implemented and verified · F-036-T03: PR #147 implemented and verified · F-036-T04: PR #147 implemented and verified · F-036-T05: PR #147 implemented and verified · F-036-T06: PR #133 night lessons; PR #147 implemented and verified · F-036-T07: PR #147 implemented and verified · F-036-T08: PR #147 implemented and verified · F-036-T09: PR #231 owner answers 2026-12-21. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### <a id="f-037"></a>[✨ F-037](#top)

**cad-3d: small-drone component cases with exact dimensions**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2.25 h agent + 0.5 h owner | `blueprints:F-001-T10` | — | 🤖 | — | — |

💻 **→** Next: F-037-T03 — Night run of the drone-part cases on local models (Implemented; verification pending).

| | |
|---|---|
| **Issue** | The cad-3d pack has four generic parts (L-bracket, spacer, flanged bushing, tray). The owner prints components for small multirotor and fixed-wing drones, where a part is only useful if hole patterns, diameters and angles are exact; no case measures that. |
| **Reproduce** | `examples/cad-3d-v1.json` has no case with a mounting pattern (for example 30.5 x 30.5 mm, M3) or a tilt angle. |
| **Check** | About eight new cad-3d cases (regression and holdout), about half with Italian prompts: flight-controller stack plates and spacers (30.5 and 20 mm patterns), a motor mount (16 x 16 and 19 x 19 mm, M2/M3), a camera mount tilted at a stated angle, an antenna tube holder, a battery strap plate with slots; the grader checks hole centres and diameters, angles, outer size, a closed solid and a minimum wall, proven by fixtures; a night run on local models is recorded; the owner prints and fits the two best parts. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | PRs |
|---|---|---|---|---|---|---|---|---|---|
| 🟢 Small | <a id="f-037-t03"></a>F-037-T03 — Night run of the drone-part cases on local models | 0.75 h | 0 h | 0.75 h | Implemented; verification pending | — | [F-037-T04](#f-037-t04), [F-037-T06](#f-037-t06) | packs | PR #139 plan; PR #197 drone-part run on four local models; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #231 owner answers 2026-12-21 |
| 🟢 Small | <a id="f-037-t07"></a>F-037-T07 — Full-pack night run of the cad-3d pack on local models, for the ledger | 1 h | 0 h | 1 h | Ready | — | — | packs | PR #231 recorded from the owner's answer |
| 🟢 Small | <a id="f-037-t04"></a>F-037-T04 — Owner print check of the two best generated parts | — | 0 h | 0.5 h owner | Planned | [F-037-T03](#f-037-t03) | — | packs | PR #139 plan; PR #198 swap assumption |
| 🟢 Small | <a id="f-037-t06"></a>F-037-T06 — Evaluate whether the owner's printed AOS 5 STLs are useful as references for the drone-part cases | — | 0 h | 0.5 h | Planned | [F-037-T03](#f-037-t03), `blueprints:F-001-T10` | — | packs | PR #198 recorded; PR #208 queue GBP: still blocked; PR #222 recorded |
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

[Full notes & evidence](work/records/F-037.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-037-T01: PR #139 plan; PR #148 cad-3d drone-part design · F-037-T02: PR #139 plan; PR #148 cad-3d v1.1 drone cases and geometric grader · F-037-T03: PR #139 plan; PR #197 drone-part run on four local models; PR #221 closing sweep 2026-12-16; PR #226 closing sweep 2026-12-21; PR #231 owner answers 2026-12-21 · F-037-T04: PR #139 plan; PR #198 swap assumption · F-037-T05: PR #197 opened by the F-037-T03 run; PR #202 implemented; awaiting CI; PR #221 closing sweep 2026-12-16 · F-037-T06: PR #198 recorded; PR #208 queue GBP: still blocked; PR #222 recorded · F-037-T07: PR #231 recorded from the owner's answer. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

</details>

---

### <a id="f-038"></a>[✨ F-038](#top)

**mesh-generation-v1: image and text to 3D mesh pack**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 1.25 h agent + 0.5 h owner | — | — | 🤖 | — | — |

💻 **→** Next: F-038-T02 — Agent: install the chosen image-to-3D generator and run one example (Ready).

| | |
|---|---|
| **Issue** | No pack measures image-to-3D or text-to-3D generators (for example TRELLIS.2 or Hunyuan3D 2.1 running locally through ComfyUI). The owner wants game and web assets (avatars, props) and organic printable shapes (for example a drone canopy); quality today is judged by eye only. |
| **Reproduce** | The index maps no case to mesh generation; F-021 covers 2D images only. |
| **Check** | A recorded design decision (runtime, generators, grader), then a runner and grader as decided and examples/mesh-generation-v1.json: valid glTF/GLB with a texture, a closed mesh where the case asks for printing, triangle count and file size within a stated web/game budget, silhouette agreement with the input image from the same view, size after scaling, and the F-021 vision judge for appearance; text-to-3D as text-to-image then image-to-3D; a night run recorded and an owner visual review. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-038-t02"></a>F-038-T02 — Agent: install the chosen image-to-3D generator and run one example | 0.5 h | 0 h | 0.5 h | Ready | — | [F-038-T05](#f-038-t05) | packs | 🤖 | PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21 |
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
| PR / evidence | Steps: F-038-T01: PR #139 plan; PR #148 mesh-generation.md decision draft for owner approval; PR #211 decision recorded · F-038-T02: PR #139 plan; PR #159 owner check became agent work; PR #231 owner answers 2026-12-21 · F-038-T03: PR #139 plan; PR #211 queue GA2: runner and deterministic grader; PR #220 derived closing 2026-12-16 · F-038-T04: PR #139 plan; PR #211 queue GA2: cases; PR #220 derived closing 2026-12-16 · F-038-T05: PR #139 plan · F-038-T06: PR #139 plan · F-038-T07: PR #171 added at the 13.1.1 reconcile from the record's Decision cue · F-038-T08: PR #211 follow-up recorded; PR #217 queue GA3: appearance judge; PR #220 derived closing 2026-12-16. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

</details>

---

### <a id="f-039"></a>[✨ F-039](#top)

**aero-design-v1: fixed-wing and solar UAV design calculations**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 1.5 h | — | — | 🤖 | — | — |

💻 **→** Next: F-039-T05 — Night run of the aero pack on local models (Ready).

| | |
|---|---|
| **Issue** | No pack measures whether a model can do the physics of a small autonomous fixed-wing aircraft, including solar ones: sizing ratios, stability and energy balance. The owner wants to use local models for that design work, so wrong numbers must be caught. |
| **Reproduce** | The index has no case that grades a numeric engineering calculation against a reference within a tolerance. |
| **Check** | A design decision, a deterministic reference calculator and grader (answers as structured JSON numbers, each within a stated tolerance), and examples/aero-design-v1.json: wing area, span, aspect ratio, mean aerodynamic chord and wing loading; stall and cruise speed from a lift coefficient; Reynolds number; centre of gravity, neutral point and static margin; horizontal and vertical tail volume coefficients; drag polar, required power and thrust-to-weight; battery endurance and range; solar energy balance (panel area and efficiency, irradiance by latitude and season, MPPT and storage for the night); plus wing rib and spar geometry cases reusing the cad-3d grader; a night run recorded and an owner review of realism. |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Depends on | Unlocks | Areas | Who | PRs |
|---|---|---|---|---|---|---|---|---|:---:|---|
| 🟢 Small | <a id="f-039-t05"></a>F-039-T05 — Night run of the aero pack on local models | 0.75 h | 0 h | 0.75 h | Ready | — | [F-039-T06](#f-039-t06) | packs | 🤖 | PR #139 plan; PR #231 owner answers 2026-12-21 |
| 🟢 Small | <a id="f-039-t06"></a>F-039-T06 — Results summary: which model to trust for which calculation | 0.75 h | 0 h | 0.75 h | Planned | [F-039-T05](#f-039-t05) | — | packs | ⏳ 🤖 | PR #139 plan |
| 🟡 Medium | **Total** | 6 h (5 of 6 steps) | 0 h (0 of 6 steps recorded) | 1.5 h | 4 of 6 completed | | | | | |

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
| PR / evidence | Steps: F-039-T01: PR #139 plan; PR #148 aero-design.md design · F-039-T02: PR #139 plan; PR #148 numeric tolerance grader and aero calculator · F-039-T03: PR #139 plan; PR #148 aero-design-v1 pack and NACA rib cases · F-039-T04: PR #139 plan; PR #231 owner answers 2026-12-21 · F-039-T05: PR #139 plan; PR #231 owner answers 2026-12-21 · F-039-T06: PR #139 plan. — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-28 |
| Verification | Pending |
| Reviewed | 2026-11-28 |

</details>

---

### <a id="f-041"></a>[✨ F-041](#top)

**Evaluate FreeHand, a minimal agent harness, against Claude Code**

| Status | Priority | Effort | Remaining | Depends on | Unlocks | Agent | Procedures | Decisions |
|---|---|---|---|---|---|:---:|:---:|:---:|
| 🔴 Open | 🔹 P3 | 🟡 Medium | 2 h | — | — | 🤖 | — | — |

💻 **→** Next: F-041-T01 — Evaluate FreeHand against Claude Code on Gauntlet cases, and read EvalOpt and SkillOpt (Ready).

| | |
|---|---|
| **Issue** | Owner 2026-12-09 in a 𖣂 NERV session, on [FreeHand](https://microsoft.github.io/FreeHand/) (Microsoft Research, MIT, alpha, December 2026): "Gauntlet evaluation ok". FreeHand gives a model one bash tool, a prompt of about 200 words and control of its own context; its paper ([arXiv 2612.02442](https://arxiv.org/abs/2612.02442)) reports that it beats first-party harnesses with frontier models but not with weaker ones. No Gauntlet run compares harnesses today, only models. |
| **Reproduce** | The Gauntlet ledger has no entry that runs the same case under two harnesses. |
| **Check** | F-041-T01: the same 3 to 5 Gauntlet cases run under FreeHand and Claude Code, with one hosted and one local model, in disposable folders; results in the ledger and a short report in docs/ that also says what EvalOpt and SkillOpt offer Gauntlet's judging and 🦺 Harness skills (proposals only). |

**Feature steps**

| Effort | Step | Estimate | Actual | Remaining | Status | Areas | PRs |
|---|---|---|---|---|---|---|---|
| 🟡 Medium | <a id="f-041-t01"></a>F-041-T01 — Evaluate FreeHand against Claude Code on Gauntlet cases, and read EvalOpt and SkillOpt | 2 h | 0 h | 2 h | Ready | runner-and-tools | PR #165 recorded; PR #205 queue G: reading part; runs pending; PR #231 owner answers 2026-12-21 |
| 🟡 Medium | **Total** | 2 h | 0 h (0 of 1 steps recorded) | 2 h | 0 of 1 completed | | |

<details>
<summary>Next action, estimates and evidence</summary>

[Full notes & evidence](work/records/F-041.md)

| Field | Value |
|---|---|
| PR / evidence | Steps: F-041-T01: PR #165 recorded; PR #205 queue G: reading part; runs pending; PR #231 owner answers 2026-12-21. — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-09 |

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
| Reviewed | 2026-12-02 |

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

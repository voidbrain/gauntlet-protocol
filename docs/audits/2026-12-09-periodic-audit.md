# Audit: periodic full audit (2026-12-09)

- **Baseline:** `229073a1e7f3144132a423dc058287b1f4eb9fe9` (`main`, after PR #164).
- **Kind:** Full eight-area periodic audit, following [the 2026-12-01 audit](2026-12-01-periodic-audit.md) at `5834c6986ebd6d607cfd22c40b6cfc2a199ef78a`.
- **Trigger:** the 7-day audit interval passed; `check:audits` failed every PR (open PR #165) and the 2026-12-08 Maintenance freshness run. The owner approved this audit on 2026-12-09.
- **Scope and method:** reviewed what changed since the last baseline (22 merged PRs, #141 to #164; `src/` catalog, engine, index, night-plan, night-runner, numeric and scout; `bin/gauntlet.mjs`; new packs under `examples/`). Ran the static, tooling, build, coverage, index, harness, backlog and maintenance checks. Ran one live, read-only `gauntlet scout`. Read all 21 active records. "Checked" means inspected, not defect-free.

## Per-area results

### code
Reviewed the `src/` and `bin/` changes listed above. There are no TODO or FIXME markers in `src/` or `bin/`. `format:check`, `lint`, `typecheck`, `build` and `check:tooling` pass.
- **Limits:** no live model or live Docker run.

### logic
Traced `gauntlet scout` end to end with a live run. The run read public metadata only and downloaded nothing. The profile was a 36 GB darwin arm64 machine with a unified-memory GPU, with `--limit=25 --json`:
- It returned 25 candidates in 21 groups, from 0 source errors.
- Every candidate has `sizeBasis: unknown`, so none fits the machine.
- All 25 are Hugging Face uploads from the hour before the run, and two have `task: null`.
- Candidates with licence `unknown` are listed, because `allowUnknownLicence` defaults to true (`src/scout.ts:336`).

B-010's Check (a rerun lists sized, grouped, ranked text models) therefore fails, although B-010-T01's fixture tests pass. Also reviewed: the night-plan window parsing (`src/night-plan.ts:520`), and the B-007 and B-008 fixes against their closed records.
- **Limits:** the night runner was checked through fixtures only.

### tests
Ran `npm run test:coverage` on Node 26:
- 183 tests: 176 pass, 0 fail, 7 skipped. The skipped ones need `arduino-cli` with pinned cores or a container engine; CI runs the container ones.
- Coverage on `src/` (15 files): 95.0% lines, 84.2% branches. In the last audit it was 95.7% lines and 85.3% branches on 11 files. `coverage-table --check` passes.

Unlike the last audit, there was no `cad-3d` timeout flake.
- **Limits:** fakes and fixtures only. Scout's fixtures do not match what the live listing returns, which is why B-010 passed its tests and failed live.

### documentation
`README.md`, `docs/PROTOCOL.md`, `docs/test-index.md` (`check:index`), `docs/agents/impact-map.md` (`check:impact`) and `docs/guides/project-packs.md` (F-034) were checked. PROTOCOL's "Model-candidate scout" section describes sizing and ranking that the live run did not deliver; this is tracked on B-010-T02.
- **Limits:** no media or recorded guides in scope.

### harness
`check:rules`, `check:rule-load`, `check:maintenance`, `check:integrations`, `check:harness` and `check:queue` pass. Two gaps:
- `.harness.json` names 🦺 Harness **10.27.0** while the template is at **12.5.0**, with two majors in between (11.0.0 and 12.0.0). No record tracked this.
- `npm run check:archive-recap` fails: "F-001: archived record has no closing date". It is not in Gauntlet's CI yet; 🦺 Harness:F-135 adds the archive check to every project's CI, so it will fail after the reconcile unless the date is added.
- **Limits:** the behaviour runner was not invoked; `reconcile-preview` was not run (F-042-T01 does it).

### security
`src/scout.ts` allows HTTPS only, to `huggingface.co` and `ollama.com`; it uses `redirect: 'error'` and sends no credentials. No secret patterns appear in tracked files. `npm audit --omit=dev` reports 0 vulnerabilities.
- **Limits:** static inspection only. The open FreeHand evaluation (F-041, PR #165) will run a tool that has no sandbox; its step confines it to disposable folders with no tokens.

### delivery
`npm run ci:status` reports all 22 PRs merged since the last audit (#141 to #164) as merged on green CI. On main:
- the Scheduled run of 2026-12-09 succeeded;
- the Maintenance freshness run of 2026-12-08 failed on the stale audit that this report refreshes.

The package is at 0.11.1 and the newest tag is `v0.11.1`. Four pack releases are still open steps: F-021-T05, F-023-T02, F-024-T02 and F-025-T02. CI still checks out `project-harness` at `v8.6.0` (`.github/workflows/ci.yml:22`), carried over from the last audit.
- **Limits:** no release cut in this audit.

### backlog
Read all 21 active records and 125 task files; `check:work` and `check:backlog` pass.
- `check:work` warned that B-010 had all its steps closed. It is now reopened with **B-010-T02**, because its Check failed live.
- **F-042** is opened for the harness gap.
- Verified steps (B-006-T01 and T02, F-021-T08 and T09) wait on their records' remaining steps: B-006-T03 is a real-model re-measure and F-021-T05 a release.
- **Limits:** owner steps (F-036-T09, F-037-T04, F-038-T06, F-039-T04, F-040-T03) and real-model runs stay open.

## Findings

| Classification | Area / location | Evidence | Impact / confidence | Recommendation / next action | Owning ID / rationale |
|---|---|---|---|---|---|
| Confirmed defect | logic (`src/scout.ts`) | Live scout at this baseline: 25 of 25 size unknown, none fits a 36 GB Mac, newest uploads first, two without a task | Medium / High | Record a live-shaped response as a failing test, then read sizes from the model's files; rerun live | B-010-T02 |
| Clue or hypothesis | logic (`src/scout.ts:336`) | Unknown-licence candidates are listed by default | Low / Medium | Decide the default with a test as part of the fix | B-010-T02 |
| Maintenance lag | harness (`.harness.json`) | 10.27.0 against template 12.5.0 | Medium / High | Reconcile, with a fresh-context review | F-042-T01 |
| Confirmed defect | harness (`docs/archive/backlog-2026.md`) | `check:archive-recap`: F-001 has no closing date | Low / High | Add F-001's closing date from its archived evidence (PR #2) as a dated line during the reconcile | F-042-T01 |
| Annotation / context | delivery (`.github/workflows/ci.yml:22`) | `project-harness` checkout pinned at `v8.6.0` | Low / High | Refresh during the reconcile | Report-only (F-042-T01 covers workflow pins) |
| Annotation / context | tests | B-010-T01 fixtures passed while the live listing failed | Low / High | Fixture responses for external listings should be recorded from a real response | B-010-T02 context |

Prior findings: B-007 and B-008 (2026-12-01) were fixed in #145 and #146 and closed in #164. The `cad-3d` timeout clue did not recur.

## Checks performed

- `npm run format:check`, `lint`, `typecheck`, `build`, `check:tooling`
- `npm run test:coverage`, `node tools/lcov-summary.mjs`, `node tools/coverage-table.mjs --check`
- `npm run check:index`, `check:rules`, `check:rule-load`, `check:work`, `check:backlog`, `check:impact`, `check:maintenance`, `check:integrations`, `check:harness`, `check:dependencies`, `check:queue`, `check:archive-recap` (fails, F-042-T01)
- `node bin/gauntlet.mjs scout --machines=<36 GB darwin arm64 profile> --limit=25 --json` (live, read-only)
- `npm run ci:status -- 141 … 164`, `npm audit --omit=dev`

## Remaining risks and next actions

- B-010-T02: make the live scout useful before the owner's F-040-T03 run.
- F-042-T01: reconcile to 🦺 Harness 12.5.0, including the archive date.
- PR #165 (F-041) reruns its checks once this audit merges.
- No audit guarantees that all defects or dead code have been found.

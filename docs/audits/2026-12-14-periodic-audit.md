# Audit: periodic full audit, 2026-12-14

## Baseline

Commit `814b0aa1766a0419786e07b037c949af5d18100f` (`main`, after the closing sweep #192); full audit (code, logic, tests, documentation, harness, security, delivery, backlog). Follows [the 2026-12-09 audit](2026-12-09-periodic-audit.md) at `229073a1`.

## Scope and method

What changed since the last baseline (35 merges, #165 to #192: the json-match and tool-call graders, `new-pack`, tool definitions, harness reconciles 13.1.1 to 14.2.1, packs and records), every repository check on a fresh `npm ci`, `npm run test:coverage`, `npm audit`, code-scanning and Dependabot alerts, the Actions runs of 2026-12-14, and every active record and step after the closing sweep. Earlier evidence reused: the 2026-12-09 live scout result, still owned by B-010-T02 (open PR #189). Checked means inspected, not defect-free.

## Results

| Area | Result | Evidence | Limits |
|---|---|---|---|
| code | checked | `format:check`, `lint`, `typecheck`, `build`, `check:tooling`, `check:source-sizes`, `check:conflict-markers` pass; no TODO or FIXME in `src/` or `bin/`. Read the code changed since the 2026-12-09 baseline (35 merges, #165 to #192): new `src/json-match.ts`, `src/tool-call.ts`, `src/new-pack.ts`, `src/tools.ts`, and the changes to `src/index.ts`, `catalog.ts`, `runtimes.ts`, `scout.ts`, `bin/gauntlet.mjs`. Inputs are validated with size bounds; the unordered matcher is polynomial (augmenting paths); schema references are refused. | Read by risk, not line by line; no live model or Docker run. |
| logic | checked | Traced the json-match grader (ignore, numbers, unordered paths) and the tool-call grader (one call with exact arguments, or a refusal) from expectation validation to the failure list: failures name paths and check kinds only, never candidate values. B-010 (live scout sizes) is in work on open PR #189 (B-010-T02). | No live scout rerun (B-010-T02 owns it); night runner through fixtures only. |
| tests | checked | `npm run test:coverage` on the owner's Mac at load average 35: 235 tests, 225 pass, 3 fail, 7 skipped. The 3 failures (cad-3d.test.ts:132, coding-runner.test.ts:185 and :348) all grade through the fake container engine with a 1000 ms case timeout and got `timeout`; both files pass when run alone (14 pass, 7 skipped). CI on main is green on every run of 2026-12-14. Finding 1, B-013. | Coverage figures not taken locally (the run failed before the summary); CI runs `test:coverage`. Fakes and fixtures only. |
| documentation | checked | `check:index` and `check:impact` pass; `docs/PROTOCOL.md` describes json-match and tool-call; README documents `gauntlet new-pack`, which matches `bin/gauntlet.mjs --help`. | No media or recorded guides in scope. |
| harness | checked | `check:harness`: on template v14.2.1 (latest tag), copied files match, push guard installed; `check:rules`, `check:rule-load`, `check:maintenance`, `check:integrations`, `check:archive-recap` pass. The 2026-12-09 harness gap (10.27.0) is closed by the reconciles in #171 to #190. | Behaviour runner not invoked; template content not reviewed here. |
| security | checked | `npm audit --omit=dev`: 0; no open code-scanning or Dependabot alert; `check:licences` and `check:threat-map` pass. Open PR #193 records B-012 (subprocess runners run unisolated as the calling user, an owner decision); not duplicated here. | Static inspection only; no penetration test. |
| delivery | checked | Main CI, Push on main and Backlog views green on every 2026-12-14 commit. PR CI failures of the day are in-flight work (a PR-record check before the PR number was named, a type error on a PR branch), not main. Package and newest tag are both 0.11.1; five release steps are unblocked and open (finding 3). | No release cut in this audit. |
| backlog | checked | After the 2026-12-14 closing sweep (#192): 20 records and 137 steps read (37 open); `check:work`, `check:backlog`, `check:overlap`, `check:dependencies`, `check:queue` pass. Findings 2, 4 and 5; B-013 opened (no earlier record for this flake: records, tasks and archive searched for flake and timeout). Five step categories corrected here. | Owner steps (F-036-T09, F-038-T07, F-039-T04, F-040-T03) not re-checked with the owner. |

## Findings

| # | Classification | Area, location | Evidence | Impact, confidence | Recommendation | Owner |
|---|---|---|---|---|---|---|
| 1 | Confirmed defect | tests: `test/cad-3d.test.ts:132`, `test/coding-runner.test.ts:185`, `:348` | Full suite at load average 35: 3 fail with `timeout`; the same files alone pass; CI green | Local runs on the busy owner machine go red for no product reason, and agents may chase it. High | Failing-first change so the fake-engine tests do not race process start | B-013 |
| 2 | Annotation (stale state) | backlog: F-042-T01 | `.harness.json` 14.2.1; `ci.yml:82` runs `check:archive-recap`, which passes; project-harness:F-139-T04 closed | Done work shows as open. High | Confirm the review evidence and close at the next sweep | F-042 |
| 3 | Annotation | delivery: `package.json` 0.11.1, tag v0.11.1 | F-021-T05, F-023-T02, F-024-T02, F-025-T02, F-032-T02 all have their dependencies closed | Merged packs and json-match are not in a tagged release. High | Cut one release covering them | those steps |
| 4 | Annotation (stale state) | backlog: F-082-T01 | `implemented`, PR #190 merged on green CI | Closable. High | Close at the next sweep | F-082 |
| 5 | Confirmed defect, fixed here | backlog: five step files | Night runs and owner checks carried `category: code` | An agent queue could pick a step only the owner or a night run can do. High | Fixed in this PR | report-only |

Prior findings: B-010-T02 (2026-12-09) is in work on #189; F-042-T01 (2026-12-09) is finding 2; the archive closing-date defect is fixed (`check:archive-recap` passes); the `project-harness` checkout pin moved with the reconciles.

## Recommendations

B-013 first (cheap, stops false local failures), then one release for finding 3, then close F-042-T01 and F-082-T01 in the next sweep. B-012 (#193) needs the owner's decision on subprocess runner isolation.

## Backlog references

B-013 (new), B-010-T02, B-012 (open PR #193), F-042-T01, F-082-T01, F-021-T05, F-023-T02, F-024-T02, F-025-T02, F-032-T02, F-037-T03, F-037-T04, F-038-T05, F-038-T06, F-039-T05.

## Checks performed

`npm ci`; `format:check`, `lint`, `typecheck`, `build`, `check:tooling`, `check:index`, `check:rules`, `check:rule-load`, `check:impact`, `check:maintenance`, `check:integrations`, `check:harness`, `check:dependencies`, `check:queue`, `check:archive-recap`, `check:source-sizes`, `check:conflict-markers`, `check:threat-map`, `check:licences`, `check:overlap`, `check:work`, `check:backlog`; `npm run test:coverage` (3 load failures) and the two files alone (pass); `npm audit --omit=dev`; code-scanning and Dependabot alerts via `gh api`; Actions runs of 2026-12-14.

## Remaining risks and next actions

No live model, Docker or scout run in this audit; owner steps stay open. No audit guarantees that all defects or dead code have been found.

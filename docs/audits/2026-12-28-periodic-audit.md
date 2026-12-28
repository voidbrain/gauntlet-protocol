# Audit: periodic full audit, 2026-12-28

## Baseline

Commit `5c646a3d17d92087d501099fd80bd02b2e9badff` (`main`, after #262); full audit (code, logic, tests, documentation, harness, security, delivery, backlog). It follows [the audit of 2026-12-20](2026-12-20-periodic-audit.md) at `1d5eeaf`.

## Scope and method

What changed since that baseline: 28 merges, #223 to #262. In the product these are the night plan and runner (B-016, B-019, B-020, B-022, F-093), the scout's sizes and context memory (B-014, B-015, B-017), the look at the model server's process, and the case list of a run. No pack, runner or grader under `examples/` changed; for these the reading of 2026-12-20 and before still stands, and it was not repeated.

- Read in full: the whole difference in `bin/` and `src/`, the graders for numbers, JSON, tools, rubric, text and yes/no answers, and the CI workflow. The rest of `src/` only where the changes touch it.
- #264 (F-091-T01, head `df6fd0ec`) was open: its difference was read, and its reading of picture files was tried with twelve files and eleven paths, as part of the security area.
- Suspected defects were run in throwaway probes outside the repository. Every check named below ran on this Mac with Node 26; CI uses Node 24.
- All active records and their steps were read.

## Results

| Area | Result | Evidence | Limits |
|---|---|---|---|
| code | checked | `build`, `typecheck` and `check:fast` (format, lint, tooling, licences, threat map and records) pass. No TODO, FIXME, `@ts-ignore` or `@ts-nocheck` in `src/` and `bin/`. Two small defects: G1 and G2. | Read by risk: the difference and the graders, not every line. |
| logic | checked | Followed: a plan's case list through `night-run`, the child run and its report; the status of a stage (passed, measured, failed, skipped); a timed-out case charged at its full reserved reply, and the stop after three in a row; a server whose process cannot be read. The code does what the night guide says. A resumed run loses the note about an unread server: known, B-022-T02. | No night was run, and no model. |
| tests | checked | After a build, `test:coverage`: 356 tests, 349 pass, none fails, 7 are skipped because they need a container or a tool that is not here. Coverage: 96.2 % of lines, 88.1 % of branches (95.4 % and 86.0 % on 2026-12-20). The changed behaviour of the night runner, the scout and the server look has tests of its own. | Invented data only: no real model, device or container run. |
| documentation | checked | `check:index` and `check:impact` pass. The night guide's list of what `night-run` does was compared with the changed code, and PROTOCOL's part on pictures with #264: both agree. The register of audits lacked the audit of 2026-12-20; added. | The other guides were not compared again. |
| harness | checked | `check:rules`, `check:maintenance`, `check:rule-load`, `check:integrations` and `check:archive-recap` pass. The project is on Harness 14.14.0 and the template on 14.16.0, and the skills review of 2026-11-24 is past its 30 days (G4). | The template belongs to its own project. |
| security | checked | `npm audit` finds nothing, and `check:licences` and `check:threat-map` pass. No open alert for dependencies, code or secrets. Model calls go to this machine only. The scout reads two fixed hosts over https, with limits on size, time and number of pages. Pictures in #264: a link, a folder, a missing or changed file and a path that leaves the pack's folder are refused before any model call, and the paths are refused already by `validate`; a pack folder that is itself a link works. One point: the size limit comes after the reading (G1). | Reading and probes, no penetration test. Runners outside the container have no isolation: accepted by the owner on 2026-12-14. |
| delivery | checked | CI, CodeQL and Backlog views are green for every merge since 2026-12-22, and the daily maintenance run until 2026-12-27; since then every pull request fails at the audit check until this report lands. The newest release is 0.13.0 of 2026-12-15: the 28 merges after it are not released, and the changelog does not name them yet; B-022-T03 waits for that release. Main's merge settings differ from the sibling projects (G3). | No release was made. |
| backlog | checked | 13 active records. F-093-T01 is closed; #261 and #262 are merged with green CI, and #263 closes three steps. B-019-T01, B-020-T01, B-021-T01 and T02, B-022-T01, F-037-T03, F-092-T01 and F-093-T02 are implemented and wait for someone who did not build them. The rest waits rightly: for an owner's look, for a night, or for another project. `check:work`, `check:backlog`, `check:queue`, `check:dependencies` and `check:overlap` pass. | The owner's steps were not asked about. No step was closed here. |

## Findings

| # | Classification | Area, location | Evidence | Impact, confidence | Recommendation | Owner |
|---|---|---|---|---|---|---|
| G1 | Confirmed defect | code: `src/runtimes.ts`, `imageMessages` | Probe on #264: a file of 1.5 GB named by a pack is read and hashed (0.8 s, 1.5 GB of memory) before it is refused | Low: the answer is right, the memory is wasted; the pack's own author names the file. High | Look at the size first | B-023 |
| G2 | Confirmed defect | code: `src/scout.ts`, `parseOllamaModelHtml` | Probe: 2,000, 10,000 and 40,000 tags take 0.03, 0.6 and 8.9 s | Low: only a broken or hostile page is so long. High | One pass over the tags | B-024 |
| G3 | Owner setting (ask first) | delivery: settings of `main` | `gh api`: no rule and no required check is shown, unlike the sibling projects | Medium: the working rules alone hold the check before a merge. High | The owner chooses | F-095 |
| G4 | Context (harness) | `.harness.json`, `docs/reviews/skills/` | `check:freshness` | Low. High | Reconcile and review | F-094 |
| G5 | Annotation | tests: `bin/gauntlet.mjs` needs `dist/` | Finding 1 of 2026-12-20 still holds: without a build first, the command-line tests fail | Low. By reading, not run again | None | report-only |

Prior findings (2026-12-20): 2 is done (#223, then 14.12.0 and 14.14.0), 3 and 4 are done (#224), 5 is done (#232, the review of #171). 1 stands as G5.

## Recommendations

Land this audit, then #264: nothing here speaks against it, and G1 can follow it. Then the owner's choice on G3.

## Backlog references

New: B-023 (G1), B-024 (G2), F-094 (G4), F-095 (G3). Read: B-022-T02, B-022-T03, F-091-T01 (#264), F-036-T10.

## Checks performed

`build`, `typecheck`, `check:fast`, `check:index`, `check:impact`, `test:coverage`, `check:work`, `check:overlap`, `check:dependencies`, `check:queue`, `check:archive-recap`, `check:integrations`, `check:rule-load`, `check:source-sizes`, `check:freshness`, `deps:audit`. All pass, except `check:freshness` for the audit that was due. Also `npm audit`, and through `gh api` the alerts, the settings of main and the runs on main.

## Deferred work

No product code was changed. The defects start with their own failing tests; the finished steps are left to the closing pass.

## Limits

No model, container, device or night run. An audit does not promise that every defect was found.

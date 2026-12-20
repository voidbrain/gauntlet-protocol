# Audit: periodic full audit, 2026-12-20

## Baseline

Commit `1d5eeafdcae7bd73758beab178377872699ef306` (`main`, after #222); full audit (code, logic, tests, documentation, harness, security, delivery, backlog). Follows [the 2026-12-14 audit](2026-12-14-periodic-audit.md) at `814b0aa1`.

## Scope and method

What changed since the 2026-12-14 baseline (`814b0aa1`): 30 merges, #189 to #222 — the vision pack (`src/vision-graders.ts`, the message-level `images` field and `imageMessages` in `src/runtimes.ts`, pack `vision@1.0.0`), the mesh-generation pack grader and runner (F-038), the search-memory scorer (`src/search-memory.ts`, F-079), the B-010-T02 live-scout change (`src/scout.ts`), the B-013 flake fix (#203), the 0.12.0 and 0.13.0 releases, and the 14.2.2 → 14.5.2 harness reconciles. Every repository check was run on a fresh `npm ci`; `npm run build` then `npm run test:coverage`; `npm audit --omit=dev`; code-scanning and Dependabot alerts via `gh api`; the Actions runs on `main`; and every active record and step. The changed source was read by risk: the new graders, the image path/hash/bounds handling, and the scout change in full. "Checked" means inspected, not defect-free.

Two reconciliation PRs are in flight at this baseline and are referenced where relevant: **#223** (F-042-T02, harness reconcile to 14.9.0) and **#224** (records-only backlog reconcile). This audit's findings reflect `main` at `1d5eeaf`, before those merge.

## Results

| Area | Result | Evidence | Limits |
|---|---|---|---|
| code | checked | `format:check`, `lint`, `typecheck`, `build`, `check:tooling`, `check:source-sizes`, `check:conflict-markers` all pass; no `TODO`, `FIXME`, `@ts-ignore` or `@ts-nocheck` in `src/` or `bin/`. Read in full the code changed since `814b0aa1`: `src/vision-graders.ts` (OCR + checklist), the `imageMessages` handler and `src/search-memory.ts`, plus the `src/scout.ts` change. Input is bounded and validated (OCR text ≤1000 chars, `maxEditRatio` 0–0.5; checklist 1–10 items with an id regex; the OCR oversize short-circuit caps the Levenshtein work at O(ref²)); grader failure strings carry ids/ratios only, never candidate text. | Read by risk, not line by line; no live model, Ollama, ComfyUI or Docker run. |
| logic | checked | Traced an image case end to end: `validatePack` requires each image `{path, sha256}` with `path` matching `^vision-v1/images/[a-z0-9-]+\.png$` and a 64-hex sha256, so `imageMessages` cannot be made to read outside `examples/`; it re-reads the file, re-checks the sha256 (missing/changed → `error` `Image hash mismatch`) and the PNG bounds (magic + IHDR width/height ≤1024, 24 B–512 KiB) before any model call. `gradeChecklist` guards the prototype with `Object.hasOwn`; `gradeOcr` cannot divide by zero (the reference is validated non-empty). `scoreSearchMemory` maps UNKNOWN/CONFLICT/other correctly. | No live scout, mesh or vision run; graders exercised through fixtures only. |
| tests | checked | With `dist/` built first, `npm run test:coverage`: **292 tests, 285 pass, 0 fail, 7 skipped** (80 s). Coverage: lines 95.35%, statements 95.35%, branches 86.02%, functions 92.84%. `check:threat-map` passes (every row cites a test or a gap record). CI runs `build` then `test:coverage` and is green on `main`. Finding 1 (a build-order ergonomics proposal). | Run without a prior `npm run build`, 15 tests fail with `ERR_MODULE_NOT_FOUND` on `dist/index.js` (finding 1); fakes/fixtures only, no real model or device. |
| documentation | checked | `check:index` (`Test index current`) and `check:impact` pass. `docs/PROTOCOL.md` describes the `ocr` and `checklist` graders and the message `images` handling in terms that match `src/vision-graders.ts` and `imageMessages` exactly (normalisation, `maxEditRatio` 0–0.5 default 0.1, oversize >4×, 1–10 items, bounded PNG, `error` reasons). README documents the current CLI. | No media or recorded guides in scope. |
| harness | checked | On this baseline `.harness.json` names **14.5.2** while the template is at **14.9.0**: `check:harness` lists ~18 copied tools and 9 agent pages updated and 4 adapted files to reconcile (session-start, audit, rule-load, work-items, merge-when-green, backlog pages …). `check:rules`, `check:rule-load`, `check:maintenance` (current, reviewed 2026-12-15, 8 outcomes), `check:archive-recap`, `check:integrations` pass. The push guard is adopted (not installed in this ephemeral clone). Finding 2; addressed by in-flight #223. | Template content not reviewed here; behaviour runner not invoked. |
| security | checked | `npm audit --omit=dev`: **0 vulnerabilities**. No open code-scanning alert (0) and no open Dependabot alert (0) via `gh api`. `check:licences` (allow-list clean) and `check:threat-map` pass. The image handler reads only path-validated files under `examples/`, hash- and bounds-checked before any call; evidence is written `wx`/`0600` under a `0700` dir and refuses `.git` paths; failure strings never leak candidate or reply text (`src/failures.ts`, `src/vision-graders.ts`). B-012 (subprocess runners run unisolated as the calling user, an owner decision) is archived. | Static inspection only; no penetration test, no live runtime. |
| delivery | checked | `CI`, `Push on main` and `Backlog views` are green on `1d5eeaf` (the latest `main` commit, 2026-12-16); `Maintenance freshness` is green daily through 2026-12-20. `package.json` is `0.13.0` and the newest tag is `v0.13.0` (#212), so the vision pack and `json-match` additions are in a published release — the 2026-12-14 finding 3 (untagged packs) is resolved. | No release cut in this audit; no live external service checked. |
| backlog | checked | 10 active records (B-006, B-010, F-035–F-042), read with their steps; `check:work`, `check:backlog`, `check:overlap`, `check:dependencies`, `check:queue` pass. Two records exceed the 1,500-token record budget (F-035 ~1,666, F-038 ~1,800) and B-006-T01/T02 linger in `verified` (findings 3, 4) — both addressed by in-flight #224. F-042-T01 stays `implemented` with no fresh-context review of #171 recorded (finding 5, carried from 2026-12-14). B-013 is archived (the 2026-12-14 flake finding is resolved, #203). | Owner steps (F-036-T09, F-037-T04, F-038-T06, F-039-T04, F-040-T03) not re-checked with the owner; live/owner evidence for B-010-T02 and F-037-T03 not re-run. |

## Findings

| # | Classification | Area, location | Evidence | Impact, confidence | Recommendation | Owner |
|---|---|---|---|---|---|---|
| 1 | Proposal | tests: `package.json`, `bin/gauntlet.mjs` | `bin/gauntlet.mjs` imports `dist/index.js`; `npm run test:coverage` without a prior `npm run build` fails 15 tests with `ERR_MODULE_NOT_FOUND`. CI builds first, so `main` is green. | A local run skipping the build gives confusing red tests, not a product defect. Low, high confidence | Add a `pretest`/`pretest:coverage` build (or a clear "build first" error), owner to decide whether to open a record | report-only (no owning record yet) |
| 2 | Annotation (harness drift) | harness: `.harness.json` | Names 14.5.2 while the template is 14.9.0; `check:harness` lists the updates. | Project runs older copied tools/rules until reconciled. High | Land the in-flight reconcile | F-042 (#223, F-042-T02) |
| 3 | Annotation (record budget) | backlog: `docs/work/records/F-035.md`, `F-038.md` | ~1,666 and ~1,800 tokens, over the 1,500 budget; `check:backlog` warns. | Over-long records; warning only. High | Move older evidence to `docs/archive/evidence-2026.md` | F-035, F-038 (#224) |
| 4 | Annotation (stale state) | backlog: `docs/work/tasks/B-006-T01.json`, `B-006-T02.json` | `verified` while siblings T03–T05 are `closed`; verified 2026-12-01 on merged #137. | "Verified is a transition" (closure.md); closable. High | Close to `closed` | B-006 (#224) |
| 5 | Annotation (review owed) | backlog: `docs/work/tasks/F-042-T01.json` | `implemented`; no fresh-context review of #171 (the 13.1.1 reconcile) recorded on the PR or in F-042. Carried from the 2026-12-14 audit (finding 2). | A reconcile landed without the review its acceptance asks for. Medium | Record a fresh-context review of the reconcile, or a step for it, before closing F-042 | F-042 |

No new confirmed product defect was found in this audit. Code, logic and security are clean on the inspected changes; findings 2–4 are addressed by the two in-flight reconciliation PRs and finding 5 is a carried review obligation.

## Recommendations

Land #223 (harness 14.9.0) and #224 (records) to clear findings 2–4. Resolve finding 5 (the #171 fresh-context review) before F-042 closes. Finding 1 is a cheap ergonomics improvement for the owner to weigh.

## Backlog references

F-042 (#223, F-042-T02; finding 2, 5), F-035 (#224; finding 3), F-038 (#224; finding 3), B-006 (#224; finding 4), B-010-T02, F-037-T03; resolved since 2026-12-14: B-013 (#203, archived), the untagged-packs finding (v0.13.0 #212), the five step-category corrections (#192).

## Checks performed

`npm ci`; `npm run build`; `format:check`, `lint`, `typecheck`, `check:tooling`, `check:index`, `check:impact`, `check:rules`, `check:rule-load`, `check:harness`, `check:maintenance`, `check:archive-recap`, `check:integrations`, `check:threat-map`, `check:licences`, `check:source-sizes`, `check:conflict-markers`, `check:work`, `check:backlog`, `check:overlap`, `check:dependencies`, `check:queue`; `npm run test:coverage` (292 tests, 285 pass, 0 fail, 7 skipped); `npm audit --omit=dev` (0); code-scanning and Dependabot alerts via `gh api` (0/0); Actions runs on `main` via `gh run list`.

## Deferred work

No live model, Ollama, ComfyUI, mesh, scout or Docker run (owner/host-gated). Owner steps and B-010-T02 / F-037-T03 live evidence not re-run. Template content not reviewed (belongs to the harness repository's own audit).

## Limits

An audit reviews evidence; it does not guarantee that all defects or dead code have been found. Static inspection and deterministic fixtures only; no model, device or penetration testing. Findings reflect `main` at `1d5eeaf` before #223/#224 merge.

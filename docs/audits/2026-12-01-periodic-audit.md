# Audit: periodic full audit (2026-12-01)

- **Baseline:** `5834c6986ebd6d607cfd22c40b6cfc2a199ef78a` (`main`, after PR #140).
- **Kind:** Full eight-area periodic audit (superseding freshness of `docs/audits/2026-11-22-v10-2-reconcile.md` at `43f914cc375c702fdc027f595f7cf1f0064e1037`).
- **Scope and method:** Reviewed changes merged since 2026-11-22 (`src/rubric.ts`, `src/defects.ts`, `src/catalog.ts`, `src/engine.ts`, `src/index.ts`, and domain packs/runners under `examples/`), ran static, tooling, build, index, coverage, CLI smoke, harness, backlog and maintenance checks, inspected all 19 active backlog records and reconciled PRs #132–#140. Checked means inspected, not defect-free.

## Per-area results

### code
Reviewed `src/` (11 TypeScript modules, including new `src/rubric.ts` and `src/defects.ts`) and `bin/gauntlet.mjs`; no TODO/FIXME stubs found in `src/` or `bin/`. `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm run check:tooling` pass with zero errors.
- **Limits:** `examples/` runner scripts are JS checked by ESLint/Prettier and contract tests; no live model or live Docker execution run in this audit.

### logic
Reviewed deterministic graders (`gradeRubric`, `gradeJsonRubric`, `gradeDefects`), validation bounds, CLI `validate` and `plan` smoke paths (confirming `modelCallsAuthorized: false` by default), and `examples/image-generation-v1/comfy.mjs` repeat-seed logic (`repeatSeed`). Open logic bugs `B-007` (token totals validation vs producer on errored/resumed runs, undocumented not-run cascade) and `B-008` (cad-3d build case adapter error without cause) remain tracked.
- **Limits:** Deterministic fixture checks only; real-model runs are explicitly excluded.

### tests
Ran full suite (`npm run test:coverage` on Node 24) and standalone checks: 144/145 passed in the full parallel coverage run, with 1 timeout flake on `test/cad-3d.test.ts:121` (`timeoutMs: 1000` with `fake-docker.mjs` under heavy parallel coverage load; passes standalone). Coverage on `src/` (11 files): 95.7% lines, 95.7% statements, 85.3% branches, 89.9% functions (`coverage-table.mjs --check` passes).
- **Limits:** Fake providers, fake ComfyUI/Ollama loopback servers and fake Docker fixtures; no live inference or real-hardware acceptance.

### documentation
Checked `README.md`, `docs/PROTOCOL.md`, `docs/test-index.md` (`npm run check:index` passes across all 15 packs), `docs/agents/impact-map.md` (`npm run check:impact` passes), and `docs/audits/README.md`.
- **Limits:** Operational night logs (`docs/NIGHTS.md`) are updated by separate night-plan PRs (e.g. PR #141).

### harness
Ran `check:rules` (43 procedure docs, zero stray never/ask-first rules), `check:rule-load` (within budgets), `check:maintenance` (receipt reviewed 2026-11-26, 4 outcomes, 0 candidates), `check:integrations` (0 MCP recommendations valid), and `check:harness` / `reconcile-preview` against `project-harness v10.26.0`. Project is on `v10.24.2` with 4 copied files and 1 adapted file (`docs/backlog/steps.md`) behind `v10.26.0`.
- **Limits:** Behaviour model runner (`behaviour.runner`) was not invoked (no model runs in this audit).

### security
Reviewed `src/defects.ts` (relative path normalization rejecting `..`, absolute paths, NUL/CR/LF), `src/rubric.ts` (no candidate reply text leaked in failure reasons), and `examples/image-generation-v1/comfy.mjs` (literal loopback `127.0.0.1`/`[::1]` enforcement, `redirect: 'error'`, `outsideRepository` realpath guard preventing generated images inside Git). No secrets or personal data committed.
- **Limits:** Static inspection and fixture tests only; no live penetration test or container escape testing; process-group supervision is not an OS security sandbox.

### delivery
Verified PRs #132–#140 all merged on green CI (`npm run ci:status`). Package `@voidbrain/gauntlet-protocol@0.11.1` builds cleanly and passes `validate` and `plan` CLI smoke checks. Noted `.github/workflows/ci.yml` still checks out `voidbrain/project-harness` at `ref: v8.6.0` for `HARNESS_HOME` (informational; `check:harness` still inspects local tags).
- **Limits:** No new npm release or git tag cut in this audit; PR #141 awaits fresh CI after this audit lands.

### backlog
Reviewed all 19 active records and 117 task files (`check:work` and `check:backlog` pass). Reconciled PRs #132–#140 in `docs/archive/reconciliation-2026.md`: verified `B-006-T01`/`B-006-T02` (#137) and `F-021-T08`/`F-021-T09` (#133, #136, #138), unblocking owner release step `F-021-T05`, and recorded `#134` on `F-036`.
- **Limits:** Records waiting on real-model runs (`B-006-T03`) or owner decisions/releases (`F-021-T05`, `F-038-T01`) stay open.

## Findings

| Classification | Area / location | Evidence | Impact / confidence | Recommendation / next action | Owning ID / rationale |
|---|---|---|---|---|---|
| Maintenance lag | harness (`.harness.json`, `v10.24.2` -> `v10.26.0`) | `reconcile-preview` lists 4 copy updates and 1 adapted file (`docs/backlog/steps.md`) | Low / High | Reconcile to `v10.26.0` in the next PR after this audit unblocks CI | Tracked in queue item 1 (next PR) |
| Confirmed / open investigation | logic (`src/index.ts`, `docs/PROTOCOL.md`) | Open record `B-007` | Medium / High | Reproduce and fix `Inconsistent token totals` and document not-run cascade | `B-007` |
| Confirmed / open investigation | logic / runner (`examples/cad-3d-v1/`, `container-executor.mjs`) | Open record `B-008` | Medium / High | Identify root cause of cad-3d adapter error and surface setup/engine reason | `B-008` |
| Clue or hypothesis | tests (`test/cad-3d.test.ts:121`) | Timed out once (`timeoutMs: 1000`) under parallel `--experimental-test-coverage`; passes standalone | Low / Medium | Re-check timeout margin when touching cad-3d tests in `B-008` | Report-only / `B-008` context |
| Annotation / context | delivery (`.github/workflows/ci.yml:22`) | Checkout pin for `project-harness` is `v8.6.0` | Low / High | Refresh template checkout ref when reconciling workflow pins | Report-only |

## Checks performed

- `npm run format:check`, `npm run lint`, `npm run check:tooling`, `npm run typecheck`, `npm run build`
- `npm run test:coverage`, `node tools/lcov-summary.mjs`, `node tools/coverage-table.mjs --check`, standalone `node --test test/cad-3d.test.ts`
- `npm run check:index`, `npm run check:rules`, `npm run check:rule-load`, `npm run check:work`, `npm run check:backlog`, `npm run check:impact`, `npm run check:maintenance`, `npm run check:integrations`, `npm run check:audits`
- `node bin/gauntlet.mjs validate ...` and `node bin/gauntlet.mjs plan ...`
- `npm run ci:status -- 132 133 134 135 136 137 138 139 140`

## Remaining risks and next actions

- Re-run CI on open PR #141 after this audit merges.
- Reconcile harness template to `v10.26.0` in the following PR.
- Investigate and fix `B-007` and `B-008`.
- No audit guarantees all defects or dead code have been found.

# Night-run planner and runner

Owner record: [F-036](../work/records/F-036.md).
Owner request (2026-11-26, consumer session in `𖣂 nerv`): *"maybe useful to suggest, planning for nights run"*.

## Scope and consumer boundary

`🤖 gauntlet-protocol` supplies the pure planner, the sequential runner, the morning summary and their CLI commands (`night-plan`, `night-run`, `night-summary`).

`𖣂 nerv` (through `tools/gauntlet.mjs`) is the first consumer. `𖣂 nerv` owns its own scheduler, host launch (for example `caffeinate`), profile inventory and consumer-side unload hook; Gauntlet never installs cron jobs, never schedules itself, and never knows consumer internals beyond the files and hooks passed on the command line or API.

## Core safety invariants

1. **Never two model runs at once.** Stages run strictly sequentially with an explicit unload/load gap between them (default 2 minutes) so unified memory (Apple M3 Pro 36 GiB) is never split across two resident models or across Ollama and ComfyUI at the same time.
2. **Never write the ledger during a night run.** The runner writes one stage report JSON per executed stage plus a night-run manifest (`night-run.json`). The owner reviews the morning summary and merges approved stage reports with the exact `gauntlet ledger` commands printed by `night-summary`.
3. **Explicit approval before execution.** `night-plan` runs nothing and writes a plan with `approved: false`. `night-run` refuses to execute unless the plan file has `approved: true` and `--execute` is passed.
4. **Preflight stops and names missing inputs — never guesses.** Every pack, profile, limits file (`examples/limits-night.json` or consumer path) and optional priority file is validated before a plan is shown. If a profile, pack or limits file is missing from the checkout, `night-plan` stops immediately, names the missing path and prints the fix (for example copying or committing the missing profile from `examples/profiles/`).

## Plan file format (`schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "id": "night-2026-12-01",
  "created": "2026-12-01T20:00:00.000Z",
  "approved": false,
  "ledgerUntouched": true,
  "window": {
    "spec": "01:00-07:00",
    "start": "2026-12-02T01:00:00.000Z",
    "end": "2026-12-02T07:00:00.000Z"
  },
  "limitsPath": "examples/limits-night.json",
  "limits": {
    "caseMs": 120000,
    "suiteMs": 1800000,
    "maxCases": 10,
    "repeat": 3,
    "outputTokens": 61440,
    "maxBytes": 1048576
  },
  "unloadGapMinutes": 2,
  "coldStartAllowanceMs": 30000,
  "judgeColdStartAllowanceMs": 10000,
  "stages": [
    {
      "id": "italian-quality-v1__gemma4-12b-q4-8192",
      "pack": "italian-quality-v1",
      "packPath": "examples/italian-quality-v1.json",
      "profile": "gemma4-12b-q4-8192",
      "profilePath": "examples/profiles/gemma4-12b.json",
      "runtime": "ollama",
      "model": "gemma4:12b",
      "endpoint": "http://127.0.0.1:11434",
      "dependsOn": [],
      "reason": "6 pending case(s): new (priority #1)",
      "pendingCases": ["it-01"],
      "estimatedMinutes": 14.5,
      "estimate": {
        "basis": "measured",
        "medianCaseMs": 42000,
        "cases": 6,
        "repeats": 3,
        "loadMs": 9000,
        "coldStartMs": 16000,
        "totalMs": 781000,
        "observedCases": 6,
        "totalCases": 6,
        "discountedReports": 0
      },
      "plannedStart": "2026-12-02T01:00:00.000Z",
      "plannedEnd": "2026-12-02T01:14:30.000Z"
    }
  ],
  "skipped": [],
  "warnings": [],
  "unknownPacks": []
}
```

## Inputs and where they come from

- **Limits (`limits-night.json`)**: Supplied explicitly via `--limits` (default reference in this repo: `examples/limits-night.json`, which sets `caseMs`, `suiteMs`, `maxCases`, `repeat`, `outputTokens`, `maxBytes`). Consumers may pass their own checked-in night limits file.
- **Profiles**: Supplied explicitly via `--profiles` (in this repo: `examples/profiles/*.json`, validated by `validateProfile`). Consumer checkouts keep their own profile directory; if a referenced profile is absent from the checkout, preflight stops and names the exact path.
- **Packs**: Supplied explicitly via `--packs` (validated by `validatePack`).
- **Ledger**: Supplied via `--ledger` (read-only during planning; never written by `night-plan` or `night-run`).
- **Saved timing history**: Optional saved report JSON files (`--reports` or `--history-dir`) providing per-case `durationMs`, `performance.loadMs` and `modelDigest`.
  - When reports exist for the same pack, profile and current `modelDigest`, the estimate uses the median per-case `durationMs` multiplied by selected cases and repeats, plus model load time and cold-start allowance (`basis: "measured"` or `"partial-history"`).
  - When a saved report has a different `modelDigest` than the target digest, old timings are discounted (not treated as current measurements; counted in `discountedReports`) and the estimate falls back to a stated default (`basis: "digest-changed-default"`).
  - When no matching history exists, the estimate is marked as a stated default (`basis: "default"`), never presented as a measurement.

## Owner priority file (`schemaVersion: 1`)

An optional JSON file passed with `--priorities` lets the owner rank what matters most for the night without editing code:

```json
{
  "schemaVersion": 1,
  "packs": ["italian-quality-v1", "bilingual-it-en-v1", "coding-v1"],
  "profiles": ["gemma4-12b-q4-8192", "qwen3-coder-30b"],
  "areas": ["language-translation"],
  "pairs": [
    {
      "pack": "image-generation-v1",
      "profile": "qwen-image-2.1-turbo-int8",
      "dependsOn": ["coding-v1__gemma4-12b-q4-8192"]
    }
  ]
}
```

- `packs` ranks packs first (for example Italian coverage before general packs).
- `profiles` breaks ties across models.
- `areas` boosts any pack containing cases in those areas.
- `pairs` pins exact `(pack, profile)` order and optional `dependsOn` stage chains (for example campaign → planner pack → image → extra packs).
- Any pack ID named in `priorities` that does not exist in the supplied packs is reported in `unknownPacks` and `warnings` so typos never disappear silently.

## Window and 07:00 end-time guard

- Default window: `01:00-07:00` (configurable via `--window=HH:MM-HH:MM`).
- **During planning (`F-036-T04`)**: Stages are scheduled sequentially with `unloadGapMinutes` between stages. If a stage's estimated end exceeds the window end, that stage is recorded under `skipped` with the reason, the cursor does not advance, and later shorter stages are still considered. If a stage's dependency was skipped, the dependent stage is skipped with a reason naming the skipped dependency. If the window is already past, every candidate is skipped with a reason.
- **During execution (`F-036-T06`)**: Before starting each stage, the runner checks `clock() + stage.estimate.totalMs <= windowEnd`. If the stage would overrun `07:00` (or the configured window end), the runner skips it with a named reason and checks remaining stages.

## Lessons from the 2026-11-27 night

Every lesson recorded in [F-036](../work/records/F-036.md) from the first hand-queued night is enforced directly in the runner contract:

1. **Consumer keep-alive unload before stage 1.** Before starting the first stage, the runner invokes the consumer's unload hook (for `𖣂 nerv`, releasing the F-144 resident model keep-alive) so the consumer's daytime model does not hold unified RAM needed by stage 1.
2. **Runtime start check before every stage.** Each runtime has an explicit readiness probe before its stage runs:
   - **Ollama**: loopback health check (`GET /api/tags` on the profile's loopback endpoint).
   - **ComfyUI**: verify the install's virtual-environment Python (never standalone Python without `torch`) and that `GET /system_stats` on the loopback endpoint answers HTTP 200.
   - **llama.cpp / mlx-lm**: loopback `/health` or `/v1/models` check.
   - If the start check fails, the runner refuses to start the stage and records it as `skipped` with the exact named reason.
3. **Chain on real end markers, never log lines.** A stage completes only when its subprocess or adapter returns its exit status and its stage report JSON file exists on disk and validates. The runner never scrapes stdout/stderr log strings to guess completion.
4. **Cold-start allowance for the first case and judge.** The first case of a pack (cold weights/graph load: 88 s vs 72 s warm for images; 9 s vs 1–3 s warm for the first judge call) receives an explicit `coldStartAllowanceMs` (and `judgeColdStartAllowanceMs` when a judge is used) on top of the per-case budget, both in duration estimation and in the runner's first-case timeout budget.
5. **Unload step per runtime after every stage.**
   - **Ollama**: `POST <endpoint>/api/generate` with `{ "model": "<model>", "keep_alive": 0 }` (and/or `POST /api/chat` with `keep_alive: 0`) so weights leave memory immediately.
   - **ComfyUI**: `POST <endpoint>/free` with `{ "unload_models": true, "free_memory": true }`.
   - Unload runs in a `finally` path even when a stage fails, before the runner stops cleanly.
6. **Clean stop on stage failure, not on wrong answers.** A stage that wrote a valid report has measured, whatever its answers: it is `passed` or `measured` and the next stage starts (B-019). A report with timed-out cases is marked incomplete; it stops only the stages that depend on it, and a stage that graded no case is `failed` without stopping the others. If a stage crashes, fails to write a valid report, or its pack, profile or evaluator changed while it ran, the runner records the failure, runs the runtime unload step, marks remaining stages as `skipped` with a reason naming the failed stage, and exits without touching the ledger.
7. **Only the planned cases.** A stage runs exactly the cases its plan names, at most `maxCases`; the others are `not-run` with reason `skipped-current`, which the ledger accepts (B-020). A stage whose pack file changed since the plan is skipped.

## Morning summary and feedback loop

`gauntlet night-summary` reads the night-run record and stage reports and prints:

- Each stage's status (`passed`, `measured`, `failed`, `skipped`), its cases by result, actual minutes against estimated minutes, and skip/failure reason.
- Exact copy-paste `gauntlet ledger --ledger=<path> --report=<stage-report> --pack=<pack-path>` commands for every executed stage report so the owner reviews and merges intentionally.
- Updated per-stage actual timing data (and stage reports) that feed directly back into `estimateDurationHistory` (`F-036-T02`) so the next night's plan calibrates automatically.

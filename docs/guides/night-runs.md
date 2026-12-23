# Night runs: plan, execute and review

Owner record: [F-036](../work/records/F-036.md). Design: [docs/decisions/night-plan.md](../decisions/night-plan.md).

Night runs happen in three explicit steps:

1. **Plan (`gauntlet night-plan`)** — proposes a strictly sequential queue fitting the window (default `01:00-07:00`), names any missing profile, pack or limits file before showing the plan, writes `night-plan.json` (`approved: false`), and **runs nothing**.
2. **Execute (`gauntlet night-run`)** — runs only an **approved** plan (`"approved": true`) with `--execute`, one stage at a time, unloading models between stages, enforcing the `07:00` end-time guard, writing one stage report per stage, and **never touching the ledger**.
3. **Review (`gauntlet night-summary`)** — prints actual vs estimated minutes, any skipped or failed stages with reasons, and the exact `gauntlet ledger` commands to merge reviewed reports the next morning.

---

## 1. Propose tonight's plan (runs nothing)

### Direct CLI (owner)

```bash
gauntlet night-plan \
  --ledger ./ledger.json \
  --packs examples/italian-quality-v1.json,examples/coding-v1.json,examples/image-generation-v1.json \
  --profiles examples/profiles/gemma4-12b.json,examples/profiles/qwen-image-2.1-turbo-int8.json \
  --limits examples/limits-night.json \
  --priorities ./night-priorities.json \
  --window 01:00-07:00 \
  --out ./night-out/night-plan.json
```

Expected output:

```text
Night plan night-2026-12-02 (window 01:00-07:00: 2026-12-02T01:00:00.000Z -> 2026-12-02T07:00:00.000Z)
Approval: NOT approved (set "approved": true before running) | Ledger: untouched

Scheduled stages (2, sequential with 2m unload gap):
  1. italian-quality-v1__gemma4-12b-q4-8192 [ollama] 01:00-01:14 (~14.5m, basis: measured) — 6 pending case(s): new (priority #1)
  2. coding-v1__gemma4-12b-q4-8192 [ollama] 01:16-01:28 (~12m, basis: default) — 4 pending case(s): new (priority #2)
```

If any pack, profile or limits file is missing from the checkout, `night-plan` stops immediately before showing a plan and names the missing path with the fix:

```text
Night-plan preflight failed:
  - [profile] Missing profile file: examples/profiles/missing.json
    Fix: Add or restore profile examples/profiles/missing.json in this checkout (see examples/profiles/ for reference profiles).
```

To feed previous saved stage reports into duration estimates, pass `--reports report1.json,report2.json`.

---

## 2. Approve and run overnight

Review `./night-out/night-plan.json`. When you approve the queue, set `"approved": true` in `./night-out/night-plan.json`, then start the runner (keep the laptop plugged in and awake, e.g. under `caffeinate -dimsu`):

```bash
caffeinate -dimsu -- gauntlet night-run \
  --plan ./night-out/night-plan.json \
  --out-dir ./night-out \
  --execute \
  --allow-models
```

To start it at 01:00 unattended, generate the launcher from the checkout's root; never write one by hand (B-016):

```bash
export NIGHT_DIR="$PWD/night-out"
npm run -s new -- night --name gauntlet --repo "$PWD" --start 01:00 --deadline 06:00 \
  --cleanup true --log "$NIGHT_DIR/launch.log" --stage night-run --minutes 240 \
  --run 'echo "commit $(git rev-parse HEAD)" && npm ci --prefer-offline && npm run build && node bin/gauntlet.mjs night-run --plan "$NIGHT_DIR/night-plan.json" --out-dir "$NIGHT_DIR" --execute --allow-models' \
  > "$NIGHT_DIR/launch.sh"
nohup bash "$NIGHT_DIR/launch.sh" > /dev/null 2>&1 &
```

It keeps the Mac awake and makes its own worktree from `origin/main` when the night starts, so no earlier cleanup can remove it. That can be a newer commit than the one the plan was made on: `launch.log` names it (`commit <hash>`).

In the morning `launch.log` must have the line `end night-run: exit 0`: at least one stage ran and none failed. Answers can still be wrong and stages skipped, so read the summary too (section 3). Any other code is a failed night, and `stop: no fresh worktree` means nothing ran.

The night leaves its worktree behind. Once the summary is read (the reports are in `night-out`, not in the worktree), remove it from the checkout's root; git refuses if it holds changes:

```bash
git worktree remove "$(sed -n 's/.*; the worktree \(.*\) stays for review$/\1/p' night-out/launch.log | tail -1)"
```

What `night-run` enforces automatically:

- Refuses to start if `"approved": true` is not set or `--execute` is omitted.
- Checks the runtime readiness probe before every stage (Ollama `/api/tags`; ComfyUI venv Python + `/system_stats`) and skips the stage with a named reason if unavailable. Each of these calls has a time limit.
- After a stage whose last question timed out, asks the next stage's model on the same server for one token first (at most 2 minutes, or the plan's cold-start allowance when that is longer; model load included), never past the window's end. Without an answer it skips the stage, and checks again before the next one. When that check leaves too little of the window, the stage is skipped for the window.
- Ends a run after three timed-out cases in a row. A slow but healthy server gets there too: raise `caseMs` in the limits file for a slow model. Otherwise the same three slow cases at the front hold back the later ones every night.
- Enforces the `07:00` (window end) guard before every stage, and ends a running stage when the window ends; the last look at the server and unloading the model can take some seconds more.
- Says in the stage's reason, in `night-run.json` and in the summary, when the model server's process could not be read before or after a run (`lsof` or `ps` did not answer). Whether the server changed is then not known: the result counts, and is not reused.
- Runs exactly the cases the plan names (at most the `maxCases` of the limits file; the next plan names the rest). The others are listed as already current. Skips a stage whose pack changed since the plan: make a new plan.
- Passes the cold-start budget allowance for the first case of each pack.
- Chains stages on real exit status and validated stage report files (never log scraping).
- Unloads Ollama (`keep_alive: 0`) or frees ComfyUI (`/free`) after every stage, including on failure.
- Gives every stage one status:
  - `passed`: every planned case passed.
  - `measured`: the stage ran, and some answers were wrong or some cases timed out. The next stage starts. With timed-out cases the stage is marked incomplete, and a stage that depends on it is skipped.
  - `failed`: a crash, or a missing or invalid report, stops the night and the remaining stages are skipped. A stage that graded no case is also `failed`, but the next one still starts.
  - `skipped`: it did not start; the reason is named.
- Exits 1 when a stage failed or when none ran (for example, every stage was skipped). Wrong answers alone exit 0.
- Writes one report per stage plus `./night-out/night-run.json`; **never modifies `ledger.json`**.

---

## 3. Read the morning summary and merge reviewed reports

```bash
gauntlet night-summary \
  --run ./night-out/night-run.json \
  --ledger ./ledger.json
```

Expected output:

```text
Morning summary for night-2026-12-02 (2026-12-02T01:00:00.000Z -> 2026-12-02T01:29:00.000Z, window 01:00-07:00)
Results: 1 passed, 0 failed, 0 skipped, 1 measured (some answers wrong or missing) | Ledger: untouched

Stages:
  - [passed] italian-quality-v1__gemma4-12b-q4-8192: 13.8m vs est 14.5m (-0.7m) (cases: 6 passed)
  - [measured] coding-v1__gemma4-12b-q4-8192: 11.2m vs est 12m (-0.8m) (cases: 3 passed, 1 failed, 4 already current)

Failed cases:
  - coding-v1 fix-parser: Adapter checks failed: tests

Merge reviewed reports into the ledger:
  gauntlet ledger --ledger=./ledger.json --report=./night-out/italian-quality-v1__gemma4-12b-q4-8192.report.json --pack=examples/italian-quality-v1.json
  gauntlet ledger --ledger=./ledger.json --report=./night-out/coding-v1__gemma4-12b-q4-8192.report.json --pack=examples/coding-v1.json
```

Run only the `gauntlet ledger ...` commands for reports you have reviewed and want recorded in your ledger.

---

## Consumer wrapper usage (`𖣂 nerv`)

`𖣂 nerv` keeps its own scheduler, profile inventory and F-144 resident model keep-alive unload hook, and delegates planning, execution and morning summaries through `tools/gauntlet.mjs` (or the `@voidbrain/gauntlet-protocol` JS API):

```bash
# 1. Propose a night queue from nerv's ledger, packs and profiles
node tools/gauntlet.mjs night-plan \
  --ledger docs/evals/ledger.json \
  --packs docs/evals/packs/italian-quality-v1.json,docs/evals/packs/nerv-planner-v1.json \
  --profiles docs/evals/profiles/gemma4-12b.json \
  --limits node_modules/@voidbrain/gauntlet-protocol/examples/limits-night.json \
  --priorities docs/evals/night-priorities.json \
  --window 01:00-07:00 \
  --out /tmp/nerv-night/night-plan.json

# 2. Consumer wrapper unloads NERV's F-144 resident model via consumerUnload hook,
#    then runs the owner-approved plan sequentially via runNightPlan() or night-run:
node tools/gauntlet.mjs night-run \
  --plan /tmp/nerv-night/night-plan.json \
  --out-dir /tmp/nerv-night \
  --execute \
  --allow-models

# 3. Morning review
node tools/gauntlet.mjs night-summary \
  --run /tmp/nerv-night/night-run.json \
  --ledger docs/evals/ledger.json
```

When calling the library API (`runNightPlan`), `𖣂 nerv` passes `consumerUnload` to release its F-144 resident model keep-alive before stage 1 begins:

```ts
import { runNightPlan, createDefaultRuntimeAdapter } from '@voidbrain/gauntlet-protocol';

const record = await runNightPlan(approvedPlan, {
  outDir,
  consumerUnload: () => unloadNervResidentModel(),
  runtime: createDefaultRuntimeAdapter(),
  // End the stage with the window: its time budget is at most ctx.windowLeftMs.
  executeStage: (ctx) => runNervStage(ctx),
});
```

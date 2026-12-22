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

In the morning `launch.log` must have the line `end night-run: exit 0`: at least one stage passed and none failed. Stages can still have been skipped, so read the summary too (section 3). Any other code is a failed night, and `stop: no fresh worktree` means nothing ran.

The night leaves its worktree behind. Once the summary is read (the reports are in `night-out`, not in the worktree), remove it from the checkout's root; git refuses if it holds changes:

```bash
git worktree remove "$(sed -n 's/.*; the worktree \(.*\) stays for review$/\1/p' night-out/launch.log | tail -1)"
```

What `night-run` enforces automatically:

- Refuses to start if `"approved": true` is not set or `--execute` is omitted.
- Checks the runtime readiness probe before every stage (Ollama `/api/tags`; ComfyUI venv Python + `/system_stats`) and skips the stage with a named reason if unavailable.
- Enforces the `07:00` (window end) guard before every stage.
- Passes the cold-start budget allowance for the first case of each pack.
- Chains stages on real exit status and validated stage report files (never log scraping).
- Unloads Ollama (`keep_alive: 0`) or frees ComfyUI (`/free`) after every stage, including on failure.
- Stops cleanly on a failed stage and marks remaining stages skipped.
- Exits 1 when a stage failed or when no stage passed (for example, every stage was skipped).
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
Results: 2 passed, 0 failed, 0 skipped | Ledger: untouched

Stages:
  - [passed] italian-quality-v1__gemma4-12b-q4-8192: 13.8m vs est 14.5m (-0.7m)
  - [passed] coding-v1__gemma4-12b-q4-8192: 11.2m vs est 12m (-0.8m)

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
  executeStage: (ctx) => runNervStage(ctx),
});
```

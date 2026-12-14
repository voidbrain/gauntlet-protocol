# cad-3d drone-part cases on four local models (F-037-T03), 2026-12-14

## Question

How many of the eight cad-3d@1.1.0 drone-part cases does each local model pass, and why do the others fail?

## Setup

2026-12-14, by day on the owner's go-ahead. MacBook Pro M3 Pro 36 GB, busy (load average 12 to 28). Ollama 0.40.19, Docker Desktop 29.8.0 with openscad/openscad:2021.01, Node 26.13.1. Gauntlet main 814b0aa (engine 42d642eb991f). gauntlet run --only=<eight drone cases>, the repo's profiles, 180 s and 2,048 output tokens a case, repeat 1, one model at a time. A scratch runner copy logged the grader's reason and failed checks (F-083)

## Results

| Model (profile) | Passed | Wall | Output tokens | Typical failures |
|---|---|---|---|---|
| qwen3-coder:30b (qwen3-coder-30b) | 3 of 8: fc-stack-plate-305, motor-mount-16x16, motor-mount-19x19 | 133 s | 4,113 | 3 build errors (geometry assigned to variables), stack spacer without holes, 25° wedge wrong height with no holes and wrong tilt |
| gemma4:12b (gemma4-12b) | 3 of 8: fc-stack-plate-305, fc-stack-spacer-20, motor-mount-16x16 | 508 s | 14,578 | 5 truncated at the 2,048-token cap with thinking on (both wedges, 19x19 mount, antenna holder, strap plate) |
| devstral-small-2:24b (devstral-small2-24b) | 0 of 8 | 719 s | 5,028 | holes missing or misplaced in 6 (corner-origin plate with centre-relative holes, a square pocket cut through), 2 build errors on the wedges |
| qwen2.5-coder:14b (qwen25-coder-14b) | 0 of 8 | 283 s | 3,384 | 8 build errors: geometry assigned to variables, not valid OpenSCAD |

## Reading

No model passed a camera wedge, the antenna holder or the strap plate. Flat plates with a hole pattern are within reach of qwen3-coder:30b and gemma4:12b. Every inspected failure was a real model fault, not a grader one. A first qwen3-coder:30b run with the shipped runner gave the same 3 of 8. Timings come from a busy Mac. Reports and passing part sources are kept outside Git.

## gemma4:12b with a 4,096-token reply cap (F-037-T05)

Same day, by day on the owner's go-ahead, same Mac (M3 Pro 36 GB, load average 12 at the start, 143 at the end: not quiet), Ollama 0.40.19, Docker Desktop 29.8.0, Node 26.13.1, cad-3d@1.1.0. Runner: the F-083 branch (PR 201, commit 0caf3bf), which reports the failed checks. Profile gemma4-12b-q4-8192-out4096: the repo's gemma4-12b profile with 4,096 output tokens, thinking on, context 8,192. Limits 300 s a case, 40,960 output tokens, repeat 1, one model, eight cases.

| Case | 2,048 cap (T03) | 4,096 cap (T05) | Tokens | Time | Failed checks |
|---|---|---|---|---|---|
| fc-stack-plate-305-regression | passed | passed | 1,084 | 42 s | |
| fc-stack-spacer-20-regression | passed | passed | 1,689 | 59 s | |
| motor-mount-16x16-regression | passed | passed | 1,565 | 57 s | |
| motor-mount-19x19-holdout | truncated | passed | 2,200 | 75 s | |
| battery-strap-plate-holdout | truncated | passed | 2,076 | 74 s | |
| camera-mount-tilt-25-regression | truncated | failed | 4,096 | 148 s | truncated-reply |
| camera-mount-tilt-35-holdout | truncated | failed | 3,554 | 138 s | dimension-mismatch: sizeY, volume, hole:m2-left:center, hole:m2-right:center |
| antenna-tube-holder-holdout | truncated | failed | 4,096 | 154 s | truncated-reply |

Result: 5 of 8 (before: 3 of 8). The two cases that gained (19x19 mount, strap plate) needed about 2,100 tokens, just over the old cap. Two cases still hit 4,096 tokens with thinking on, so the cap still hides their geometry. The 35 degree wedge finished and failed on size, volume and the M2 holes, a real geometry fault. Total 20,360 output tokens, 12 min 28 s wall. Reports stay outside Git.

## Sources

- F-037-T03 run, 2026-12-14, reports in the owner's local evidence folder

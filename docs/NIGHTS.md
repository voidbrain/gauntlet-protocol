# Planned nights

Owner record: [F-036](work/records/F-036.md) (night-run planner and runner).


Approved by the owner on 2026-11-27 ("ok") and updated on 2026-11-30 ("ok update nights"), recorded here so the plan shows on the coordinator dashboard. Until F-036's planner exists (F-036-T05, F-036-T06), Claude runs these queues by hand under these rules: start 01:00; stages one at a time; no stage starts after about 06:00; reports only (no code or record edits overnight); the ledger is merged by a reviewed PR the next morning. Claude starts `caffeinate` itself. The owner keeps the lid open, the charger in, Docker and VS Code running. Each morning's review adjusts the next night: the table is a plan, not a promise. Refs carry the project prefix (nerv: or gauntlet:).

| Night | What | Why | Prerequisites | Serves |
|---|---|---|---|---|
| 2026-11-28 | 𖣂 nerv:F-120-T17 rerun on gemma4:12b; cad-3d on gemma4:26b; italian-quality and code-review retried; image repeats; 𖣂 nerv:F-120-T14 capture run | Done | | |
| 2026-11-29 | 26b with a 4,096 cap and without thinking; `gauntlet all` on gemma4:12b; Grover dose skill on 26b and 12b | Done (nerv#893): 26b without thinking passes coding 4/4; cad-3d build cases not graded (gauntlet:B-008) | | 𖣂 nerv:F-126-T06, F-126-T07, F-153-T03 |
| 2026-11-30 | `gauntlet all` on inkling-2-mini and qwen3.8 27B (owner "queue both" 2026-11-28) | Inkling done (nerv#894: coding 4/4, italian-quality 4/6, planner 21/36); qwen3.8 did not start (wrong quantization label in the night profile) | Ollama 0.40.17 or newer | 𖣂 nerv:F-126-T08, F-126-T09 |
| 2026-12-01 (tonight, queued) | `gauntlet all` on qwen3.8 27B (rerun, corrected profile) | Fourth model for the main-model choice | Previous morning's review done | 𖣂 nerv:F-126-T09, then F-126-T03 |
| 2026-12-02 (+1) | qwen3-coder:30b on embedded and cad-3d; inkling-2-mini with thinking low or off on cad-3d and embedded | qwen3-coder:30b is the best local coder (coding 4/4) and untested on these packs; Inkling's thinking fills the 4,096 cap on the cad-3d slicer case | gauntlet:B-008 understood or the OpenSCAD image present | 𖣂 nerv:F-155 (pilot models), F-126-T03 |
| 2026-12-03 (+2) | nerv:F-144-T05 cold vs warm first-reply timings on the live NERV-01 service | Cold-first-case timeouts need real timings from the live service | Live service up (`~/.nerv-app`); owner not using it that night | 𖣂 nerv:F-144-T05 |
| 2026-12-04 (+3) | qwen3.8 27B with the Hugging Face OpenCode harness adapter (LoRA), thinking off, served by llama.cpp (Ollama 0.40 dropped LoRA adapters): coding, embedded, cad-3d, italian-quality, nerv-planner | The adapter is trained for thinking off and about half the tokens (Hugging Face blog "harness adapters at scale", 2026-11-20); qwen3.8 with thinking hit the case time limit on 2026-12-01 | Owner "ok" 2026-12-01; llama-server on loopback, Ollama models unloaded | 𖣂 nerv:F-126, nerv:F-090 (local OpenCode jobs) |
| 2026-12-22 (did not run: the launcher's worktree was gone, no report; F-036-T09) | F-036-T09 first real `night-plan` / `night-run`: aero-design (15 cases) on gemma4:12b, qwen3-coder:30b, gemma4:26b and inkling-2-mini (F-039-T05; the last two added on the owner's "no inkling? no gemma4?"), estimated 01:00 to about 02:05 CET; then, only if it fits, the cad-3d full pack on gemma4:12b and qwen3-coder:30b (F-037-T07), estimated to about 03:00 CET | First planner-run night; owner "ok" 2026-12-21, cad-3d "if it fits" | A launcher sleeps until 01:00 and picks the plan: cad-3d stages only with at least 40 GB free and Docker up (OpenSCAD), else aero only; the window guard stops any stage that does not fit; local models already pulled, no download; no ledger write | F-036-T09, F-039-T05, F-037-T07 |
| After Claude's weekly reset | nerv:B-174 behaviour rerun (name-the-pr x10, ambiguous-request x10) | Needs fresh behaviour evidence; uses Claude sessions, not local models | Claude weekly budget reset | 𖣂 nerv:B-174 |

Later, when built or approved (no date):

- 𖣂 nerv:F-153-T06 Grover dose skill 1.2.0 rerun on the chosen main model.
- F-039 aero design pack, F-038 mesh pack, once built.

- gauntlet:B-006-T06 bilingual re-measure after B-006-T05 names the JSON keys (B-006-T03 ran 2026-12-14: 0 of 4 on unstated keys).
- gauntlet:F-035 vision pack, once built.
- Project packs for grover, fpvbuddy and hobo, with Italian cases, once built.
- nerv:F-120-T08 expensive system cases (owner OK needed).


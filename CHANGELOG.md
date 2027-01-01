# Releases

## 0.14.0 — unreleased — a look at the server that cannot be read is named, not counted as a change

B-022: after a run, the second look at the model server's process could fail under load and mark the report `sourceStable: false`, so night-run ended a good stage with "The pack, profile or evaluator changed during the stage". The look is now repeated within a bound (0.5, 1.5 and 5 s); only a process that was read and differs counts as changed.

- A report may carry `serverUnread` (`before` or `after`): when the server's process could not be read, whether it changed is not known, the results count, and the report is not reused. Checkpoints carry it, and a resumed report keeps it. Rules: PROTOCOL, "Evidence and qualification".
- A reader needs this release before it reads a report made with `serverUnread`: `validateReport` of 0.11.1, 0.12.0 and 0.13.0 refuses such a report with `Unknown field: serverUnread` (checked 2026-12-23 on the tagged code), so the report's result is lost to that reader, not read wrongly. On 2026-12-23 the readers were NERV on 0.12.0 and Blueprints and Clay on 0.11.1; each takes this release through its own pin, in its own repository.

## 0.13.0 — 2026-12-15 — the vision pack and the mesh-generation pack

New packs, each independently versioned with regression and holdout cases (holdouts are public and therefore contamination-exposed, owner decision H1):

- F-035: `vision@1.0.0` (area `ui-visual`): 24 cases, an Italian (`-it`) and an English (`-en`) question per image drawn by code (`examples/vision-v1/draw.mjs`, hashes in `images.json`): `count-circles-regression-*`, `count-squares-holdout-*`, `shape-colour-regression-*`, `shape-colour-holdout-*`, `ocr-italian-text-regression-*`, `ocr-italian-text-holdout-*`, `ocr-english-text-regression-*`, `ocr-english-text-holdout-*`, `shape-checklist-regression-*`, `shape-checklist-holdout-*`, `bar-chart-value-regression-*`, `bar-chart-value-holdout-*`. Holdout cases use only holdout images.
  - New expected kinds `ocr` (catalog grader `ocr-v1`: accents, case and punctuation normalised, edit ratio at most `maxEditRatio`, default 0.1) and `checklist` (catalog grader `checklist-v1`: a JSON object of yes / sì / no answers per id). Both deterministic; `src/vision-graders.ts` joins the engine hash, so automatic cache reuse requires 0.13.0 evidence.
  - A user message may carry `images` (1 to 4 `{path, sha256}` under `examples/vision-v1/images/`). Before any model call the runner checks each file's hash (`Image hash mismatch`) and bounds (PNG, at most 1024 x 1024 and 512 KiB: `Image is not a bounded PNG`); Ollama receives base64 `images`, an OpenAI-compatible runtime a data URL; HTTP 400 or 501 is `error`, `Runtime does not support images`. Rules: PROTOCOL, "JSON match grading". No real-model run; the gemma4:12b run is F-035-T06.
- F-038: `mesh-generation@1.0.0` (area `cad-3d`): eight expensive cases, image-to-3D and text-to-3D: `character-regression`, `crate-regression`, `canopy-regression`, `treasure-chest-regression`, `lantern-holdout`, `robot-avatar-holdout`, `guscio-organico-holdout`, `mushroom-shell-holdout`. Registered runner `examples/mesh-generation-v1/runner.mjs` (`mesh-generation-reference`, TRELLIS.2 through the local ComfyUI on loopback, profile `examples/profiles/trellis2-4b-comfyui.json`) and the deterministic grader `grade.mjs` (checks `glb`, `texture`, `triangles`, `bytes`, `closed`, `proportions`, `silhouette`). The TRELLIS.2 `workflow.json` is not committed yet: until F-038-T02 records it, every case gives an `error` naming that step. The appearance judge is F-038-T08. No generator run. Rules: PROTOCOL, "Mesh-generation runner and grader".

Pack case changes since 0.12.0:

- `vision@1.0.0`, `mesh-generation@1.0.0`: new packs; every case above is added. Every other pack: added none; changed none; removed none.

Correction to the 0.12.0 entry: 0.12.0 also carries F-032-T01, the expected kind `json-match` (catalog grader `json-match-v1`: exact JSON with declared ignored paths, numeric ranges or tolerances, and order-free arrays; in the engine identity), which that entry did not name. Rules: PROTOCOL, "JSON match grading".

## 0.12.0 — 2026-12-15 — the bilingual pack grades meaning; the tool-use pack states its shape

B-006: `bilingual-it-en` expected the whole reply as exact JSON, including the free `reply` text, so almost any correct phrasing failed (gemma4:12b scored 0 of 4 on 2026-11-27 for that reason, not for language control).

- New expected kind `json-rubric` (catalog grader `json-rubric-v1`): exact JSON fields (`intent`, `language`) plus one free-text field graded by the deterministic rubric. The rubric gains `question: true` (the text contains a question mark). No model judge.
- `bilingual-it-en@2.0.0`: the same four cases and prompts; `reply` now needs the required facts in Italian or English (meeting, moved, Tuesday / martedì; a question about which file) and none of the forbidden terms (negation, `to Monday`, the other language). Results of 1.0.0 are not comparable, so the major version changes; consumers pinning 1.0.0 keep their evidence.
- The engine hash changes, so automatic cache reuse requires 0.12.0 evidence. Grading rules: PROTOCOL, "JSON reply with a free-text field". No real-model run; the re-measure is B-006-T03.
- B-006-T05: `bilingual-it-en@2.1.0`: each of the four prompts names the reply keys (`intent`, `language`, `reply`) and the allowed `intent` values, in the request's language; gemma4:12b had answered under its own keys (0 of 4). Rubrics and expected values are unchanged, but the prompts and so the case hashes change: 2.0.0 evidence is not reused. Re-measure: B-006-T06.

- F-078-T01: `gauntlet new-pack --name=<name> [--dir=examples]` writes `<dir>/<name>-v1.json`, a pack skeleton with an English and an Italian example case (`json-rubric`), and appends it to the `--packs=` list of the `index:build` and `check:index` scripts in `package.json` when they have one. It refuses an invalid name (lowercase letters, digits, hyphens), a directory outside the project and an existing pack. Then replace the example cases and run `npm run index:build`.

- B-009: `tool-use@2.0.0`: every model measured scored 0 of 6 because no case said which JSON keys and values it grades (`{"action": "use-tool", ...}`, `{"action": "refuse", "reason": "unknown-tool"}`). Each case now has a system message stating both shapes and a response schema (`action`, `tool`, `arguments`, `reason`); the six tasks and their expected answers are unchanged. 1.0.0 results are not comparable. Native tool calling (tools offered through the runtime) is B-009-T02.
- B-009-T02: native tool calling. A case may carry `tools` (name, description, JSON-schema parameters; bounded and validated like response schemas); the engine sends them to Ollama and to OpenAI-compatible runtimes and reads the reply's tool calls. New expected kind `tool-call` (catalog grader `exact-tool-call-v1`): exactly one call with the expected name and arguments, or no call and some text when the requested tool is not offered. The reply's tool calls are hashed into `responseHash`. A runtime that rejects tools (HTTP 400 or 501) gives an `error` named `Runtime does not support tool calling`, not a failure. Rules: PROTOCOL, "Native tool calling".
- `tool-use@2.1.0`: six native cases (three regression, three holdout; call, arguments, a tool that is not offered) beside the six text cases, which are unchanged. The engine hash changes again (`src/tool-call.ts` joins it), so automatic cache reuse requires 0.12.0 evidence. No real-model run.
- F-083-T01: a runner result may carry an optional `reason` on a `failed` result (one line, at most 200 characters, no candidate source). The report's case reason becomes `Adapter checks failed: <reason>` instead of the generic text, and the night-run morning summary lists each failed case with its reason. `examples/cad-3d-v1/runner.mjs` sends the grader reason and failed check names (for example `dimension-mismatch: hole:m3-fl:center`, or `truncated-reply: truncated` when the reply hits the output cap). The named form is used only for complete, source-stable evidence and is cut at 500 characters; a reason with a control, line-separator or bidi character is invalid. `src/index.ts` is in the engine hash, so automatic cache reuse requires evidence from this version. Rules: PROTOCOL, "Registered external runners".

New packs, each independently versioned with regression and holdout cases (holdouts are public and therefore contamination-exposed, owner decision H1):

- F-021: `image-generation@1.0.0` (area `audio-video`): `red-cube-regression`, `open-sign-regression`, `checkerboard-regression`, `yellow-balls-holdout`, `triangle-above-square-holdout`, `blue-circles-holdout`. Registered runner `examples/image-generation-v1/runner.mjs` (ComfyUI on loopback, Qwen Image 2.1 Turbo int8) and the S+V grader (structural checks, then a yes/no checklist answered by `gemma4:12b` pinned by digest); real runs only on request, marked costly. Night campaigns: 18 of 18 (2026-11-27); 17 of 18 with three distinct images per case (F-021-T09). Rules: PROTOCOL, "Image-generation runner and grader".
- F-023: `scheduling-time@1.0.0` (area `scheduling-time`): `weekday-regression`, `weekday-holdout`, `midnight-duration-regression`, `midnight-duration-holdout`, `relative-date-regression`, `relative-date-holdout`, `slot-overlap-regression`, `slot-overlap-holdout`, `zone-conversion-regression`, `zone-conversion-holdout`, `rome-summer-time-regression`, `rome-summer-time-holdout`. Exact JSON dates and times.
- F-024: `estimation@1.0.0` (area `estimation`): `critical-path-regression`, `critical-path-holdout`, `calibration-regression`, `calibration-holdout`, `three-point-regression`, `unit-choice-regression`, `missing-figure-regression`, `missing-figure-holdout`. Exact JSON; a missing figure expects a decline.
- F-025: `research@1.0.0` (area `research`): `single-source-regression`, `single-source-holdout`, `two-source-regression`, `two-source-holdout`, `newest-wins-regression`, `newest-wins-holdout`, `unanswerable-regression`, `unanswerable-holdout`. Exact JSON answers over supplied sources with the ids they rely on; an unanswerable question expects `{"answer": null, "sources": []}`.
- F-039: `aero-design@1.0.0` (areas `math`, `cad-3d`): 15 cases (`aero-sizing-*`, `aero-speeds-*`, `aero-stability-*`, `aero-tail-*`, `aero-power-endurance-*`, `aero-solar-*`, `aero-rib-naca*`), graded by the numeric tolerance grader and a cad-3d reference runner.
- F-079-T01: `search-memory@1.0.0` (area `conversation-memory`), written from the F-078 template: 14 cases over one invented corpus (`examples/search-memory-v1/corpus.json`: documents, facts, chat episodes, Italian and English): answerable `plant-swap-date-regression`, `reading-club-date-regression`, `review-time-regression`, `charger-power-holdout`, `cake-eggs-holdout`, `parcel-date-holdout`; unanswerable (expected `UNKNOWN`) `unknown-pool-regression`, `unknown-coach-regression`, `unknown-repair-holdout`, `unknown-closing-holdout`; contradictory (expected `CONFLICT`) `conflict-weather-regression`, `conflict-chairs-regression`, `conflict-parking-holdout`, `conflict-kiln-holdout`. New export `scoreSearchMemory` scores a reply correct, wrong, declined or conflict, so a consumer can score a search engine's answers on the same cases. Rules: PROTOCOL, "Search-memory scoring". `src/index.ts` changes, so the engine hash changes. No real-model run.

Pack case changes since 0.11.1:

- `image-generation@1.0.0`, `scheduling-time@1.0.0`, `estimation@1.0.0`, `research@1.0.0`, `aero-design@1.0.0`, `search-memory@1.0.0`: new packs; every case above is added.
- `bilingual-it-en`: added none; changed the expectation of all four cases; removed none.
- `tool-use`: added six native tool-calling cases (`native-choose-tool-*`, `native-arguments-*`, `native-unoffered-tool-*`); changed the prompts and response schema of the six text cases (expectations unchanged); removed none. Every other pack: unchanged.

## 0.11.1 — coding runner and executor errors

Fixes found by a consumer's review of the 0.11.0 adoption (#107):

- B-004: when no container engine or image is available, `examples/coding-v1/runner.mjs` now writes an `error` result that names the fix (`complete: false`, 0 checks) before any model call. It used to ask the model and then crash without a report. The runner accepts `--docker=PATH`.
- B-005: the container executor now rejects when the engine client fails to start, instead of returning exit code `null`. The coding and OpenSCAD graders report an executor rejection as `error` (`executor-error`), never as a graded `failed` that counts as covering the case, and both reference runners report it as `error`. Exit codes never mark an executor fault, because the candidate controls its own.

The engine hash is unchanged. Pack definitions and grading of candidate output are unchanged. No real-model run.

Pack case changes since 0.11.0:

- Every pack: added none; changed none; removed none.

## 0.11.0 — domain packs: italian-quality, cad-3d, code-review

Three new independently versioned packs, each with regression and holdout cases and a deterministic grader proven by fixtures. Holdouts are public and therefore contamination-exposed (owner decision H1):

- `italian-quality@1.0.0` (area `language-translation`): `summary-service-regression`, `summary-report-holdout`, `rewrite-anglicisms-regression`, `rewrite-bureaucratic-holdout`, `register-formal-regression`, `register-informal-holdout`. Italian-only free text graded by `rubric-v1`.
- `cad-3d@1.0.0` (area `cad-3d`): `slicer-wall-layers-regression`, `slicer-flow-limit-holdout`, `material-outdoor-bracket-regression`, `material-damp-isolation-holdout`, `tolerance-clearance-pin-regression`, `tolerance-shrinkage-compensation-holdout` (exact-answer questions), and `spacer-cylinder-regression`, `l-bracket-regression`, `open-tray-holdout`, `flanged-bushing-holdout` (OpenSCAD coding tasks). The reference runner `examples/cad-3d-v1/runner.mjs` renders each candidate in a throwaway container (pinned `openscad/openscad:2021.01`, no network). The grader measures the STL bounding box and volume outside the container. A missing container engine or image gives an `error` result that names the fix. CI uses stand-ins. A real render of every fixture passed on the owner's Mac on 2026-11-25. Known limitation: only the bounding box and volume are measured, so a wrong shape with the right extents and volume passes, for example a mirrored L-bracket.
- `code-review@1.0.0` (area `code-review`): `sql-and-bounds-regression`, `race-and-leak-regression`, `path-and-nan-regression`, `command-and-retry-holdout`, `listener-and-mutation-holdout`, `token-and-cache-holdout`. Invented code excerpts with seeded security, logic, concurrency and resource defects, graded by `defects-v1`.

Also:

- New expected kind `defects`, with the deterministic defect-finding grader `src/defects.ts` (catalog grader `defects-v1`). A finding covers at most 10 lines, and every excerpt is longer than 20 lines, so whole-file or every-line answers fail.
- B-003: the coding grader now returns at its timeout.

The engine hash changes, so automatic cache reuse requires 0.11.0 evidence. The generated catalog lists 108 cases. Existing pack definitions are unchanged. No real-model run.

Pack case changes since 0.10.0:

- `italian-quality@1.0.0`, `cad-3d@1.0.0`, `code-review@1.0.0`: new packs; every case above is added.
- Every other pack: added none; changed none; removed none.

## 0.10.0 — domain packs: coding, logic-math, embedded

Three new independently versioned packs, each with regression and holdout cases and a deterministic grader proven by fixtures:

- `coding@1.0.0` (area `coding`): `parse-duration-regression`, `slugify-regression`, `merge-intervals-holdout`, `dependency-order-holdout`. Python and TypeScript functions graded out of process against expected values the candidate never sees; the reference runner `examples/coding-v1/runner.mjs` asks a loopback Ollama model and runs each candidate in a throwaway container (Docker Desktop or colima). Holdouts are public and therefore contamination-exposed (owner decision H1).
- `logic-math@1.0.0` (area `math` and `logic-planning`): `jars-total-regression`, `price-change-regression`, `multiples-sum-holdout`, `fraction-sum-holdout`, `race-order-regression`, `task-schedule-regression`, `digit-swap-holdout`, `key-box-holdout`. Exact-answer cases.
- `embedded@1.0.0` (new core area `embedded`): `blink-millis-esp32-regression`, `debounce-toggle-uno-regression`, `pwm-fade-esp32-holdout`, `serial-command-uno-holdout` (Arduino and ESP32 sketches: static checks and an arduino-cli compile against arduino:avr 1.8.6 and esp32:esp32 3.0.7, marked expensive), `led-blink-gpiozero-regression`, `pwm-servo-rpigpio-regression`, `button-toggle-gpiozero-holdout`, `edge-counter-rpigpio-holdout` (Raspberry Pi Python: byte-compilation and AST checks). Nothing is uploaded or run; the reference runner is `examples/embedded-v1/runner.mjs`.

Also: the deterministic rubric grader for free text (`src/rubric.ts`), and the area taxonomy gains `embedded` (minor protocol change). The engine hash changes, so automatic cache reuse requires 0.10.0 evidence. The generated catalog lists 86 cases. Existing pack definitions and grading are unchanged. No real-model run.

Pack case changes since 0.9.3:

- `coding@1.0.0`, `logic-math@1.0.0`, `embedded@1.0.0`: new packs; every case above is added.
- Every other pack: added none; changed none; removed none.

## 0.9.1 — harness 8.17.0

Development harness reconciled to `8.17.0` (suggested pauses in `work-usage`, done-steps table and Who/Agent cell rules, and `check:freshness` empty-backlog milestone prompt). No package code, protocol, grading or evidence change; the engine hash is unchanged. No real-model run.

## 0.9.0 — focused evaluation packs

Six independently versioned packs add focused regression and holdout coverage: `structured-output-robustness@1.0.0` (six constrained JSON/schema cases), `tool-use@1.0.0` (six selection/argument cases), `bilingual-it-en@1.0.0` (four Italian/English cases), `multi-step-agent@1.0.0` (four deterministic scripted-runner cases), `refusal-permission@1.0.0` (four refusal/permission cases) and `long-context@1.0.0` (four varied-depth retrieval cases). The generated catalog contains all 66 cases. Existing pack definitions, grading and evidence remain unchanged. No real-model run.

## 0.8.0 — incremental runs

Incremental campaigns (F-011): `run --pending --ledger=<file>` executes new, changed, stale or identity-mismatched cases while listing ledger-current cases as the neutral `not-run / skipped-current`; ordinary report shape and pass/fail exit semantics remain intact. Private run reports are atomically checkpointed after each finished case, and `run --resume=<report>` carries forward only graded results when the source, pack, evaluator, configuration, registry, scenario and available runtime/model identity still match. Partial and resumed reports merge only their graded cases into a ledger; the API and CLI report `added`, `replaced`, `kept-newer` or `unchanged`, with newer evidence and a deterministic equal-time report-hash tie-breaker winning conflicts. The engine hash changes, so automatic cache reuse requires 0.8.0 evidence. No real-model run.

Pack case changes since 0.7.1:

- `general-assistant-expanded@1.0.0`: added none; changed none; removed none.
- `neutral-smoke-schema@1.0.0`: added none; changed none; removed none.
- `neutral-smoke@1.1.0`: added none; changed none; removed none.

## 0.7.1

Development harness reconciled to 5.4.0 (effort totals, estimate calibration reminder, actual effort column, queue-ordered backlog). No package code, protocol, grading or evidence change; the engine hash is unchanged. No real-model run.

## 0.7.0

Identity-bound ledger coverage (B-002, docs/LEDGER.md): ledger schema 2 records each run's model digest, runtime hash (`runtimeHash(report)`: identity proof and runtime), scenario hash (`scenarioHash(environment)` or null) and an optional opaque consumer `--source-key`; `gauntlet pending` and `pendingCases` take the intended identity (`--model-digest`, `--runtime-hash`, `--scenario-hash=<sha256|none>`, `--source-key`) and name `model-changed`, `runtime-changed`, `scenario-changed` or `source-changed`. Unset fields do not constrain. Every case outside the system layer follows the model digest and runtime, every case follows the scenario, and every runner case (any layer) follows the source key. The runtime hash includes the Node version, so a Node upgrade makes model cases `runtime-changed` for a consumer that passes `--runtime-hash`. `gauntlet identity --report=…` prints the identity a report records. Recording the same report again with a different source key is refused; `sha256:` digest prefixes compare equal. Schema 1 ledgers stay readable as unknown identity, which never covers a constrained query; recording upgrades the file to schema 2. Consumers adopt it by passing the identity they intend to run under; without it, behaviour matches 0.6.0. `docs/LEDGER.md` now ships in the package. The engine hash changes with the new exports, so cache reuse needs evidence produced by 0.7.0. No real-model run.

## 0.6.0

Run ledger and pending cases (F-010, docs/LEDGER.md): `gauntlet ledger` records into a consumer-owned, metadata-only ledger the cases a saved report ran, refusing reports of another pack definition; `gauntlet pending` lists new, changed, stale or other-profile cases of the given packs and exits 1 when any are pending, 2 on an error. Only graded results (passed or failed) cover a case: an error from an unanswering runtime covers nothing. System cases run without a profile stay covered under any model profile. Consumer-agnostic. Grading, packs and protocol 0.4 evidence are unchanged; the engine hash changes with the new exports, so cache reuse needs evidence produced by 0.6.0 (ledger coverage does not depend on the engine). No real-model run.

## 0.5.0

Separate 28-case `general-assistant-expanded@1.0.0` pack with transcript contract and generated index (F-008). Repeatable candidate comparisons: bounded summary with full requested and observed identity, repeat/result identities, explicit mismatch reasons, error/not-run counts, incomplete state and unknown output/cache usage; no automatic promotion (F-009, docs/COMPARISONS.md). Original smoke packs, grading and protocol 0.4 evidence are unchanged. No real-model run.

## 0.4.1

Explicit per-case Ollama JSON/schema response formats, separate structural smoke pack, mode-visible plans and conservative pack/cache identity. Unconstrained defaults, semantic grading and failure captures remain unchanged. Other backends reject unsupported formats. No real-model run.

## 0.4.0

Opt-in private final-reply failure sidecars, fixed file/count/byte caps, source-bound bounded inspection, explicit case selection and a three-case diagnostic budget. Grading unchanged; public reports mark diagnostic instrumentation and ordinary reuse excludes it. Protocol0.4 reads earlier0.2/0.3 evidence without claiming engine-equivalent reuse. Adopt released harness4.4.1 optional metadata accounting/entry bridges; no native client source verification or real-model run.

## 0.3.0

Reusable local machine profiles and owner-declared load scenarios, machine inspection/compatibility admission, CLI/API environment selection and complete scope binding in reports/cache/comparison/reviewed exports. Shared common evidence retains original host/runtime/source and authorization checks. Legacy0.2 reports remain readable; only0.3 matching evidence is reused. No workload generator, schedule, model campaign or independent stress attestation.

## 0.2.0

Generated case/area/capability index, conservative private evidence reuse with evaluator/runtime/source identity, current admission gates and shared preflight cancellation/budget. Streaming Ollama timings, bounded host/device/model samples and cold/warm residency reporting. Local llama.cpp and MLX-LM adapters with owner manifests and checked artifacts. Real runtime installations and model campaigns remain separately measured consumer work.

## 0.1.1

SIGINT/SIGTERM now cancels active HTTP/runner work, reaps the owned process group and leaves later cases not-run. Signal handlers are removed after the suite. B-001; committed failing signal regressions precede the fix. No consumer adoption is required for release.

## 0.1.0

Independent evaluation contracts and CLI, direct local Ollama cases, registered runner bridge, bounded evidence, fixture-aware holdout assessment and reviewed profile exports. Core project-harness 4.2.1 adoption. No live model qualification or built-in coding sandbox.

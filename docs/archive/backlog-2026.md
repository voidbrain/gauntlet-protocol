# Closed records, 2026

<!-- archive-recap:start -->
## Weekly closure recaps

Closed records in this archive, grouped by closing date (Monday–Sunday). Links open the first section for that week; current status stays in the active backlog.

| Closing week | Features closed | Bugs closed |
|---|---:|---:|
| [2026-12-28 – 2027-01-03](#archive-week-2026-12-28) | 5 | 4 |
| [2026-12-21 – 2026-12-27](#archive-week-2026-12-21) | 4 | 7 |
| [2026-12-14 – 2026-12-20](#archive-week-2026-12-14) | 22 | 4 |
| [2026-11-30 – 2026-12-06](#archive-week-2026-11-30) | 2 | 2 |
| [2026-11-23 – 2026-11-29](#archive-week-2026-11-23) | 11 | 4 |
| [2026-11-09 – 2026-11-15](#archive-week-2026-11-09) | 12 | 1 |
| [2026-11-02 – 2026-11-08](#archive-week-2026-11-02) | 1 | 1 |
<!-- archive-recap:end -->

<a id="archive-week-2026-11-02"></a>
### F-001

**Independent evaluation protocol and bounded CLI**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P1 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining action. Protocol release accepted on its own deterministic evidence.

| | |
|---|---|
| **Issue** | Capability qualification needs bounded, comparable and reviewable evidence distinct from system regressions. |
| **Reproduce** | Validate and plan neutral packs, run trusted fixtures and compare frozen results. |
| **Check** | Strict inputs; explicit execution and cost opt-ins; bounded process/provider calls; unknown and skipped evidence preserved; reviewed exports; no consumer dependency. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Source/CLI and sixteen deterministic tests pass locally. Core harness 4.2.1 adopted with project settings only. First independent report-only review identified four issues; committed regressions 34371e7 failed before fixes and pass after. Follow-up review found cross-capability holdout reuse; committed reproduction precedes its global fixture-exclusion fix. Review: fresh-context report-only review completed, all five findings resolved; [review](../reviews/2026-11-09-protocol-v1.md). CI 42533767427 passed Node24 validate at exact head 824a5d9, merged in PR #1. No remaining protocol-release action; no real-model qualification claimed. NERV integration is consumer-owned and never a release gate. No live campaign is required for protocol acceptance.

Closed 2026-11-08: [PR #2](https://github.com/voidbrain/gauntlet-protocol/pull/2) merged (closing date added 2026-12-13 from its own archived evidence at the harness 13.1.1 reconcile, F-042-T01).

**Estimates:** Small remaining effort at closure: no work remains. Initial 2–3 day estimate was not a measured duration.

| Field | Value |
|---|---|
| PR / evidence | [PR #1](https://github.com/voidbrain/gauntlet-protocol/pull/1); failing review regressions 34371e7; local 16-test acceptance |
| Opened | 2026-11-09 |
| Verification | Unit/integration: 16 deterministic tests, typecheck/build and harness checks passed in CI 42533767427 on 2026-11-08 UTC. Review: independent report-only review, five findings resolved. |
| Reviewed | 2026-11-09 |

</details>

---

## Reconciliation addendum, 2026-11-09

F-001 was archived by [PR #2](https://github.com/voidbrain/gauntlet-protocol/pull/2), CI 42534060898 validate passed. The original record remains unchanged. Subsequent cancellation repair is separately owned by B-001.


### B-001

**Owner cancellation leaves detached evaluation runners alive**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P1 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining action. Cancellation fix released as v0.1.1.

| | |
|---|---|
| **Issue** | SIGINT/SIGTERM of the outer CLI bypassed detached runner cleanup and its deadline timer. |
| **Reproduce** | Launch a sleeping registered runner, signal its owner and probe the runner PID. |
| **Check** | Both signals terminate and reap the active owned process group, leave later cases not-run, preserve incomplete evidence and remove signal handlers; no model calls. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Catch suite SIGINT/SIGTERM with an abort controller, combine HTTP cancellation signals, kill/reap owned external groups, stop subsequent work and remove listeners in finally. Upstream 0.1.1; no consumer adoption gate. SIGKILL/machine-loss and independently detached descendants remain explicit platform limits. Review: fresh-context report-only review found no remaining issues; both signal regressions and independent fake-provider abort/listener probe pass. [Review](../reviews/2026-11-09-cancellation.md). CI 42534614317 validate passed Node24 at exact head 7c8d87e, merged in PR #3; v0.1.1 published. No remaining upstream action.

Closed 2026-11-08: [PR #3](https://github.com/voidbrain/gauntlet-protocol/pull/3) merged (closing date added 2026-12-13 from its own archived evidence at the harness 13.1.1 reconcile, F-042-T01).

**Estimates:** Small remaining effort at closure: no work remains; initial under-one-day estimate was not a measured campaign duration.

| Field | Value |
|---|---|
| PR / evidence | [PR #3](https://github.com/voidbrain/gauntlet-protocol/pull/3); Test: test/cancellation.test.ts; f062c28 committed both failing signal regressions before fix. |
| Opened | 2026-11-09 |
| Verification | Unit/integration: both immutable signal regressions pass locally after fix; Review: independent report-only review passed; CI 42534614317 passed all 18 deterministic tests and build/typecheck/harness checks on Node24. |
| Reviewed | 2026-11-09 |

</details>

---

B-001 reconciliation: [PR #4](https://github.com/voidbrain/gauntlet-protocol/pull/4), documentation only; implementation acceptance remains PR #3 / CI 42534614317.


<a id="archive-week-2026-11-09"></a>
### F-002

**Generated capability index and conservative evidence reuse**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned implementation action; released as v0.2.0.

| | |
|---|---|
| **Issue** | Generated capability index and conservative evidence reuse. |
| **Reproduce** | Exercise CLI/API with neutral packs and fake local runtimes. |
| **Check** | Generate a stable case/area/capability index from packs. Reuse only complete passing evidence matching current pack/grader, exact profile/runtime/model identity, environment and explicit freshness; retain original report timestamps and provenance; never reuse system results across changed sources or grant qualification. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Generate a stable case/area/capability index from packs. Reuse only complete passing evidence matching current pack/grader, exact profile/runtime/model identity, environment and explicit freshness; retain original report timestamps and provenance; never reuse system results across changed sources or grant qualification. Owned strict checks, deterministic join tests, documentation, independent review and Node24 CI42572655186 passed. Closed 2026-11-09 on v0.2.0; no downstream acceptance gate.

**Estimates:** Small remaining effort at closure: no work remains. Original 2–3 day estimate was not measured elapsed/token cost.

| Field | Value |
|---|---|
| PR / evidence | [PR #5](https://github.com/voidbrain/gauntlet-protocol/pull/5); Review: fresh-context report-only review passed after three immutable regressions068eb6f; CI42572655186 passed, merged PR #5, tagged v0.2.0. |
| Opened | 2026-11-09 |
| Verification | 2026-11-09 Unit/integration: CI42572655186 validate passed Node24 typecheck/build and all28 deterministic tests. Review: fresh-context report-only recheck passed after three immutable failing regressions068eb6f. Released v0.2.0; no live-model or consumer acceptance claimed. |
| Reviewed | 2026-11-09 |

</details>

---


### F-003

**Measured cold/warm inference and host telemetry**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned implementation action; released as v0.2.0.

| | |
|---|---|
| **Issue** | Measured cold/warm inference and host telemetry. |
| **Reproduce** | Exercise CLI/API with neutral packs and fake local runtimes. |
| **Check** | Retain provider load/prompt/generation timing and tokens, sample host/process/model allocation with declared interval/coverage/unknown GPU values, separate cold and warm calls, bound telemetry requests and cleanup. No model run is a release gate. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Retain provider load/prompt/generation timing and tokens, sample host/process/model allocation with declared interval/coverage/unknown GPU values, separate cold and warm calls, bound telemetry requests and cleanup. No model run is a release gate. Owned strict checks, deterministic join tests, documentation, independent review and Node24 CI42572655186 passed. Closed 2026-11-09 on v0.2.0; no downstream acceptance gate.

**Estimates:** Small remaining effort at closure: no work remains. Original 2–3 day estimate was not measured elapsed/token cost.

| Field | Value |
|---|---|
| PR / evidence | [PR #5](https://github.com/voidbrain/gauntlet-protocol/pull/5); Review: fresh-context report-only review passed after three immutable regressions068eb6f; CI42572655186 passed, merged PR #5, tagged v0.2.0. |
| Opened | 2026-11-09 |
| Verification | 2026-11-09 Unit/integration: CI42572655186 validate passed Node24 typecheck/build and all28 deterministic tests. Review: fresh-context report-only recheck passed after three immutable failing regressions068eb6f. Released v0.2.0; no live-model or consumer acceptance claimed. |
| Reviewed | 2026-11-09 |

</details>

---


### F-004

**Explicit local alternative runtime adapters**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned implementation action; released as v0.2.0.

| | |
|---|---|
| **Issue** | Explicit local alternative runtime adapters. |
| **Reproduce** | Exercise CLI/API with neutral packs and fake local runtimes. |
| **Check** | Add tested local llama.cpp and MLX-LM adapters with independently checked model artifacts, explicit runtime identity/configuration and capability limits. No implicit installation/download or provider changes; native Ollama remains default. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Add tested local llama.cpp and MLX-LM adapters with independently checked model artifacts, explicit runtime identity/configuration and capability limits. No implicit installation/download or provider changes; native Ollama remains default. Owned strict checks, deterministic join tests, documentation, independent review and Node24 CI42572655186 passed. Closed 2026-11-09 on v0.2.0; no downstream acceptance gate.

**Estimates:** Small remaining effort at closure: no work remains. Original 2–3 day estimate was not measured elapsed/token cost.

| Field | Value |
|---|---|
| PR / evidence | [PR #5](https://github.com/voidbrain/gauntlet-protocol/pull/5); Review: fresh-context report-only review passed after three immutable regressions068eb6f; CI42572655186 passed, merged PR #5, tagged v0.2.0. |
| Opened | 2026-11-09 |
| Verification | 2026-11-09 Unit/integration: CI42572655186 validate passed Node24 typecheck/build and all28 deterministic tests. Review: fresh-context report-only recheck passed after three immutable failing regressions068eb6f. Released v0.2.0; no live-model or consumer acceptance claimed. |
| Reviewed | 2026-11-09 |

</details>

---

F-002/F-003/F-004 acceptance reconciliation: [PR #6](https://github.com/voidbrain/gauntlet-protocol/pull/6), documentation only; implementation acceptance is PR #5 / CI42572655186.


## Closed 2026-11-09

### F-005

**Reusable machine profiles and load-scenario evidence scope**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned implementation action; publishedv0.3.0 after owned CI/review.

| | |
|---|---|
| **Issue** | Common evaluation results can serve several consumers, but machine/load declarations need reusable contracts and explicit evidence identity rather than duplicated consumer-only plans. |
| **Reproduce** | Plan and run a neutral fixture with machine/scenario declarations, then request reuse from another consumer, a different scenario and a mismatched host. |
| **Check** | Strict non-executable machine/scenario contracts; local host compatibility and explicit owner load confirmation before probes/reuse; report/cache/compare/export preserve scope; full definition changes and unscoped evidence cannot stand in for requested conditions. CLI and library fixtures verify the joins; legacy evidence stays readable; no app, model or power setting is changed. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Implemented for0.3.0: [reusable environment contract](../ENVIRONMENTS.md), neutral load examples, machine inspection and explicit current owner scenario confirmation. Complete definitions bind evidence; original host/runtime/source identity and authorization remain. Performance comparisons require fresh measurements; declarations are not independent load verification. Publishedv0.3.0 at b605107 after PR7 exacthead170611f / CI42607576561 passed. Closed 2026-11-09 on the published tag, independently of consumers.

**Estimates:** Small remaining effort, estimated2026-11-09: implementation and seven focused neutral joins pass; independent review, final CI and publication are complete; no remaining effort. No live campaign estimate or spend is implied.

| Field | Value |
|---|---|
| PR / evidence | [PR #7](https://github.com/voidbrain/gauntlet-protocol/pull/7); Acceptance reconcile: [PR #8](https://github.com/voidbrain/gauntlet-protocol/pull/8); Test: test/environments.test.ts; Review: [fresh-context report](../reviews/2026-11-09-environments-independent.md), strict-enum finding fixed after unchanged failing regressione7f7183; seven focused tests pass, no remaining findings. |
| Opened | 2026-11-09 |
| Verification | Unit/integration: seven machine/scenario/CLI/reuse fixtures pass, all35 deterministic tests plus typecheck/build/index/backlog/rule checks passed locally; CI42607576561 passed typecheck/build, all35 tests, index, packaged CLI and harness/record checks. Releasedv0.3.0. No real load/model qualification. |
| Reviewed | 2026-11-09 |

</details>

---

## Closed 2026-11-09

### F-006

**Private failed-reply diagnostics and selected reruns**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed2026-11-09 on published0.4.0 and automated private-diagnostic acceptance.

| | |
|---|---|
| **Issue** | A failed structured-output result stores only a response hash, so its final reply cannot be inspected or recovered from the report. |
| **Reproduce** | Run an invented malformed-JSON reply; inspect its report and optional new private capture directory. |
| **Check** | Explicit new external private directory, default off, final failed reply only, no prompts/expected answers/hidden reasoning; file/count/aggregate caps and no overwrite/link/checkout writes; hashes bind report/case/fixture/response; failure grades unchanged; source-qualified selected cases and fresh execution; no live model call or consumer adoption gate. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Implemented optional private sidecars and bounded inspector plus explicit case selection. Wire reports advance to0.4 with a diagnostic marker and retain older evidence reading; prepared package0.4.0 invalidates engine-mismatched reuse correctly. No old response can be recovered from its hash. Closed2026-11-09 after PR #9 exacthead886cf0c / CI42679371024 passed41 deterministic fixtures and packaging/static checks, mergedmain77f766d; v0.4.0 published. Independent fresh-context discovery gap was fixed after committed failing regression and rechecked6/6 without blocker. Adopt released harness4.4.1 optional registration rule/metadata ledger, preserving project execution/privacy requirements and marking native counters unknown.

**Estimates:** Small at closure2026-11-09; no implementation or acceptance remains. No real campaign required.

| Field | Value |
|---|---|
| PR / evidence | Release acceptance: [PR #10](https://github.com/voidbrain/gauntlet-protocol/pull/10); [PR #9](https://github.com/voidbrain/gauntlet-protocol/pull/9); Review: independent fresh-context Git-discovery finding fixed after committed regression and rechecked without blocker; |
| Opened | 2026-11-09 |
| Verification | Unit/integration: 2026-11-09 Unit/integration: PR9 exacthead886cf0c / CI42679371024 passed41 fixtures/typecheck/build/packaging/static checks, mergedmain77f766d and publishedv0.4.0. Independent recheck6/6 found no blocker. No live model or client-loading acceptance. |
| Reviewed | 2026-11-09 |

</details>

---

## Closed 2026-11-09

### F-007

**Explicit Ollama structured-output contracts**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining reusable release work.

| | |
|---|---|
| **Issue** | Prompt-only JSON smoke failures do not establish schema-constrained Ollama behavior. |
| **Reproduce** | Plan/run the original smoke pack and the separate schema smoke pack with the same model profile. |
| **Check** | Explicit JSON/schema forwarding; bounded local schemas; no answer leakage; unsupported backends reject; mode changes pack/cache identity; independent grading and private captures unchanged; deterministic tests, CLI and release evidence. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed2026-11-09 after PR #11, CI42686856664 at4ea30d3, merged8d99d9f and releasedv0.4.1.43 deterministic tests/typecheck/build/package checks passed. Review: fresh-context report found preflight metadata admission ordering; unchanged committed regression316d28b fails before fix4ea30d3 and now passes; independent valid-manifest fetch spy confirmed zero probes. No remaining release action; consumer adoption is not a release gate. Optional per-case responseFormat selects JSON mode or a bounded object schema; omission preserves the original request. Separate neutral-smoke-schema pack supplies structural types without answer enums/constants. No real model call authorized or executed. Public reports retain pack identity and grades; no raw responses added. Existing identical-prompt holdout exclusions remain intact across format modes.

**Estimates:** Small at closure2026-11-09: no remaining release effort; provider support checked against official Ollama documentation, live Gemma acceptance remains unknown.

| Field | Value |
|---|---|
| PR / evidence | [PR #11](https://github.com/voidbrain/gauntlet-protocol/pull/11);42 deterministic fixtures |
| Opened | 2026-11-09 |
| Verification | Unit/integration:43 deterministic tests, typecheck/build and package checks passed CI42686856664 on2026-11-09. Review: independent report-only review, admission finding resolved. Documentation consistency reviewed against README, AGENTS, area notes, backlog rules and style guide. |
| Reviewed | 2026-11-09 |

</details>

---

## Closed 2026-11-11

### F-008

**Expand the common evaluation pack beyond ten smoke cases**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned action. The expanded pack and deterministic release acceptance are complete.

| | |
|---|---|
| **Issue** | The ten-case neutral smoke pack is too narrow to support broad capability comparisons. |
| **Reproduce** | Owner request 2026-11-10: expand reusable evaluation coverage and make candidate comparisons reproducible. |
| **Check** | Versioned coverage includes paraphrases, ambiguity, multi-turn corrections, invalid tool arguments, refusal, prompt injection and harder held-out cases. Strict semantic grading remains separate from structural validity; deterministic grader fixtures prove both correct and deliberately incorrect answers. Held-out labels alone never imply confidentiality or isolation. |

<details>
<summary>Next action, estimates and evidence</summary>

**Initial plan 2026-11-10:** Three source-owned tasks covered contract assessment, implementation and deterministic release acceptance. No model acceptance advanced because a plan existed.

**Next action / closure evidence:** Closed 2026-11-11 after T01 defined the 28-identity general-assistant-expanded@1.0.0 matrix and transcript boundary, T02 implemented the separate pack and generated index, and T03 proved exact positive semantics across all seven capability groups plus a structurally valid negative result. PR #22 merged as f7214ec; CI 42928961766 passed all 46 deterministic tests and required validation. Original smoke packs and evidence remain unchanged. No consumer adoption, live model campaign, download or installation gates this reusable release.

**Estimates:** Small at closure: no remaining owned work. Live model availability and campaign cost remain unknown and separately scoped.

| Field | Value |
|---|---|
| PR / evidence | [PR #23](https://github.com/voidbrain/gauntlet-protocol/pull/23) closure reconciliation; [PR #22](https://github.com/voidbrain/gauntlet-protocol/pull/22) T03 acceptance; [PR #20](https://github.com/voidbrain/gauntlet-protocol/pull/20) T02 expanded pack; [PR #18](https://github.com/voidbrain/gauntlet-protocol/pull/18) T01 contract; reconciliation PRs #19 and #21 |
| Opened | 2026-11-10 |
| Closed | 2026-11-11 |
| Verification | CI 42928961766 passed 46 deterministic tests, typecheck, build, generated index and required repository checks at merged PR #22. Earlier T01/T02 CI runs 42927563424 and 42928393224 passed. No real-model qualification claimed. |
| Reviewed | 2026-11-11 |

</details>

---

## Closed 2026-11-11

### F-009

**Define repeatable candidate comparisons**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No remaining owned action. The comparison contract, summary and deterministic acceptance are complete and released in v0.5.0.

| | |
|---|---|
| **Issue** | Existing report comparison needs an explicit repeatable protocol for broader candidate evaluation rather than treating one smoke pass as competence. |
| **Reproduce** | Owner request 2026-11-10: expand reusable evaluation coverage and make candidate comparisons reproducible. |
| **Check** | Preserve exact requested/actual model, runtime, context, sampling, thinking, quantization and environment identities; repeated outcomes, failures/errors/not-run, cold/warm latency and measured input/output/cache tokens retain provenance and unknown coverage. Structural validity and semantic success are reported separately. Incompatible configurations are rejected or explicitly separated; no automatic promotion follows. |

<details>
<summary>Next action, estimates and evidence</summary>

**Initial plan 2026-11-10:** Three source-owned tasks now cover contract assessment, implementation and deterministic release acceptance. Effort is remaining work, with assumptions/uncertainty in each task; no implementation or model acceptance advances because a plan exists. Material expansion or distinct outcome splitting requires owner agreement.

**Next action / closure evidence:** Closed 2026-11-11 after T01 defined the bounded candidate matrix, compatible comparison dimensions and repetition policy (docs/COMPARISONS.md), T02 implemented the identity-rich bounded summary with explicit mismatch reasons, and T03 proved that a successful baseline stays beside explicit error and not-run counts, incomplete state and unknown output/cache usage, with a documented CLI comparison. PR #28 merged as eba3c05; CI 42973260515 passed 48 deterministic tests and required validation. No automatic promotion follows a comparison. Released in v0.5.0. No consumer adoption, live model campaign, download or installation gates this reusable release; expanded-pack campaigns remain separately scoped consumer work.

**Estimates:** Small at closure: no remaining owned work. Live model availability and campaign cost remain unknown and separately scoped.

| Field | Value |
|---|---|
| PR / evidence | [PR #29](https://github.com/voidbrain/gauntlet-protocol/pull/29) closure reconciliation and v0.5.0 release; [PR #28](https://github.com/voidbrain/gauntlet-protocol/pull/28) T03 acceptance; [PR #27](https://github.com/voidbrain/gauntlet-protocol/pull/27) reconciles T02 verification; [PR #26](https://github.com/voidbrain/gauntlet-protocol/pull/26) implements T02 comparison summary; [PR #25](https://github.com/voidbrain/gauntlet-protocol/pull/25) reconciles T01 verification; [PR #24](https://github.com/voidbrain/gauntlet-protocol/pull/24) implements T01 comparison contract; [PR #15](https://github.com/voidbrain/gauntlet-protocol/pull/15) upfront plan and harness4.7.0 reconciliation; [PR #14](https://github.com/voidbrain/gauntlet-protocol/pull/14) backlog registration |
| Opened | 2026-11-10 |
| Closed | 2026-11-11 |
| Verification | CI 42973260515 passed 48 deterministic tests, typecheck, build, generated index and required repository checks at merged PR #28. Earlier T01/T02 CI runs 42972124601 and 42972801436 passed. No real-model qualification claimed. |
| Reviewed | 2026-11-11 |

</details>

---

## Closed 2026-11-11

### F-010

**Report pending cases against a consumer’s run ledger**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No action remains; release 0.6.0 is published.

| | |
|---|---|
| **Issue** | A consumer that pins a release cannot tell which cases it has never run: NERV pinned 0.5.0 and its 28 new `general-assistant-expanded` cases went unrun and unindexed (voidbrain/nerv F-074). Each consumer would otherwise rewrite the same comparison. |
| **Reproduce** | Pin a release that adds or changes a pack in a consumer with earlier admitted reports; nothing lists the cases that lack a matching run. |
| **Check** | `gauntlet pending --packs=… --ledger=…` lists every new, changed and stale case (by pack id, version and case hash) and exits non-zero when any are pending; `gauntlet ledger record` adds entries only from admitted reports; the ledger holds metadata only. Consumer-agnostic: no consumer name, path or policy in Gauntlet. Released with a CHANGELOG entry. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-11 after PR #34 / CI 43020317739 passed, merged fc6ec02, and v0.6.0 was tagged and published on GitHub. Consumers adopt it in their own backlogs (voidbrain/nerv F-074-T07).

**Estimates:** Small remaining effort: zero; released.

| Field | Value |
|---|---|
| PR / evidence | [PR #34](https://github.com/voidbrain/gauntlet-protocol/pull/34). Test: test/ledger.test.ts. Review: fresh-context design review (Opus): one blocker (an error result from an unanswering runtime counted as covering the case, so a campaign against a down endpoint cleared every pending case) and should-fix items (errors exited 1 like pending cases; system cases stayed pending under a profile; missing repeat, newer-run and tie tests), all fixed in #34: only graded results cover, errors exit 2, system cases covered by profile-less runs, ties broken by report hash, symlinked ledger refused and writes atomic. |
| Opened | 2026-11-11 |
| Closed | 2026-11-11 |
| Verification | 2026-11-11 Unit/integration: test/ledger.test.ts (coverage by case definition and profile; new, changed, stale and other-profile; refusal of another pack definition, duplicates and extra fields; idempotent recording; CLI record and pending with exit codes 0/1/2, error results that cover nothing, repeats, newer-run-wins and ties, system cases under a profile, symlinked ledger refused, through saved reports from a fixture runtime); npm test passes. No real-model run. |
| Reviewed | 2026-11-11 |

</details>

---

## Closed 2026-11-11

### B-002

**Ledger coverage ignores model digest, runtime, machine scenario and consumer source**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No action remains; release 0.7.0 is published.

| | |
|---|---|
| **Issue** | F-010-T01 required ledger entries keyed by "model/profile/runtime/settings identity, machine scenario", but v0.6.0 keys coverage on case hash and profile hash only. A run stays covering after the model weights (digest), the runtime build, the machine scenario or the system under test changes, so `pending` reports nothing and a consumer reuses evidence that no longer matches. Found by voidbrain/nerv F-074-T08 on 2026-11-11. |
| **Reproduce** | Record a report in a ledger, then call `pendingCases` for the same pack and profile after changing the model digest, the runtime identity or the environment scenario of the run you intend to make: the case is not pending. A system case run against an older consumer source is also not pending. |
| **Check** | A ledger entry records, from the admitted report, the model digest, a runtime identity hash (`identity` and `runtime`), the environment/scenario hash or null, and an optional opaque `sourceKey` the consumer passes to `ledger record` (no consumer name, path or policy in Gauntlet). `pending` takes the intended identity and lists a case as pending with a named reason (`model-changed`, `runtime-changed`, `scenario-changed`, `source-changed`) when the latest covering entry differs; an unset field in the query does not constrain. Ledger schema version 2 reads version 1 entries as unknown identity, which never covers a constrained query. Metadata only. Fixtures for each reason, for v1 entries and for unconstrained queries. Released with a CHANGELOG entry. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-11 after PR #37 (CI 43061373995) and PR #38 merged, main CI 43062377867 passed on 5a2af1d, and v0.7.0 was tagged and published on GitHub. Consumers adopt it in their own backlogs (voidbrain/nerv F-074-T10).

**Estimates:** Small remaining effort: zero; released. Initial estimate about 1 focused day.

| Field | Value |
|---|---|
| PR / evidence | [PR #37](https://github.com/voidbrain/gauntlet-protocol/pull/37). Test: test/ledger-identity.test.ts, committed failing before the fix (adb0122). The 0.6.0 entry key-set expectation in test/ledger.test.ts changed because this record's Check adds the identity fields. Review: fresh-context design review (Opus) of PR #37: no blocker; should-fix items, all fixed in [PR #38](https://github.com/voidbrain/gauntlet-protocol/pull/38) (PR #37 was green, so no work was pushed to it): runner cases on coding/end-to-end layers ignored the source key, re-recording a report could rewrite its source key, no CLI to obtain the runtime and scenario hashes (`gauntlet identity`); notes applied (Node version in the runtime hash stated, `sha256:` prefix normalised). Their regressions were committed failing first. Planned in [PR #36](https://github.com/voidbrain/gauntlet-protocol/pull/36) (CI 43027105309 success). Found against v0.6.0 ([PR #34](https://github.com/voidbrain/gauntlet-protocol/pull/34)): `LedgerEntry` holds `caseHash` and `profileHash` only, while the F-010-T01 acceptance (archived task file) named runtime and machine scenario. |
| Opened | 2026-11-11 |
| Closed | 2026-11-11 |
| Verification | 2026-11-11 Unit/integration: test/ledger-identity.test.ts (identity recorded from fixture-runtime reports with and without a scenario and source key; refusal of path-like and unbounded keys; model-changed, runtime-changed, scenario-changed and source-changed; unconstrained queries; system cases ignore model fields and model cases ignore the source key; schema 1 read as unknown identity and upgraded on write; all-or-none identity fields; CLI record and pending with exit codes 0/1/2); npm test 61/61 after the review fixes (runner cases on every layer, re-recording, digest prefixes, schema 1 with identity fields, `identity` command, runtime-changed through the CLI). No real-model run. |
| Reviewed | 2026-11-11 |

</details>

---

## Closed 2026-11-14

### F-011

**Incremental runs: only what changed, resumable**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No action remains; incremental evaluation release 0.8.0 is published.

| | |
|---|---|
| **Issue** | Every campaign reran all selected cases, even when `pending` already knew most were current; an interrupted local-model campaign started over. Slow models on small hosts made this costly. |
| **Reproduce** | Run a pack, change one case, run again; interrupt a run after one case; record its partial or resumed report in an existing ledger. |
| **Check** | Only pending cases run; an interrupted run resumes to the same result; partial runs merge into the ledger; releases list changed cases per pack. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-14 after pending-only execution, atomic checkpoints/resume and observable partial-ledger merges passed deterministic regressions and green CI. PR #62 passed CI run 43623044929, merged as 2f8df89, and release [v0.8.0](https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.8.0) was published with per-pack added/changed/removed lists. No real-model run or consumer adoption gates this reusable release.

**Estimates:** Zero remaining. The four scoped steps retain their original baselines and measured elapsed effort in their task files.

| Field | Value |
|---|---|
| PR / evidence | [PR #63](https://github.com/voidbrain/gauntlet-protocol/pull/63) closure; [PR #62](https://github.com/voidbrain/gauntlet-protocol/pull/62) release; [PR #60](https://github.com/voidbrain/gauntlet-protocol/pull/60) partial ledger merges; [PR #58](https://github.com/voidbrain/gauntlet-protocol/pull/58) checkpoint/resume; [PR #56](https://github.com/voidbrain/gauntlet-protocol/pull/56) pending-only runs; reconciliation PRs #57, #59 and #61; roadmap request PR #42. |
| Opened | 2026-11-13 |
| Closed | 2026-11-14 |
| Verification | PR #56 CI 43621050710, PR #58 CI 43621909103, PR #60 CI 43622559868 and release PR #62 CI 43623044929 passed typecheck, build, deterministic tests and required repository checks. Package 0.8.0 and its GitHub release are published; no real-model qualification claimed. |
| Reviewed | 2026-11-14 |

</details>

---

### F-012

**Six new packs: structured output, tools, bilingual, multi-step, refusal, long context**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No action remains; focused-pack release 0.9.0 is published.

| | |
|---|---|
| **Issue** | Three packs existed (smoke, smoke-schema, general-assistant-expanded). They could not tell whether a model could choose tools, keep structured output under pressure, work in Italian, run several steps, refuse escalation or use long inputs. |
| **Reproduce** | `gauntlet packs` listed three packs. |
| **Check** | Six new packs, each with regression and holdout splits, deterministic grader fixtures and an index entry, released in a tagged version. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-14 after all six packs passed deterministic regressions, PR #71 passed green CI and merged, and release [v0.9.0](https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.9.0) was published. No real-model run or consumer adoption gates this reusable release.

**Estimates:** Zero remaining. The seven scoped steps retain their original baselines and measured elapsed effort in their task files.

| Field | Value |
|---|---|
| PR / evidence | [PR #72](https://github.com/voidbrain/gauntlet-protocol/pull/72) closure; [PR #71](https://github.com/voidbrain/gauntlet-protocol/pull/71) release; [PR #70](https://github.com/voidbrain/gauntlet-protocol/pull/70) release readiness; [PR #64](https://github.com/voidbrain/gauntlet-protocol/pull/64), [#65](https://github.com/voidbrain/gauntlet-protocol/pull/65), [#66](https://github.com/voidbrain/gauntlet-protocol/pull/66), [#67](https://github.com/voidbrain/gauntlet-protocol/pull/67), [#68](https://github.com/voidbrain/gauntlet-protocol/pull/68) and [#69](https://github.com/voidbrain/gauntlet-protocol/pull/69) implement the six packs; roadmap request PR #42. |
| Opened | 2026-11-13 |
| Closed | 2026-11-14 |
| Verification | PR #64–#69 CI passed the deterministic pack regressions. Release PR #71 passed required CI before merge; package 0.9.0 and its GitHub release are published. The generated catalog lists all 66 cases. No real-model qualification claimed. |
| Reviewed | 2026-11-14 |

</details>

---

### F-013

**Host-aware profiles: a model that does not fit the host is refused before the run**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />No action remains; host-fit admission and small-host presets are available.

| | |
|---|---|
| **Issue** | Profiles described a model but not what it needed; a campaign on a small host discovered too late that the model did not fit or timed out. |
| **Reproduce** | Plan a 30B profile against a 16 GB host: nothing warned. |
| **Check** | Profiles and environments declare size and memory; `plan` refuses or warns on a misfit; small-host example profiles and limits exist. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-14 after plan-time and execution-time memory admission, accelerator declarations, sized Q4 CPU/GPU profiles and slow-host limits passed deterministic tests and required CI. No model was contacted and no real-model fit was claimed.

**Estimates:** Zero remaining. Both scoped steps retain their original baselines and measured elapsed effort in their task files.

| Field | Value |
|---|---|
| PR / evidence | [PR #76](https://github.com/voidbrain/gauntlet-protocol/pull/76) closure; [PR #75](https://github.com/voidbrain/gauntlet-protocol/pull/75) small-host presets; [PR #74](https://github.com/voidbrain/gauntlet-protocol/pull/74) T02 readiness; [PR #73](https://github.com/voidbrain/gauntlet-protocol/pull/73) host-fit admission; roadmap request PR #42. |
| Opened | 2026-11-13 |
| Closed | 2026-11-14 |
| Verification | PR #73 CI 43650034832 passed 71 deterministic tests and required checks. PR #75 CI 43650490173 passed 72 deterministic tests and required checks. No real-model run. |
| Reviewed | 2026-11-14 |

</details>

---

<a id="archive-week-2026-11-23"></a>
## Closed 2026-11-24

### F-014

**First skill discovery review**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-24: Merged in #83 on green CI; fresh-context review: no blockers, its should-fix figures corrected; check:freshness no longer asks for the skills review; the PR-naming proposal shipped in project-harness v10.9.0 (work:pr), adopted here.

| | |
|---|---|
| **Issue** | The owner turned on the periodic skill discovery review (`reviews.skills.days`: 30) on 2026-11-24; the first run is due. |
| **Reproduce** | `npm run check:freshness` warns that `docs/reviews/skills/<date>.md` is missing. |
| **Check** | [docs/reviews/skills/2026-11-24.md](../reviews/skills/2026-11-24.md) records the sources read and an outcome for every candidate; each implemented outcome is in the repository; `check:freshness` no longer asks for the review. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-24: Merged in #83 on green CI; fresh-context review: no blockers, its should-fix figures corrected; check:freshness no longer asks for the skills review; the PR-naming proposal shipped in project-harness v10.9.0 (work:pr), adopted here. 2026-11-24: review written. Outcomes: the evaluation-pack recipe added to AGENTS "Adding things" (project line); a helper that names a PR in its record proposed to the template owner as a harness proposal (60 follow-up commits since 2026-10-25), with no project change; reconcile, release preparation and skill drift need no skill. Shipped with the harness 10.8.0 reconcile. Close once this PR merges on green CI.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#83](https://github.com/voidbrain/gauntlet-protocol/pull/83) |
| Opened | 2026-11-24 |
| Verification | Script: check:freshness, check:backlog, CI #83 green (2026-11-24) |
| Reviewed | 2026-11-24 |

</details>

---

## Closed 2026-11-25

### F-015

**coding-v1: coding pack and sandboxed reference runner**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🔴 Large |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.10.0.

| | |
|---|---|
| **Issue** | The capability index maps 0 cases to the coding area. The coding layer exists only as a bridge (PROTOCOL.md, "Registered external runners"): no pack uses it and no runner meets its sandbox and candidate/test separation contract. |
| **Reproduce** | `npm run index:build` reports `coding: 0 mapped cases`; `gauntlet packs` lists no coding-layer pack. |
| **Check** | examples/coding-v1.json with Python and TypeScript tasks graded out of process against expected values the candidate never sees; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. A reference runner runs model-written code only inside the owner-chosen boundary (no network, time and memory limits) with contract tests proving each limit; grading stays outside the candidate's process. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Released in v0.10.0 (tag on dcc176b, release PR #97, main CI green; https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.10.0); released in v0.10.0. 2026-11-25: F-015-T06 closed: on the owner's instruction, Docker Desktop (server 29.8.0) runs on the owner's Mac; [container engine](../guides/container-engine.md) step 2 gave `OK`, `BLOCKED` (wget: bad address 'example.com') and `exit 137`. F-015-T03 implemented: `examples/coding-v1/container-executor.mjs` (one throwaway container per case from pinned images; no network, read-only root, non-root user, memory, process and CPU limits, only the workspace mounted, container removed before the call resolves) and `examples/coding-v1/runner.mjs` (asks the local model, grades out of process). Merged in #91 after the security review's fixes, on green CI. 2026-11-25: F-015-T03 closed: the container contract tests pass 9/9 on the owner's Mac (Docker Desktop 29.8.0) and are required in CI; a run against a real local model is not done (needs an explicit run request). Earlier: F-015-T01 closed (PR #86); F-015-T02 sandbox A; F-015-T05 holdouts H1 (public, exposed). Release PR [#97](https://github.com/voidbrain/gauntlet-protocol/pull/97) for 0.10.0 ships coding-v1; next: F-015-T04, the owner tags v0.10.0 ([release](../guides/release.md) step 2). Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#86](https://github.com/voidbrain/gauntlet-protocol/pull/86); [#87](https://github.com/voidbrain/gauntlet-protocol/pull/87); [#88](https://github.com/voidbrain/gauntlet-protocol/pull/88); [#91](https://github.com/voidbrain/gauntlet-protocol/pull/91); [#95](https://github.com/voidbrain/gauntlet-protocol/pull/95) (F-015-T03 verification) |
| Opened | 2026-11-24 |
| Verification | Unit/integration, 2026-11-25: pack, grader and runner contract tests green in CI and locally; Human (release), 2026-11-25: v0.10.0 tagged and published. |
| Reviewed | 2026-11-25 |

</details>

---

### F-017

**logic-math-v1: puzzles, arithmetic and constraints**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.10.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to logic-planning and to math. |
| **Reproduce** | `npm run index:build` reports `math: 0 mapped cases` and `logic-planning: 0 mapped cases`. |
| **Check** | examples/logic-math-v1.json with exact-answer puzzles, arithmetic and constraint problems on the existing exact-json grader; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Released in v0.10.0 (tag on dcc176b, release PR #97, main CI green; https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.10.0); released in v0.10.0. 2026-11-25: F-017-T01 closed: PR #89 merged on green CI. Release PR [#97](https://github.com/voidbrain/gauntlet-protocol/pull/97) for 0.10.0 ships logic-math-v1; next: F-017-T02, the owner tags v0.10.0 ([release](../guides/release.md) step 2). Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#89](https://github.com/voidbrain/gauntlet-protocol/pull/89); [#91](https://github.com/voidbrain/gauntlet-protocol/pull/91) |
| Opened | 2026-11-24 |
| Verification | Unit/integration, 2026-11-25: pack, grader and runner contract tests green in CI and locally; Human (release), 2026-11-25: v0.10.0 tagged and published. |
| Reviewed | 2026-11-25 |

</details>

---

### F-016

**embedded-v1: Arduino, ESP32 and Raspberry Pi pack**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🔴 Large |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.10.0.

| | |
|---|---|
| **Issue** | No pack covers embedded code. NERV wants models qualified for Arduino/ESP32 sketches and Raspberry Pi Python without hardware in the loop. |
| **Reproduce** | `npm run index:build` lists no embedded case; the taxonomy in src/catalog.ts has no embedded area. |
| **Check** | examples/embedded-v1.json graded by compile (pinned arduino-cli or PlatformIO ESP32 core) and static checks, no hardware; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. The area choice is recorded. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Released in v0.10.0 (tag on dcc176b, release PR #97, main CI green; https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.10.0); released in v0.10.0. 2026-11-24: owner decision, F-016-T01 closed: area **A, a new core area `embedded`**; toolchain **arduino-cli with a pinned ESP32 core** ([decision](../decisions/domain-packs.md#embedded-area)). F-015-T01 closed (PR #86), so F-016-T03 can start; F-016-T04 adds the area to the taxonomy. 2026-11-25: F-016-T06 closed: arduino-cli 1.6.0 with arduino:avr 1.8.6 and esp32:esp32 3.0.7 installed on the owner's Mac by the agent (owner-approved); the [guide](../guides/arduino-cli.md)'s Blink sketch compiles for arduino:avr:uno and esp32:esp32:esp32. 2026-11-25: F-016-T02 implemented in #93: four sketch tasks and a compile grader (`examples/embedded-v1/grade.mjs`, [grader](../PROTOCOL.md#embedded-sketch-grader)); CI checks it against a stand-in arduino-cli, since CI has no toolchain; real compiles of every fixture run where arduino-cli and the pinned cores are installed (the owner's Mac). **Owner decision 2026-11-25:** no real arduino-cli or ESP32 compiles in CI (the core download is too large per run); CI keeps the stand-in compiler and real compiles run on the owner's Mac only ([guide](../guides/arduino-cli.md)). 2026-11-25: F-016-T03 implemented in #94: four Raspberry Pi Python tasks graded by byte-compilation and AST checks, nothing executed ([grader](../PROTOCOL.md#raspberry-pi-static-grader)). 2026-11-25: F-016-T02 and F-016-T03 closed on green CI and local runs (real compiles on the owner's Mac). 2026-11-25: F-016-T04 implemented in #96: area `embedded`, `examples/embedded-v1.json` and its reference runner ([runner](../PROTOCOL.md#embedded-pack-runner)), index entry. F-016-T04 closed on green CI (main run 45569195046) and 107/107 locally. Release PR [#97](https://github.com/voidbrain/gauntlet-protocol/pull/97) for 0.10.0 ships embedded-v1; next: F-016-T05, the owner tags v0.10.0 ([release](../guides/release.md) step 2). Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#87](https://github.com/voidbrain/gauntlet-protocol/pull/87); [#89](https://github.com/voidbrain/gauntlet-protocol/pull/89); [#92](https://github.com/voidbrain/gauntlet-protocol/pull/92) (F-016-T06 evidence); [#93](https://github.com/voidbrain/gauntlet-protocol/pull/93) (F-016-T02); [#94](https://github.com/voidbrain/gauntlet-protocol/pull/94) (F-016-T03, CI decision); [#95](https://github.com/voidbrain/gauntlet-protocol/pull/95) (F-016-T02, F-016-T03 closed); [#96](https://github.com/voidbrain/gauntlet-protocol/pull/96) (F-016-T04) |
| Opened | 2026-11-24 |
| Verification | Unit/integration, 2026-11-25: pack, grader and runner contract tests green in CI and locally, real arduino-cli compiles on the owner's Mac; Human (release), 2026-11-25: v0.10.0 tagged and published. |
| Reviewed | 2026-11-25 |

</details>

---

### F-018

**italian-quality-v1: Italian summary, rewrite and register**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟡 Medium |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.11.0.

| | |
|---|---|
| **Issue** | bilingual-it-en-v1 checks language choice, not Italian quality. Free text cannot be graded by exact equality. |
| **Reproduce** | `npm run index:build` lists no case with capability italian-quality. |
| **Check** | A deterministic rubric grader (required and forbidden terms, Italian share, length, register markers) and examples/italian-quality-v1.json, area language-translation, capability italian-quality; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Release v0.11.0 (tag on c7202ae, release PR #105 merged on green CI, main CI green; published by the owner 2026-11-25); Closed 2026-11-25; released in v0.11.0. 2026-11-25: F-018-T01 closed: PR #90 merged on green CI (expected kind `rubric`, grader `rubric-v1`). F-018-T02 implemented: `examples/italian-quality-v1.json` (six Italian summary, rewrite and register cases across regression and holdout splits under `language-translation` with capability `italian-quality`), `test/fixtures/italian-quality-v1.json` (agent-written references and failing fixtures per case, checked in review in #99; no native-speaker review yet), pack and catalog tests and index entry; it closes on green CI after merge, then F-018-T03 releases `italian-quality-v1`. Native client token counters are not exposed by the host; usage job recorded with unknown token coverage. Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#90](https://github.com/voidbrain/gauntlet-protocol/pull/90); [#91](https://github.com/voidbrain/gauntlet-protocol/pull/91); [#99](https://github.com/voidbrain/gauntlet-protocol/pull/99) |
| Opened | 2026-11-24 |
| Verification | Pending. |
| Reviewed | 2026-11-25 |

</details>

---

### F-019

**cad-3d-v1: OpenSCAD build-and-measure and printing questions**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.11.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to cad-3d. |
| **Reproduce** | `npm run index:build` reports `cad-3d: 0 mapped cases`. |
| **Check** | Exact-answer slicer, material and tolerance questions, and OpenSCAD tasks rendered in the coding runner's sandbox and graded by measured dimensions; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Release v0.11.0 (tag on c7202ae, release PR #105 merged on green CI, main CI green; published by the owner 2026-11-25); Closed 2026-11-25; released in v0.11.0. 2026-11-25: F-019-T01 closed on #100. F-019-T02 closed: PR #103 merged on green CI (OpenSCAD grader, container runner, four tasks; CI uses stand-ins). Real render 2026-11-25 on the owner's Mac (Docker 29.8.0, arm64, no model call): the pinned digest sha256:147e4852... resolves on Docker Hub (multi-arch list with linux/arm64 and linux/amd64) and pulls; through gradeOpenScad with containerExecutor, all four reference.scad fixtures pass (spacer 12/12/15 mm, 1270.30 mm3; L-bracket 40/25/30, 8125; tray 50/30/20, 8472; bushing 24/24/16, 2709.98), every wrong.scad fails dimension-mismatch and every broken.scad fails build-error, about 0.3 s per render. Known limitation: only bounding box and volume are measured, so a wrong shape with the right extents and volume passes (an L-bracket with its wall at X = 35 instead of X = 0 measured 40/25/30, 8125, passed). Next: F-019-T03 releases cad-3d-v1. Native client token counters are not exposed by the host; usage job recorded with unknown token coverage. Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#100](https://github.com/voidbrain/gauntlet-protocol/pull/100); [#103](https://github.com/voidbrain/gauntlet-protocol/pull/103); [#104](https://github.com/voidbrain/gauntlet-protocol/pull/104) |
| Opened | 2026-11-24 |
| Verification | Pending. |
| Reviewed | 2026-11-25 |

</details>

---

### F-020

**code-review-v1: seeded-defect diffs**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-25: released in v0.11.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to code-review. Finding defects needs a grader that matches a set of findings, not exact equality. |
| **Reproduce** | `npm run index:build` reports `code-review: 0 mapped cases`. |
| **Check** | A deterministic defect-finding grader (seeded defects by file, line range and category; bounded false positives) and examples/code-review-v1.json; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Release v0.11.0 (tag on c7202ae, release PR #105 merged on green CI, main CI green; published by the owner 2026-11-25); Closed 2026-11-25; released in v0.11.0. 2026-11-25: F-020-T01 closed: PR #101 merged on green CI (expected kind `defects`, grader `defects-v1`; findings cover at most 10 lines, so a whole-file finding cannot match every defect). F-020-T02 implemented: `examples/code-review-v1.json` (six invented diffs with seeded security, logic, concurrency and resource defects across regression and holdout splits under `code-review`), `test/fixtures/code-review-v1.json` (agent-written passing, missed-defect, noisy and whole-file sweeping fixtures per case; no human review yet), pack and catalog tests and index entry; review in a fresh Claude Code session found every excerpt fit inside one 10-line finding, so a whole-excerpt answer per category passed; excerpts now exceed 20 lines and a test rejects tiled and every-line findings; it closes on green CI after merge, then F-020-T03 releases `code-review-v1`. Native client token counters are not exposed by the host; usage job recorded with unknown token coverage. Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#101](https://github.com/voidbrain/gauntlet-protocol/pull/101); [#102](https://github.com/voidbrain/gauntlet-protocol/pull/102) |
| Opened | 2026-11-24 |
| Verification | Pending. |
| Reviewed | 2026-11-25 |

</details>

---

### B-004

**Coding runner asks the model, then crashes without a report, when no container engine is available**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-25: Merged in #107 on green CI 2026-11-25 (regression test failing first, a720f99); shipped in v0.11.1 (#108).

| | |
|---|---|
| **Issue** | `examples/coding-v1/runner.mjs` asks the model first and only then reaches the executor, whose `prepare` throws "container engine unavailable"; the runner exits without a report, so the case shows an adapter failure instead of an `error` naming the fix, and a model generation is wasted. Found by NERV's review of the 0.11.0 adoption; the embedded and cad-3d runners already check first. |
| **Reproduce** | Run the runner on a coding case with no container engine (`--docker=test/fixtures/no-docker.mjs`): the model is asked, then the process exits non-zero with no report. |
| **Check** | The runner checks the engine and image before asking the model and writes an `error` result (`complete: false`, 0 checks) with the fix on stderr. Regression test committed failing first. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Merged in #107 on green CI 2026-11-25 (regression test failing first, a720f99); shipped in v0.11.1 (#108). 2026-11-25: closed. B-004-T01 merged in #107 on green CI (regression test failing first, a720f99); shipped in v0.11.1 (#108). Every check is automated, so #107's green CI run is the evidence.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | NERV review of the 0.11.0 adoption (2026-11-25); [#107](https://github.com/voidbrain/gauntlet-protocol/pull/107) |
| Opened | 2026-11-25 |
| Verification | 2026-11-25: #107 CI green; release v0.11.1 published. |
| Reviewed | 2026-11-25 |

</details>

---

### B-005

**An engine client that fails to start is graded as a failure**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-25: Merged in #107 on green CI 2026-11-25 (regression test failing first, a720f99); shipped in v0.11.1 (#108).

| | |
|---|---|
| **Issue** | `examples/coding-v1/container-executor.mjs` resolved a Docker client `spawn` error as exit code `null`, so the coding grader returned `failed` (`no-results`) and the OpenSCAD grader `failed` (`build-error`): an infrastructure fault became a graded result that counts as covering the case. Found by NERV's review of the 0.11.0 adoption. |
| **Reproduce** | Grade with a container executor whose engine client cannot be started (ENOENT on spawn): the result is `failed`, not `error`. |
| **Check** | The executor rejects when the engine client fails to start, and both graders turn an executor rejection into `error` (`executor-error`, with the message), which the runners report as `error`. The candidate controls its exit code, so exit codes never mark an executor error. Regression tests committed failing first. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-25: Merged in #107 on green CI 2026-11-25 (regression test failing first, a720f99); shipped in v0.11.1 (#108). 2026-11-25: closed. B-005-T01 merged in #107 on green CI (regression test failing first, a720f99); shipped in v0.11.1 (#108). Every check is automated, so #107's green CI run is the evidence.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | NERV review of the 0.11.0 adoption (2026-11-25); [#107](https://github.com/voidbrain/gauntlet-protocol/pull/107) |
| Opened | 2026-11-25 |
| Verification | 2026-11-25: #107 CI green; release v0.11.1 published. |
| Reviewed | 2026-11-25 |

</details>

---

## Closed 2026-11-26

### F-075

**Reconcile project-harness v10.20.0 → v10.21.4**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-26: Merged in PR #111 on green CI (ci:status: success); check-harness --strict matched v10.21.4; check:freshness reports no harness update.

| | |
|---|---|
| **Issue** | `.harness.json` names v10.20.0 while the template has released up to v10.21.4. Coordinator gap review 2026-11-26, proposal 12 ("Behind the harness"), accepted by the owner. |
| **Reproduce** | `npm run check:freshness` on `main`: it reports the harness template v10.21.4 and the files to update or reconcile. |
| **Check** | `.harness.json` names v10.21.4; `check:freshness` reports no harness update; `check:fast` and CI on the PR pass. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-26: Merged in PR #111 on green CI (ci:status: success); check-harness --strict matched v10.21.4; check:freshness reports no harness update. Opened 2026-11-26 from the coordinator gap review (proposal 12, owner accepted all proposals). F-075-T01 does the reconcile in a session of this repository, under APPLY.md. 2026-11-26: retargeted to v10.21.4 (released after the record opened). Copied `tools/impact-map.mjs`, `tools/work-items.mjs`, `docs/agents/solution-profile.md`, `solution-refresh.md` and `solution-gaps.md` from the tag; reconciled `docs/agents/pull-requests.md` by hand (the publish-hooks sentence); `version` 10.21.4. Skipped: `backlog-views.yml` and `tools/solution.mjs` (not adopted here: committed views, no coordinator role). Closes on this PR's green CI.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Opened in [#110](https://github.com/voidbrain/gauntlet-protocol/pull/110); [#111](https://github.com/voidbrain/gauntlet-protocol/pull/111) |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

## Closed 2026-11-27

### B-003

**Coding grader blocks at a timeout while a leftover process keeps writing**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-27: #99 merged on green CI (45580998225); deferred cleanup regression test passes.

| | |
|---|---|
| **Issue** | On a timeout `gradeCandidate` removed the workspace synchronously while a process the executor had not stopped kept creating folders in it. The unlock walk and `rmSync` chased the growing tree and blocked the event loop, so the timeout verdict arrived only when the writer stopped. On CI the test "coding grader reports a timeout even while a leftover process keeps writing to the workspace" was cancelled at the 60 s limit on #99 and #101 (runs 45576499955, 45578902824). |
| **Reproduce** | Grade with an executor that never resolves and starts an endless folder writer in the workspace, `timeoutMs: 300`: the call does not return until the writer stops. |
| **Check** | The grader returns the timeout at once and removes the workspace when the executor resolves; until then the workspace is a leftover that `removeLeftoverWorkspaces()` retries. Regression test committed failing first. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-27: #99 merged on green CI (45580998225); deferred cleanup regression test passes. 2026-11-25: B-003-T01 implemented in #99 (found reviewing it): test committed failing first (59887bc), fix in `examples/coding-v1/grade.mjs`, `docs/PROTOCOL.md` updated; it closes on green CI after merge.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#99](https://github.com/voidbrain/gauntlet-protocol/pull/99) |
| Opened | 2026-11-25 |
| Verification | Unit/integration · 2026-11-27 · #99 CI 45580998225 green |
| Reviewed | 2026-11-27 |

</details>

---

### B-004

**Test files are type-checked**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-27: #118 merged on green CI (45801329552); tsconfig.test.json in typecheck.

| | |
|---|---|
| **Issue** | The 15 `test/*.test.ts` files were in no `tsconfig`: `typecheck` and `build` checked `src/**/*.ts` only, and Node strips the types of tests without checking them, so a wrong call in a test ran unchecked. Found by the coordinator's dormant-checks sweep, 2026-11-26 (T2, proposal 3). |
| **Reproduce** | On `main` `62a7787`: `tsc -p` a config that includes `test/**/*.ts` reports 18 errors (36 once the JavaScript graders the tests import are resolved). |
| **Check** | `npm run typecheck` also runs `tsc -p tsconfig.test.json` (src, tests and, through `allowJs`, the JavaScript graders they import) and passes; the commit that added it failed first (`c2c85e0`). `npm test` passes. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Closed 2026-11-27: #118 merged on green CI (45801329552); tsconfig.test.json in typecheck. 2026-11-26: owner accepted every fix of the dormant-checks sweep in chat ("Accept all fixes"). B-004-T01 implemented: `tsconfig.test.json` in `typecheck`, committed failing first; the errors were wrong casts and loose types, no wrong behaviour: casts of `Ledger` to an unrelated shape, an `as const` rubric not assignable to `Rubric`, optional `measured`/`message` read without a check, and the JavaScript graders' inferred parameter types (now JSDoc). Closes when the PR merges on green CI.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#118](https://github.com/voidbrain/gauntlet-protocol/pull/118) |
| Opened | 2026-11-26 |
| Verification | Unit/integration · 2026-11-27 · #118 CI 45801329552 green |
| Reviewed | 2026-11-27 |

</details>

---

### F-022

**Packs or recorded skips for estimation, research, scheduling-time and backlog-management**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟡 Medium |

💻 **→ Human action required: No**<br />Closed 2026-11-27: #112 (CI 45783698012) and #114 (CI 45786153649) merged on green CI; F-023, F-024, F-025 planned and roadmap skips recorded.

| | |
|---|---|
| **Issue** | Four index areas have 0 mapped cases and no agreed plan: estimation, research, scheduling-time, backlog-management. |
| **Reproduce** | `npm run index:build` reports 0 mapped cases for each of the four areas. |
| **Check** | Each of the four areas has either its own planned pack record or a skip recorded with its reason in the roadmap. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-11-27: #112 (CI 45783698012) and #114 (CI 45786153649) merged on green CI; F-023, F-024, F-025 planned and roadmap skips recorded. 2026-11-24: F-022-T01 drafts the proposal; the owner decides in F-022-T02. 2026-11-26: F-022-T01 drafted the [proposal](../decisions/remaining-areas.md): packs for scheduling-time, estimation and research (closed corpus), a skip for backlog-management; the owner answers there (F-022-T02). **2026-11-26: decided (F-022-T02), the owner's words ("Do you accept these as recommended? ok") on the proposal as recommended: scheduling-time a pack, estimation a small pack (evidence in the prompt, declines on missing figures), research a pack over supplied sources only (graded on answer and cited source ids; live web research skipped and recorded), backlog-management a recorded skip (logic-planning and structured-output cover the general part).** F-022-T03 recorded the outcome the same day: planned records F-023 (scheduling-time-v1), F-024 (estimation-v1), F-025 (research-v1) and the two skips in the [roadmap](../ROADMAP.md); verify them with `npm run check:backlog` and close this record after the PR merges. Ordered last in the roadmap. Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#112](https://github.com/voidbrain/gauntlet-protocol/pull/112); owner decision 2026-11-26, F-022-T02 ("Do you accept these as recommended? ok"); [#114](https://github.com/voidbrain/gauntlet-protocol/pull/114) |
| Opened | 2026-11-24 |
| Verification | Unit/integration · 2026-11-27 · #112 CI 45783698012 and #114 CI 45786153649 green |
| Reviewed | 2026-11-27 |

</details>

---

### F-026

**Turn audit enforcement on**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-27: #116 merged on green CI (45793253529); audit.enforce true.

| | |
|---|---|
| **Issue** | Full audit baselines exist (manifest kind full, latest 2026-11-22) but `audit.enforce` was off, so a due audit only warned. The 2026-11-26 cross-project audit (coordinator, docs/audits/2026-11-26-cross-project.md, proposal 17) proposes turning it on. |
| **Reproduce** | `.harness.json` had `"audit": {"days": 7, "enforce": false}`. |
| **Check** | `audit.enforce` is true and `npm run check:audits` and `npm run check:freshness` pass. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Closed 2026-11-27: #116 merged on green CI (45793253529); audit.enforce true. 2026-11-26: step plan adopted with the record. The owner accepted all 17 cross-project audit proposals in chat on 2026-11-26 ("accept all 17 proposals"); this is proposal 17: F-026-T01, implemented in PR [#116](https://github.com/voidbrain/gauntlet-protocol/pull/116), verification is its CI.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#116](https://github.com/voidbrain/gauntlet-protocol/pull/116) |
| Opened | 2026-11-26 |
| Verification | Unit/integration · 2026-11-27 · #116 CI 45793253529 green |
| Reviewed | 2026-11-27 |

</details>

---

### F-027

**Coverage measured and enforced; behaviour runner set**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-11-27: #118 (CI 45801329552), #122 (CI 45805709997) and #124 (CI 45806559251) merged on green CI; coverage.enforce true and behaviour.runner set.

| | |
|---|---|
| **Issue** | The 2026-11-26 dormant-checks sweep (coordinator `docs/audits/2026-11-26-dormant-checks.md`, rows S1 and S3) found that this repository measures no coverage (so nothing could be enforced) and sets no `behaviour.runner`. Reviews and work usage were already on. |
| **Reproduce** | `.harness.json` on `main` `62a7787`: no `coverage`, `behaviour` `{times: 3}`. |
| **Check** | `npm run test:coverage` writes LCOV and the summary; CI runs it and `coverage-table --check`, which fails on a drop over 2 points against `docs/agents/coverage.json` (`coverage.enforce: true`, switched on by F-027-T03 once the baseline is on `main`: under enforce the check reads the baseline from `origin/main`, so the PR that adds it cannot enforce it); `behaviour.runner` is set and no campaign was run. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Closed 2026-11-27: #118 (CI 45801329552), #122 (CI 45805709997) and #124 (CI 45806559251) merged on green CI; coverage.enforce true and behaviour.runner set. 2026-11-26: owner decisions in chat: "coverage enforcement all" and "ok" to the behaviour runner (Claude Code, `claude -p`). F-027-T01 implemented: Node test-runner coverage of `src/` (baseline 2026-11-26: lines 95.6 %, branches 84.4 %, functions 89.7 %), with the baseline committed and enforcement left off in [#120](https://github.com/voidbrain/gauntlet-protocol/pull/120) (review finding: under enforce `coverage-table` reads the baseline from `origin/main`, which has none yet); F-027-T03 turns `coverage.enforce` on in a follow-up PR. F-027-T02 implemented: `behaviour.runner`; no run (each costs agent time; on demand). `tools/behaviour.mjs` and the `behaviour` script are not in this repository yet: they arrive at the reconcile that adds the scripts a copied procedure names (project-harness, sweep proposal 11). F-027-T03 tried in #120: with enforce on, CI failed `src/: functions 89.7 % → 86.2 %` on unchanged code. A local run measures 89.7 % (all tests run), CI 86.2 % (130 tests, 1 skipped: a test needing a local tool), so a baseline written locally always fails CI. Enforcement stays off until the baseline comes from CI's environment (F-027-T03, re-estimated 1 h).

**F-027-T03 decision (2026-11-26, owner: "enforce gauntlet"):** the baseline is written from CI's own coverage artifact, not from a local run and not by forcing the skip locally. Reason: CI is the only environment whose result decides the check, so taking its numbers cannot drift; a local switch that skips the arduino-cli test would have to be remembered and would stay wrong for any other difference (Linux against macOS, container engine, tools installed). CI now uploads `coverage-summary` (the summary JSON). To refresh the baseline in a PR that changes coverage on purpose: download that artifact from the PR's CI run (`gh run download <run> -n coverage-summary -D coverage`), rewrite the runner prefix to the local checkout (`sed -i '' "s#/home/runner/work/gauntlet-protocol/gauntlet-protocol#$(pwd -P)#g" coverage/coverage-summary.json`), then `node tools/coverage-table.mjs --write`; never `npm run coverage` on a Mac for the baseline. New baseline from [#122](https://github.com/voidbrain/gauntlet-protocol/pull/122): lines 94.6 %, branches 84.7 %, functions 86.2 %. Because under enforce the check reads the baseline from `origin/main`, the PR that moves the baseline cannot also enforce: #122 lands the baseline, [#124](https://github.com/voidbrain/gauntlet-protocol/pull/124) sets `coverage.enforce: true` (owner: "enforce gauntlet"); its CI is the confirmation.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#118](https://github.com/voidbrain/gauntlet-protocol/pull/118); [#120](https://github.com/voidbrain/gauntlet-protocol/pull/120); [#122](https://github.com/voidbrain/gauntlet-protocol/pull/122); [#124](https://github.com/voidbrain/gauntlet-protocol/pull/124) |
| Opened | 2026-11-26 |
| Verification | Unit/integration · 2026-11-27 · #118 CI 45801329552, #122 CI 45805709997 and #124 CI 45806559251 green |
| Reviewed | 2026-11-27 |

</details>

---

<a id="archive-week-2026-11-30"></a>
## Closed 2026-12-03

### F-030

**Roadmap status check**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-03: Superseded 2026-12-03 by docs/areas.json (owner, coordinator:F-035-T05), PR #156; no work done.

| | |
|---|---|
| **Issue** | gauntlet-protocol keeps `docs/ROADMAP.md` by hand; nerv generates milestone status from the records (`tools/roadmap-status.mjs`, BACKLOG-RULES "Roadmap"), so a milestone cannot say "done" while its steps are open. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), inventory 15; class B item B3. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 21). |
| **Reproduce** | Read `docs/ROADMAP.md` of gauntlet-protocol and compare each milestone's status with its records: nothing checks them. |
| **Check** | A roadmap status tool generates milestone status from the records and `--check` in `check:fast` and CI fails when `docs/ROADMAP.md` is stale (F-030-T01). |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-03: Superseded 2026-12-03 by docs/areas.json (owner, coordinator:F-035-T05), PR #156; no work done. 2026-11-26: opened from the NERV practices transfer report, accepted by the owner in chat. Planning only: no code, tool or template text changed. Source to port: nerv `tools/roadmap-status.mjs` and its test (read only). Project-harness F-107-T03 ships an optional template version; this record copies nerv's now and switches to the template at a later reconcile. Next: F-030-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#125](https://github.com/voidbrain/gauntlet-protocol/pull/125) (plan); [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); owner decision 2026-11-26 |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

## Closed 2026-12-06

### B-007

**A report with unknown usage is refused as "Inconsistent token totals", and the not-run cascade is undocumented**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718.

| | |
|---|---|
| **Issue** | On the 2026-11-27 night a follow-up cad-3d report (`cad-3d-rest-1`, four passed model cases, `usage.outputTokens` 2013) was refused by `gauntlet ledger` with `Inconsistent token totals` (src/index.ts:1666: a non-null total with an unknown or errored result, or a total that differs from the sum). The first cad-3d report of that night had one `error` result (a 52 s case with `tokens` 2048, `Adapter failed or violated identity/budget contract`) and nine `not-run` cases with `Prior model execution has unverified consumption`, usage null, `complete` false. The saved `cad-3d-rest-1.json` validates on current main (2013 = 474+321+404+814), so the cause is not yet known. Candidate: on a resumed run the producer sets `known` from `tokens !== null` only (src/index.ts:849) while the validator also treats `status: 'error'` as unknown (:1653), so an errored result with non-null tokens gives a non-null total the validator refuses. Second question: a per-case timeout sets `known = false` (:1250) and every later non-system case becomes `not-run` (:1001); this looks intended (the budget cannot be proved) but is written nowhere. Found by the coordinator in the night run; reported to the owner 2026-11-27. |
| **Reproduce** | `node` import of `validateReport` on the saved report passes today; the refusal is not reproduced. Candidate: a resumed run whose earlier result is `error` with non-null `tokens` yields a report `validateReport` refuses (to be shown by the failing test in B-007-T01). |
| **Check** | The cause is named; a report the engine writes is a report it accepts (or the report is never written with a total), proven by a failing test first; docs/PROTOCOL.md states the not-run cascade after an error or timeout and the record says whether it stays. |

<details>
<summary>Next action, estimates and PR history</summary>

**Next action / closure evidence:** Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718. Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. 2026-12-01 (T01–T03 implemented):
- **T01 investigation findings:**
  1. The candidate path (`status: 'error'` inside `resumeResults`) cannot occur on current `main` because `run()` (`src/index.ts:799`) and `executeWithEvidence()` (`src/evidence.ts:388`) admit only `passed` and `failed` results into `resumeResults`; the 2026-11-27 follow-up report's saved final JSON therefore validates cleanly on current `main`, meaning the original refusal came from a checkpoint or intermediate state rather than the final saved file.
  2. Two concrete producer/validator mismatches were reproduced on current `main` (`test/token-totals.test.ts`, committed failing first): (a) on a resumed run, `run()` pre-seeded `tokens` with the sum of all `resumed` results before the case loop while `results` started empty, so any mid-run `checkpoint(report())` emitted before a later resumed case was pushed to `results` wrote a `usage.outputTokens` greater than the sum of `results[].tokens` and failed `validateReport` / `mergeRun` with `Inconsistent token totals`; (b) a resumed `system`-layer result carrying non-null `tokens` was summed into `usage.outputTokens` by the producer (`src/index.ts:856`) while `validateReport` (`src/index.ts:1665`) sums only non-system, non-`not-run` results.
- **T02 fix (producer side only; validator unchanged):** `run()` now excludes `system`-layer entries from the running `tokens` budget counter and computes `usage.outputTokens` inside `report()` directly from `results` and `known` using the exact same predicate as `validateReport` (`null` whenever `!known` or any non-system, non-`not-run` result has `tokens === null` or `status === 'error'`, otherwise the exact sum over non-system, non-`not-run` entries present in `results`). Every checkpoint and final report emitted by `run()` now validates and merges cleanly.
- **T03 not-run cascade decision:** Documented in `docs/PROTOCOL.md` ("Inputs and execution"). **Decision: keep the cascade as intended** — once a model/coding/end-to-end case errors or times out, actual token consumption cannot be verified against the suite budget, so later non-system cases stop as `not-run` (`Prior model execution has unverified consumption`), `usage.outputTokens` is `null`, and `complete` is `false`. Alternative for a future owner-approved step (not changed here): charge `profile.maxOutputTokens` for the failed case and continue running the remaining cases.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | Plan: [#133](https://github.com/voidbrain/gauntlet-protocol/pull/133); fix: [#145](https://github.com/voidbrain/gauntlet-protocol/pull/145) |
| Opened | 2026-11-27 |
| Verification | Automated CI · 2026-12-06 · Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. |
| Reviewed | 2026-12-06 |

</details>

---

### B-008

**cad-3d build case ends as an adapter error with no cause, and the rest of the pack is not run**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718.

| | |
|---|---|
| **Issue** | In the consumer's 2026-11-29 night (nerv, quiet Mac, Docker running), the first OpenSCAD build case `spacer-cylinder-regression` ended as `error` "Adapter failed or violated identity/budget contract" for gemma4:12b (28 s, 959 tokens) and gemma4:26b without thinking (4 s, 134 tokens), and `l-bracket`, `open-tray` and `flanged-bushing` were not run ("Prior model execution has unverified consumption"). The six question cases passed. In the morning the image `openscad/openscad:2021.01` was not on the Mac, although `container-executor.mjs` inspects and pulls it before the case; the report and log name no cause. |
| **Reproduce** | Not reproduced yet. Candidate: remove the image (`docker image rm openscad/openscad:2021.01`) or block the pull, then run `cad-3d` with the reference runner and a stand-in model. |
| **Check** | A committed failing test first (fake engine whose pull fails or times out): the runner reports the engine or image problem as a named setup error before the model is asked, and the report carries the reason; the cause of the 2026-11-29 error is recorded. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718. Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. 2026-12-01 (B-008-T01 implemented):
- **2026-12-01 recurrence & exact root cause:** The error recurred on 2026-12-01 with the `openscad/openscad:2021.01` image already present on the Mac, proving the missing image was **not** the cause of the 2026-11-29 or 2026-12-01 night failures. The actual cause was a mixed-layer runtime identity conflict in `src/index.ts`: `examples/cad-3d-v1.json` runs six direct `layer: 'model'` cases first (setting `providerIdentity = 'ollama:<version>'` from `src/runtimes.ts:140`), followed by four `layer: 'coding'` cases on `cad-3d-reference` (emitting `runtimeIdentity = 'ollama-<version>+cad-3d-reference-v1'`). Right after `spacer-cylinder-regression` finished generating (959 / 134 tokens) and grading, `src/index.ts` compared `providerIdentity !== e.runtimeIdentity` across the two formats, threw `Adapter runtime changed`, caught it as `Adapter failed or violated identity/budget contract` with `known = false`, and cascaded `not-run` (`Prior model execution has unverified consumption`) to `l-bracket`, `open-tray` and `flanged-bushing`. The existing contract test missed it because it filtered `cad-3d-v1.json` to `layer === 'coding'` only.
- **Secondary issue & setup-error fix:** When `cad-3d-reference` failed in `prepare` (missing Docker engine or unpullable OpenSCAD image), it wrote a report without `runtimeIdentity`/`modelDigest` and printed the reason only to stderr, so `external()` threw `Evidence lacks case and fixture identity` and `run()` hid the cause behind `Adapter failed or violated identity/budget contract`.
- **Fixes (after committed failing tests first in `test/cad-3d.test.ts`):** (1) `src/index.ts` now tracks per-runner `runtimeIdentity` separately from direct `providerIdentity`, while still verifying that a runner never changes its `runtimeIdentity` mid-suite and that an `ollama-<ver>+...` runner matches the direct `ollama:<ver>` version; (2) `ExternalEvidence` now accepts a bounded single-line `error` field when `complete === false` and every result is `error`, and `examples/cad-3d-v1/runner.mjs` sets it on engine/image setup or grading-executor errors so the report carries the exact cause before any model call. Earlier 2026-11-29: opened from the consumer's night review (nerv PR #893).

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#140](https://github.com/voidbrain/gauntlet-protocol/pull/140); consumer nerv [#893](https://github.com/voidbrain/nerv/pull/893); fix: [#146](https://github.com/voidbrain/gauntlet-protocol/pull/146) |
| Opened | 2026-11-29 |
| Verification | Automated CI · 2026-12-06 · Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. |
| Reviewed | 2026-12-06 |

</details>

---

### F-034

**Guide: a project's own domain pack, in English and Italian**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718.

| | |
|---|---|
| **Issue** | Four projects start their first domain pack (grover, fpvbuddy, hobo, openbando), and a fifth, nerv, runs them. There is no guide. The owner uses NERV and all modules in Italian, so project packs must include Italian phrasings alongside English. Owner decision 2026-11-26 in chat: "ok to all" (accepts proposals 1 to 3 of the shared-asset review, coordinator:F-016-T09); same message: "nerv and all modules will need to work with Italian". |
| **Reproduce** | `ls docs/guides` has no project-pack guide. |
| **Check** | `docs/guides/project-packs.md` says how a project pins the package as a devDependency, keeps `evals/gauntlet/<project>-v1.json` with regression and holdout splits and invented data, runs `gauntlet validate` in CI (with `--tools` once F-033 lands), records skips, and how a consumer (NERV) runs the pack from the project's tag; and says that a project pack includes the owner's language (Italian) alongside English: every capability has Italian and English requests, with examples ("accendi la luce", "aggiungi Rocca Calascio al trip di agosto", "carica le batterie 7 e 8 blu") and a note that tool names and arguments stay the same in both. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-06: archived at the harness 13.1.1 reconcile; already closed 2026-12-06 by the Batch #4 verify sweep, all steps closed on green main CI run 47633558718. Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. 2026-12-06: F-034-T01 implemented in #162 (Antigravity queue): `docs/guides/project-packs.md` written and linked from `README.md`. 2026-11-26: opened from the shared-asset review of coordinator:F-016 ([page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md)), accepted by the owner in chat. Planning only: no code changed. Next: F-034-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#126](https://github.com/voidbrain/gauntlet-protocol/pull/126) (plan); [#130](https://github.com/voidbrain/gauntlet-protocol/pull/130) (coordinator prefix); [review page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md); owner decision 2026-11-26 |
| Opened | 2026-11-26 |
| Verification | Automated CI · 2026-12-06 · Closed 2026-12-06 (Batch #4 verify sweep): all steps closed on green main CI run 47633558718. |
| Reviewed | 2026-12-06 |

</details>

---

<a id="archive-week-2026-12-14"></a>
## Closed 2026-12-14

### B-011

**Open code-scanning and Dependabot alerts of 2026-12-13**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: #173 merged 2026-12-13; main CI run 49310943173 green at 0b6024f; code scanning #1-#8 and Dependabot #1-#5 read fixed; #149 and #163 closed.

| | |
|---|---|
| **Issue** | The coordinator's security-alerts entry on 2026-12-13 reads 8 code-scanning alerts and 4 Dependabot alerts. Code scanning: #1-#6 js/polynomial-redos and #8 js/incomplete-multi-character-sanitization in src/scout.ts (the Ollama library page parser and the relative-date parser read HTML from the network), #7 js/regex-injection in the copied tools/work-usage.mjs:975 (project-harness:B-142). Dependabot: #2-#4 cross-spawn < 7.1.1, #5 minimatch < 11.0.10 (dev, transitive); Dependabot PRs #149 and #163 open. |
| **Reproduce** | gh api repos/voidbrain/gauntlet-protocol/code-scanning/alerts?state=open and gh api repos/voidbrain/gauntlet-protocol/dependabot/alerts?state=open |
| **Check** | After the fix PR merges and CodeQL runs on main, #1-#6 and #8 read fixed, the four Dependabot alerts read fixed and #149, #163 close; #7 closes when the harness release with project-harness:B-142 is reconciled. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: #173 merged 2026-12-13; main CI run 49310943173 green at 0b6024f; code scanning #1-#8 and Dependabot #1-#5 read fixed; #149 and #163 closed. 2026-12-13: opened; B-011-T01 implemented in [#173](https://github.com/voidbrain/gauntlet-protocol/pull/173): bounded scout parser patterns (#1-#6), no angle bracket left in notes (#8), with a hostile-input test; lockfile on cross-spawn 7.1.2 and minimatch 11.0.13 (supersedes #149, #163). #7 waits for the harness release with project-harness:B-142. No alert dismissed.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-13 |
| Verification | Pending |
| Reviewed | 2026-12-13 |

</details>

---

### B-009

**The tool-use pack cannot be passed: the expected JSON shape is never stated, and no case uses a real tool call**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟡 Medium |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #185 merged, green CI.

| | |
|---|---|
| **Issue** | Every model a consumer measured scored 0/6 on `tool-use` (gemma4:12b, gemma4:26b, inkling-2-mini, qwen3.8 27B; nights of 2026-11-26 to 2026-12-01). The cases ask for "the tool decision as JSON" and grade an exact match on `{"action":"use-tool","tool":…,"arguments":…}` or `{"action":"refuse","reason":"unknown-tool"}`, but no prompt states those keys or values, so no model can guess them; inputs are 35 to 45 tokens. The pack also never offers tools through the runtime's native tool-calling interface, which is what an agent uses, so it measures neither. |
| **Reproduce** | `examples/tool-use-v1.json`: read any case's `messages` against its `expected.value`; the shape appears only in `expected`. |
| **Check** | A committed failing test first: a reference answer that follows the stated instructions passes, and every case's prompt (or response schema) states the decision shape it grades. A second set of cases offers tools through the native tool-calling interface (tool definitions in the request, a tool call in the reply) and grades the call's name and arguments; a version bump, so old and new results are never compared. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #185 merged, green CI. 2026-12-03: B-009-T01 implemented (pack 2.0.0 states the shape; failing test first in test/packs.test.ts); native tool calling re-scoped to B-009-T02 (3 h), which waits for the owner's go. Opened 2026-12-03 from the consumer's model decision (owner: "maybe a problem to fix?"). 2026-12-14: B-009-T02 implemented in [#185](https://github.com/voidbrain/gauntlet-protocol/pull/185), a NERV API job started it (failing test first in test/tool-call.test.ts): cases carry `tools`, new expected kind `tool-call`, `tool-use@2.1.0` with six native cases, PROTOCOL "Native tool calling". Tested against fake Ollama replies only; no real-model run, and the OpenAI-compatible path is covered only at the request body (no fixture for a served llama.cpp or mlx-lm model). Verification: Unit/integration · Pending · not started PR / evidence: [#157](https://github.com/voidbrain/gauntlet-protocol/pull/157) (record); fix: [#158](https://github.com/voidbrain/gauntlet-protocol/pull/158); B-009-T02: [#185](https://github.com/voidbrain/gauntlet-protocol/pull/185)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-03 |
| Verification | Pending |
| Reviewed | 2026-12-03 |

</details>

---

### F-033

**Check a pack against a tool table: gauntlet validate --tools**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟡 Medium |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #182 merged, green CI.

| | |
|---|---|
| **Issue** | Project packs name MCP tools and arguments (grover-v1 grover:F-027, fpvbuddy-v1 fpvbuddy:F-022, hobo-v1 hobo:F-011-T03, nerv-planner-v1 nerv:F-120-T09); when a tool is renamed the case goes stale and still validates. Owner decision 2026-11-26 in chat: "ok to all" (accepts proposals 1 to 3 of the shared-asset review, coordinator:F-016-T09); same message: "nerv and all modules will need to work with Italian". |
| **Reproduce** | Rename a tool in a pack fixture: `gauntlet validate` still passes. |
| **Check** | `gauntlet validate --tools <file>` reads a `tools/list` snapshot (name and input schema) and fails on a case whose expected tool or argument is not in it; fixtures for a renamed tool and a removed argument, with Italian-language cases included; documented. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #182 merged, green CI. 2026-11-26: opened from the shared-asset review of coordinator:F-016 ([page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md)), accepted by the owner in chat. Planning only: no code changed. Next: F-033-T01. 2026-12-14: F-033-T01 implemented in #182 (started by a NERV API job; review: `toolsChecked` in the output and a pack naming no tool fails; the limits are in PROTOCOL): `--tools` implemented in `src/tools.ts` and `bin/gauntlet.mjs`, with fixtures in `test/fixtures/tools/` (renamed tool, removed argument, an Italian case) and `test/tools.test.ts`; documented in `docs/PROTOCOL.md`. Assumption: a case references a tool through `tool` and `arguments` in its `json` or `json-match` reference value (the `tool-use` pack shape). PR / evidence: [#126](https://github.com/voidbrain/gauntlet-protocol/pull/126) (plan); [#130](https://github.com/voidbrain/gauntlet-protocol/pull/130) (coordinator prefix); [review page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md); owner decision 2026-11-26

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-27 |

</details>

---

### F-076

**Reconcile to 🦺 Harness 13.2.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #174 merged, green CI; check-harness matches v13.2.0.

| | |
|---|---|
| **Issue** | Harness v13.2.0 (2026-12-14) changes copied tools (backlog-index tar from a file, merged-worktree warning, record-number clashes, work-items refusals) and three adapted backlog pages; this repository is on 13.1.1 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness matches v13.2.0; CI's work-items check step has GH_TOKEN; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #174 merged, green CI; check-harness matches v13.2.0. 2026-12-13: opened; first step F-076-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-13 |
| Verification | Pending |
| Reviewed | 2026-12-13 |

</details>

---

### F-077

**Reconcile Harness v14.0.0 (archive check in CI)**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #175 merged, green CI; check-harness matches v14.0.0.

| | |
|---|---|
| **Issue** | Harness v14.0.0 (2026-12-14, with 13.2.1) is a major: check:tooling fails while a project carrying tools/archive-recap.mjs has no check:archive-recap CI step; the archive check refuses interleaved record blocks; copied tools changed and adapted pages gain the UI-library bullet and UI families. This repository is on 13.2.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness matches v14.0.0; CI runs check:archive-recap; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #175 merged, green CI; check-harness matches v14.0.0. 2026-12-14: opened; first step F-077-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-078

**Pack template and a new pack command, with Italian and English cases**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟡 Medium |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #188 merged (train #191), green CI.

| | |
|---|---|
| **Issue** | Owner 2026-12-14 in chat: "F-142 all", accepting the five proposed steps of project-harness:F-142 (evaluation docs/evaluations/2026-12-14-new-project-wiring.md in voidbrain/project-harness, step 5). A new project's first model-facing step has no evaluation to fill: its Gauntlet pack is written by hand from an existing one. A pack template and a new pack command give it one to fill. |
| **Reproduce** | Try to start a Gauntlet pack for a new project's model-facing feature: there is no template or command, only copying an existing pack |
| **Check** | A pack template and a new pack command that writes a pack skeleton (pack file, index entry, Italian and English example cases) which the runner loads and the checks accept; tests for the command, including a refused invalid name |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #188 merged (train #191), green CI. 2026-12-14: opened; first step F-078-T01. F-078-T01 implemented in [#188](https://github.com/voidbrain/gauntlet-protocol/pull/188) (NERV API job, stewarded): `gauntlet new-pack`.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-080

**Reconcile Harness v14.1.0 (hand-built UI baseline)**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #177 merged, green CI; check-harness matches v14.1.0.

| | |
|---|---|
| **Issue** | Harness v14.1.0 (2026-12-14) is a minor: check:conventions can report hand-built UI the shared library's role map lists (conventions.uiRoles) and hold it to docs/ui-baseline.json, which every reconcile lowers; copied tools and procedure pages changed (procedure pages split by trigger, work:close outcome fix). This repository is on 14.0.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update and the adapted pages to reconcile |
| **Check** | check-harness --strict matches v14.1.0; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #177 merged, green CI; check-harness matches v14.1.0. 2026-12-14: opened; first step F-080-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-081

**Reconcile Harness 14.1.0 -> 14.2.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: PR #180 merged, green CI; check-harness matches v14.2.0.

| | |
|---|---|
| **Issue** | Harness v14.2.0 (2026-12-14) is a minor: the copied docs/agents/skills.md gains "Adopted external skills" (modern-web-guidance pinned to 1.0.4, telemetry off) and tools/behaviour.mjs a grader fix. This repository is on 14.1.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.2.0; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: PR #180 merged, green CI; check-harness matches v14.2.0. 2026-12-14: opened; first step F-081-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### B-012

**A trusted subprocess runner runs with no isolation**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-14: Owner decision 2026-12-14 in chat, "Gauntlet:B-012 yes": trusted subprocess runners stay unisolated, an accepted risk stated in docs/PROTOCOL.md and the threat map.

| | |
|---|---|
| **Issue** | Found while writing the threat map (F-028-T02, row "Unexpected code execution"): a trusted subprocess runner (`runners` in a registry) runs on the host as the calling user. It gets only PATH, HOME and TMPDIR from the environment and is killed on timeout or cancellation, but it can read and write anything that user can. Only the container runner is isolated. |
| **Reproduce** | Read `src/index.ts` (the subprocess adapter: `spawn` with `detached: true`, no sandbox) and PROTOCOL's trusted-runner section. |
| **Check** | The owner decides (B-012-T01): subprocess runners stay trusted-only, documented as unisolated, as an accepted risk; or they run in the container path (or an OS sandbox) too, with a failing test first that a runner cannot write outside its workspace. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-14: Owner decision 2026-12-14 in chat, "Gauntlet:B-012 yes": trusted subprocess runners stay unisolated, an accepted risk stated in docs/PROTOCOL.md and the threat map. 2026-12-14: decided, owner in chat: "Gauntlet:B-012 yes" (option A). Trusted subprocess runners stay trusted-only and unisolated, an accepted risk, stated in docs/PROTOCOL.md (trusted runners) and in the threat map row "Unexpected code execution", which now cites the decision and `test/protocol.test.ts` (the runner gets only PATH, HOME and TMPDIR) instead of the gap. B-012-T01 closed; no build step. 2026-12-14: opened by F-028-T02 stewarding (the job cited F-028 itself as the gap, which would fail once F-028 closes).

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

## Closed 2026-12-15

### F-021

**image-generation-v1: runner and grader after a design decision**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: released in v0.12.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to audio-video. Image generation needs a new runner and a grader (VLM judge or similarity) whose design is not yet chosen. |
| **Reproduce** | `npm run index:build` reports `audio-video: 0 mapped cases`. |
| **Check** | A recorded design decision, then a runner and grader as decided, and examples/image-generation-v1.json, area audio-video; regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: released in gauntlet-protocol 0.12.0 (#206, tag v0.12.0, 2026-12-15); released in v0.12.0. 2026-12-14 (F-021-T05, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): CHANGELOG "Unreleased (0.12.0)" now names `image-generation@1.0.0` and its cases. The tag and GitHub release are not done: a release publish is outside the queue's remit (docs/guides/release.md, step 2); the step stays planned until the owner calls the release (version bump to 0.12.0 in that release PR, then the tag). Design, owner decision, host check and model pull (F-021-T01, F-021-T02, F-021-T06, F-021-T07, 2026-11-24 to 2026-11-26): runtime B (ComfyUI on loopback), generator Qwen Image 2.1 Turbo int8, judge `gemma4:12b`, grader S+V; evidence moved verbatim to the [evidence archive](evidence-2026.md#f-021). **2026-11-26: F-021-T03 implemented (owner request, "ok")**: the ComfyUI runner (`examples/image-generation-v1/`: committed API-format workflow, loopback-only client, Ollama check and `/free` around generation, images and records outside Git, `runner.mjs` registered per case and `generate.mjs` phased batch behind `--confirm-costly`), contract tests with a fake ComfyUI and Ollama committed failing first. First real check on this host: **the int8 files run on Apple Silicon (MPS)**, one 512 px image in 147 s cold (8 steps, 62 s sampling), ComfyUI footprint peak about 10 GB, with two virtual machines holding about 22 GB meanwhile; details in the [decision page](../decisions/image-generation.md#first-real-check-2026-11-26). The bf16 fallback is not needed. Next: F-021-T04. **2026-11-26: F-021-T04 implemented (owner approval, "ok")**: the S+V grader (`examples/image-generation-v1/grade.mjs`: structural gate, then `gemma4:12b` pinned by digest answers a fixed yes/no checklist at temperature 0, parsed deterministically, the last request unloading the judge), `judge.mjs` for the phased campaign, the runner grading after `/free`, and `examples/image-generation-v1.json` (six cases, three regression and three holdout, area `audio-video`, index regenerated); fixture images drawn by code, contract tests with a fake Ollama committed failing first. **One real judge run** (Ollama empty and ComfyUI stopped before it, Ollama empty after): the T03 probe image passed, 6 of 6 pass fixtures passed, 6 of 6 fail fixtures failed on the intended questions, the blank failed structurally; 36 of 36 fixture answers as expected; 38 s wall, 10.9 s for the cold first request, about 2 s per image after. Details in the [decision page](../decisions/image-generation.md#judge-proof-2026-11-26). Next: F-021-T08 on the owner's request. **2026-11-27: F-021-T08 first full campaign (night, owner request "all the tests you want tonite")**: 6 cases x 3 = 18 images, judge `gemma4:12b`, **18 of 18 passed**, generation 8 min, judge 35 s; two images checked by eye (OPEN sign, green triangle above red square) match. **The repeats were cache hits** (0.5 s, 6 distinct SHA-256 among 18), so generator variance is not measured: F-021-T09. No ledger write (the judge writes verdicts, not a gauntlet report). Details in the [decision page](../decisions/image-generation.md#first-full-campaign-2026-11-27). Next: F-021-T09, then F-021-T05. Planned 2026-11-24 as part of the [roadmap](../ROADMAP.md) milestone "Domain packs"; every step is in its task file. Verification: Unit/integration · 2026-12-01 · F-021-T01–T04, T06–T09 verified on merged PRs #113–#121, #133, #136, #138 green CI (real-repeat night 17/18, 3 distinct images per case); F-021-T05 owner release ready PR / evidence: [#133](https://github.com/voidbrain/gauntlet-protocol/pull/133) (2026-11-27 night); [#136](https://github.com/voidbrain/gauntlet-protocol/pull/136) (F-021-T09 repeat seeds); [#138](https://github.com/voidbrain/gauntlet-protocol/pull/138) (F-021-T09 real-repeat night 17/18); Owner request 2026-11-24 (approved in the consumer session): fill the roadmap with a Domain packs milestone.; [#85](https://github.com/voidbrain/gauntlet-protocol/pull/85); [#113](https://github.com/voidbrain/gauntlet-protocol/pull/113); owner decision 2026-11-26, F-021-T02 ("Do you accept these as recommended? ok"); owner approval 2026-11-26 of the widened F-021-T06 check ("Qwen Image 2.1 and Ollama check ok"); [#115](https://github.com/voidbrain/gauntlet-protocol/pull/115); [#117](https://github.com/voidbrain/gauntlet-protocol/pull/117); [#119](https://github.com/voidbrain/gauntlet-protocol/pull/119); owner approval 2026-11-26 of F-021-T04 ("ok"); [#121](https://github.com/voidbrain/gauntlet-protocol/pull/121); [evidence archive](evidence-2026.md#f-021)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-24 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

### F-023

**scheduling-time-v1: date and time arithmetic**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: released in v0.12.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to scheduling-time. |
| **Reproduce** | `npm run index:build` reports `scheduling-time: 0 mapped cases`. |
| **Check** | examples/scheduling-time-v1.json with exact-answer date and time questions on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: released in gauntlet-protocol 0.12.0 (#206, tag v0.12.0, 2026-12-15); released in v0.12.0. 2026-12-14 (F-023-T02, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): CHANGELOG "Unreleased (0.12.0)" now names `scheduling-time@1.0.0` and its cases. The tag and GitHub release are not done: a release publish is outside the queue's remit (docs/guides/release.md, step 2); the step stays planned until the owner calls the release (version bump to 0.12.0 in that release PR, then the tag). 2026-11-26: planned by F-022-T03 after the owner accepted the [proposal](../decisions/remaining-areas.md) ("Do you accept these as recommended? ok"): A general pack for date and time arithmetic on given facts; trip timings and reminder phrases stay project cases in their consumers. Every step is in its task file. 2026-12-02: F-023-T01 implemented in PR #151: `examples/scheduling-time-v1.json` (12 cases: 6 regression, 6 holdout; 6 Italian, 6 English), proven by passing and wrong fixtures in `test/packs.test.ts`; no model run yet. Night candidate for docs/NIGHTS.md "Later": run scheduling-time@1.0.0 on the local candidates (12 short exact-json cases, minutes per model). Verification: Pending. PR / evidence: Owner decision 2026-11-26, F-022-T02 ("Do you accept these as recommended? ok")

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-024

**estimation-v1: evidence in the prompt, decline on missing figures**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: released in v0.12.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to estimation. |
| **Reproduce** | `npm run index:build` reports `estimation: 0 mapped cases`. |
| **Check** | examples/estimation-v1.json with exact-answer estimation questions on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: released in gauntlet-protocol 0.12.0 (#206, tag v0.12.0, 2026-12-15); released in v0.12.0. 2026-12-14 (F-024-T02, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): CHANGELOG "Unreleased (0.12.0)" now names `estimation@1.0.0` and its cases. The tag and GitHub release are not done: a release publish is outside the queue's remit (docs/guides/release.md, step 2); the step stays planned until the owner calls the release (version bump to 0.12.0 in that release PR, then the tag). 2026-11-26: planned by F-022-T03 after the owner accepted the [proposal](../decisions/remaining-areas.md) ("Do you accept these as recommended? ok"): A small pack that works from evidence in the prompt and declines when a figure is missing; a project's calibration data stays a project case. Every step is in its task file. 2026-12-02: F-024-T01 implemented in PR #152: `examples/estimation-v1.json` (8 cases: 5 regression, 3 holdout; 4 Italian, 4 English; two decline-on-missing cases), proven by passing and wrong fixtures (including invented missing figures) in `test/packs.test.ts`; no model run yet. Night candidate for docs/NIGHTS.md "Later": run estimation@1.0.0 on the local candidates (8 short exact-json cases). Verification: Pending. PR / evidence: Owner decision 2026-11-26, F-022-T02 ("Do you accept these as recommended? ok")

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-025

**research-v1: answers from supplied sources with cited ids**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: released in v0.12.0.

| | |
|---|---|
| **Issue** | The index maps 0 cases to research. |
| **Reproduce** | `npm run index:build` reports `research: 0 mapped cases`. |
| **Check** | examples/research-v1.json with closed-corpus questions graded on the answer and the cited source ids, on the existing exact-json grader. Regression and holdout splits, a deterministic grader proven by fixtures, an area from the index taxonomy, an index entry and a tagged release; consumers adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: released in gauntlet-protocol 0.12.0 (#206, tag v0.12.0, 2026-12-15); released in v0.12.0. 2026-12-14 (F-025-T02, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): CHANGELOG "Unreleased (0.12.0)" now names `research@1.0.0` and its cases. The tag and GitHub release are not done: a release publish is outside the queue's remit (docs/guides/release.md, step 2); the step stays planned until the owner calls the release (version bump to 0.12.0 in that release PR, then the tag). 2026-11-26: planned by F-022-T03 after the owner accepted the [proposal](../decisions/remaining-areas.md) ("Do you accept these as recommended? ok"): A pack over supplied sources only; live web research is skipped (see the roadmap). Every step is in its task file. 2026-12-02: F-025-T01 implemented in PR #153: `examples/research-v1.json` (8 cases: 4 regression, 4 holdout; 4 Italian, 4 English), proven by passing and wrong fixtures (including right answers with wrong source ids) in `test/packs.test.ts`; live web research stays out. No model run yet. Night candidate for docs/NIGHTS.md "Later": run research@1.0.0 on the local candidates (8 short exact-json cases). Verification: Pending. PR / evidence: Owner decision 2026-11-26, F-022-T02 ("Do you accept these as recommended? ok")

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-032

**json-match grader: ignored paths, numeric tolerance, order-free arrays**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: released in v0.12.0.

| | |
|---|---|
| **Issue** | `exact-json-v1` is a deep, order-sensitive equality (`src/index.ts:1234`, `isDeepStrictEqual`), so a correct answer whose free text or free numbers differ fails: openbando's command batches (free `reply` and positions), fpvbuddy's several batteries in one phrase, nerv's planner actions with free-text arguments such as a reminder title, and research-v1's cited source ids (a set) cannot be graded fairly. The consumers' cases are in Italian and English, so the free text is often Italian. Owner decision 2026-11-26 in chat: "ok to all" (accepts proposals 1 to 3 of the shared-asset review, coordinator:F-016-T09); same message: "nerv and all modules will need to work with Italian". |
| **Reproduce** | A fixture whose answer differs from the expected only in `reply` text, or in array order, fails `exact-json-v1`. |
| **Check** | A new expected kind (`json-match`) with declared ignored paths, per-path numeric ranges and order-free arrays; deterministic, proven by fixtures (pass and fail per rule, including Italian free text with accents under an ignored path); validated by `gauntlet validate`; documented in PROTOCOL; a tagged release. Consumers (openbando:F-057, fpvbuddy:F-022, nerv:F-120-T09) adopt through their pin. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: F-032-T01 json-match merged (#181), F-032-T02 release evidence (#210); CHANGELOG correction in #212; released in v0.12.0. 2026-12-15 (F-032-T02 closed): released in v0.12.0; the v0.13.0 CHANGELOG ([#212](https://github.com/voidbrain/gauntlet-protocol/pull/212)) adds the correction naming json-match as part of 0.12.0. 2026-12-15 (F-032-T02 implemented, branch `queue/ga-1215`, [#210](https://github.com/voidbrain/gauntlet-protocol/pull/210)): checked by the agent, no new tag needed. The annotated tag `v0.12.0` (tagger voidbrain, commit 757b91a, tagged 2026-12-15 00:20 CET, `package.json` 0.12.0) carries `src/json-match.ts` and the F-032-T01 fix commit 9ce9a67 (`git merge-base --is-ancestor 9ce9a67 v0.12.0` succeeds); `validatePack` and the catalog (`json-match-v1`) at that tag accept the kind. `gh release view v0.12.0` gives the published release https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.12.0 (2026-12-14T23:20:28Z, not draft, not prerelease). Consumers pin `v0.12.0` to get json-match. Gap noted: the 0.12.0 CHANGELOG entry does not name json-match; left as is (a released section). Consumers' adoption stays with their own repositories. 2026-11-26: opened from the shared-asset review of coordinator:F-016 ([page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md)), accepted by the owner in chat. Planning only: no code changed. Next: F-032-T01. 2026-12-14 (F-032-T01): `json-match` implemented in `src/json-match.ts` (catalog grader `json-match-v1`), validated by `validatePack`, with `test/json-match.test.ts` (a pass and a fail per rule, Italian accented text under an ignored path, validation errors, an end-to-end run), a PROTOCOL section and an example in the pack guide. Verified here: `check:fast`, `typecheck`, `build`; `npm test` 188 of 196 pass, the one failure is `test/cancellation.test.ts` (owner SIGTERM must kill a detached runner; the job sandbox cannot signal processes), not run against CI. Fresh-context design review fixes: order-free arrays use bipartite matching (the backtracking was factorial: 52 s at 12 elements), `json-match` is in the engine identity, `responseFormat` accepts it, `$.`-prefixed paths are refused and `extra:` names the parent path, not the reply's key. Started by a NERV API job. The tagged release and the consumers' adoption remain open. PR / evidence: [#126](https://github.com/voidbrain/gauntlet-protocol/pull/126) (plan); [#130](https://github.com/voidbrain/gauntlet-protocol/pull/130) (coordinator prefix); [review page](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-shared-assets/gauntlet-protocol.md); owner decision 2026-11-26

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-27 |

</details>

---

### F-084

**Reconcile Harness 14.2.1 -> 14.2.2**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: Closed 2026-12-15: #204 merged 2026-12-14 (b9748a5) on green CI; main's .harness.json is on 14.2.2 and check-harness matched it until the 14.4.0 reconcile. Superseded by the next reconcile, which check:overlap flagged as alike.

| | |
|---|---|
| **Issue** | Harness v14.2.2 (2026-12-14) is a patch, released at agent speed: the copied tools/merge-when-green.mjs regenerates the archive recap in a merge train (B-177, which broke Bricks train #384) and, in an Angular project, tools/check-conventions.mjs skips files git ignores (B-176). This repository is on 14.2.1 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.2.2; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: Closed 2026-12-15: #204 merged 2026-12-14 (b9748a5) on green CI; main's .harness.json is on 14.2.2 and check-harness matched it until the 14.4.0 reconcile. Superseded by the next reconcile, which check:overlap flagged as alike. 2026-12-14: opened; first step F-084-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-085

**Reconcile Harness 14.2.2 -> 14.4.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: #214 merged 2026-12-15 with every PR check green (4/4); main's .harness.json is at 14.4.0; main CI, CodeQL and Backlog views green on the merge commit 196db957.

| | |
|---|---|
| **Issue** | Harness v14.3.0 and v14.4.0 (2026-12-15) are agent-speed releases: the Claude Code guard refuses an unbriefed agent, a PR update and a manual merge (B-178, B-179); ci-status and check-freshness read optional mainWorkflows (F-146); merge-when-green reads a conflict again before the PR goes back (B-180); new.mjs skips IDs on unmerged pushed branches, about 5x faster (B-181); check-conventions treats a declared public API as used (B-182). This repository is on 14.2.2 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.4.0; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: #214 merged 2026-12-15 with every PR check green (4/4); main's .harness.json is at 14.4.0; main CI, CodeQL and Backlog views green on the merge commit 196db957. 2026-12-15: opened; first step F-085-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-15 |
| Verification | Pending |
| Reviewed | 2026-12-15 |

</details>

---

### F-086

**Reconcile Harness 14.4.0 -> 14.5.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: Closed 2026-12-15: #215 merged 2026-12-15; main's .harness.json is at 14.5.0 on the merge commit 74fe7bea.

| | |
|---|---|
| **Issue** | Harness v14.5.0 (2026-12-15) is a minor released at agent speed: agent lanes free their installs (parallel-work.md "Free the lane's disk", the brief rule in tools/new.mjs), a new tools/worktree-sweep.mjs (npm run worktree:sweep; --check-disk is the free-disk guard), tools/install-deps.mjs refuses below disk.minFreeGB of free disk, and tools/check-freshness.mjs lists other worktrees holding installs (F-147). This repository is on 14.4.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.5.0; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: Closed 2026-12-15: #215 merged 2026-12-15; main's .harness.json is at 14.5.0 on the merge commit 74fe7bea. 2026-12-15: opened; first step F-086-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-15 |
| Verification | Pending |
| Reviewed | 2026-12-15 |

</details>

---

### F-087

**Reconcile Harness 14.5.0 -> 14.5.1**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-15: Closed 2026-12-15: #216 merged 2026-12-15; main's .harness.json is at 14.5.1 on the merge commit 0ed9a013.

| | |
|---|---|
| **Issue** | Harness v14.5.1 (2026-12-15) is a patch released at agent speed: the lander (tools/merge-when-green.mjs) lands ready PRs within ten rounds even while other listed PRs keep getting new heads, and docs/agents/parallel-work-landing.md says so (B-184). This repository is on 14.5.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.5.1; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-15: Closed 2026-12-15: #216 merged 2026-12-15; main's .harness.json is at 14.5.1 on the merge commit 0ed9a013. 2026-12-15: opened; first step F-087-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-15 |
| Verification | Pending |
| Reviewed | 2026-12-15 |

</details>

---

## Closed 2026-12-16

### F-028

**Threat map with the NERV checker**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-028-T01 F-028-T02), each with its own dated evidence; PRs #125, #183, #193, merged on green CI.

| | |
|---|---|
| **Issue** | gauntlet-protocol: it runs agents and models in containers, so model output, task input and container boundaries are the exposed surface. NERV keeps a threat map (OWASP Agentic and LLM top 10 rows, each citing a test or a gap record) and a checker (`tools/check-threat-map.mjs`, `docs/security/agentic-threats.md`); no other repository has either. NERV's map still cites closed records as gaps (report N6), so the checker here also fails on a gap that cites a closed record. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), inventory 10; class B item B1; N6. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 18). |
| **Reproduce** | Search gauntlet-protocol for a threat map or a security page naming prompt injection, tool or key misuse: none. |
| **Check** | A short threat map lists each applicable Agentic and LLM top 10 risk with the test or the gap record that covers it, and a checker in CI fails on a row without either and on a gap that cites a closed record (F-028-T01, F-028-T02). |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-028-T01 F-028-T02), each with its own dated evidence; PRs #125, #183, #193, merged on green CI. 2026-11-26: opened from the NERV practices transfer report, accepted by the owner in chat. Planning only: no code, tool or template text changed. Source to port: nerv `tools/check-threat-map.mjs`, its test and `docs/security/agentic-threats.md` at origin/main (read only); a shared form may later become a coordinator:F-016 asset. Next: F-028-T01. 2026-12-14: F-028-T01 implemented in [#183](https://github.com/voidbrain/gauntlet-protocol/pull/183): `tools/check-threat-map.mjs`, its test, in check:fast and CI; open = a record file exists, closed = an archive heading. A missing map passes until F-028-T02 creates it; T02 makes a missing map fail. Next: F-028-T02. 2026-12-14: F-028-T02 written: `docs/security/threats.md` (13 rows; the page name follows the task, so the checker now reads `threats.md` instead of `agentic-threats.md`) and a missing map now fails. Gaps: B-011 (open alerts) and, for a subprocess runner with no isolation, this record F-028 until the owner opens a record for runner isolation. Cited tests were read by name, not re-run for each claim. Stewarding (the API job coding-f-028-t02-d89c9197 started it): the credentials row's test did not assert the restricted environment, so `test/protocol.test.ts` now runs a fixture runner with an invented key in the host environment and fails if it sees anything beyond PATH, HOME and TMPDIR (checked to fail with the full environment passed); the supply-chain row cited closed B-011 and now cites `test/check-licences.test.ts` and `test/cad-3d.test.ts`; the subprocess-isolation gap is its own record B-012 (owner decision B-012-T01), not F-028. PR / evidence: [#125](https://github.com/voidbrain/gauntlet-protocol/pull/125) (plan); [#183](https://github.com/voidbrain/gauntlet-protocol/pull/183) (F-028-T01); [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); owner decision 2026-11-26

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-082

**Reconcile Harness 14.2.0 -> 14.2.1**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-082-T01), each with its own dated evidence; PRs #190, merged on green CI.

| | |
|---|---|
| **Issue** | Harness v14.2.1 (2026-12-14) is a patch: the copied tools/work-items.mjs makes work:pr refuse a record ID of a JSON record unless --all-steps (B-175; a wrong call named 56 steps in one PR), tools/verification.mjs gains a JSDoc block, docs/agents/pull-requests.md names the step form. This repository is on 14.2.0 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.2.1; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-082-T01), each with its own dated evidence; PRs #190, merged on green CI. 2026-12-14: opened; first step F-082-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-088

**Reconcile Harness 14.5.1 -> 14.5.2**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-088-T01), each with its own dated evidence; PRs #218, merged on green CI.

| | |
|---|---|
| **Issue** | Harness v14.5.2 (2026-12-15) is a patch released at agent speed: 15 copied tools (archive-recap, backlog-dependencies, backlog-queue, check-audits, code-map, friction, maintenance, new, overlap, reconcile-preview, task-claims, usage-launch, verification, work-items, work-usage) compared import.meta.url with argv[1] without realpath, so started through a symlinked path they printed nothing and exited 0; they now compare real paths (B-186). This repository is on 14.5.1 |
| **Reproduce** | node tools/check-harness.mjs lists the copied files to update |
| **Check** | check-harness --strict matches v14.5.2; checks and CI green |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-088-T01), each with its own dated evidence; PRs #218, merged on green CI. 2026-12-15: opened; first step F-088-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-15 |
| Verification | Pending |
| Reviewed | 2026-12-15 |

</details>

---

### B-013

**Container-path tests fail on a loaded machine: 1 s case timeout includes the fake engine's start**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (B-013-T01), each with its own dated evidence; PRs #196, #203, #220, merged on green CI.

| | |
|---|---|
| **Issue** | Periodic audit 2026-12-14: on the owner's Mac at load average 35, npm run test:coverage failed 3 tests: test/cad-3d.test.ts:132 (got timeout, wants build-error), test/coding-runner.test.ts:185 (got timeout, wants malformed-results) and :348 (got failed/timeout, wants error/executor-error). Each grades with timeoutMs: 1000 through test/fixtures/fake-docker.mjs, a Node process whose start counts against the case timer. Both files pass when run alone, and CI on main is green, so the result depends on host load, not on the code under test. |
| **Reproduce** | With the machine busy (several agents running tests), run npm run test:coverage; or run the two files under load: node --test test/cad-3d.test.ts test/coding-runner.test.ts. |
| **Check** | B-013-T01: the three tests give the same result on a loaded machine (their timeout no longer races the fake engine's start), a test shows the case timer still ends a hung run, and the full suite passes locally under the usual agent load. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (B-013-T01), each with its own dated evidence; PRs #196, #203, #220, merged on green CI. 2026-12-14: opened; first step B-013-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-029

**Licence allow-list check for production dependencies**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-029-T01 F-029-T02), each with its own dated evidence; PRs #125, #184, #195, #220, merged on green CI.

| | |
|---|---|
| **Issue** | gauntlet-protocol (MIT, not private, `prepack`) ships to others. is published under MIT with a `prepack` step, so its dependencies travel with what it ships. None of the nine repositories checks the licences of its production dependencies, so an incompatible one could ship unseen. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), class B item B4; missing practice M5. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 19). |
| **Reproduce** | Read the CI workflow and `package.json` scripts: no licence check. |
| **Check** | A tool reads the production dependency tree from the lock file and fails on a licence outside an allow-list or an unknown licence, with the allow-list in the repository (F-029-T01); CI runs it on every PR (F-029-T02). |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-029-T01 F-029-T02), each with its own dated evidence; PRs #125, #184, #195, #220, merged on green CI. 2026-11-26: opened from the NERV practices transfer report, accepted by the owner in chat. Planning only: no code, tool or template text changed. The allow-list is the owner-visible choice: start from permissive SPDX identifiers (MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, BlueOak-1.0.0, CC0-1.0, Python-2.0) and record each addition with its reason. Next: F-029-T01. 2026-12-14 (F-029-T01, [#184](https://github.com/voidbrain/gauntlet-protocol/pull/184), a NERV API job started it): `tools/check-licences.mjs` and `npm run check:licences` read the lock file's production packages (not `dev`) and fail on a licence outside `docs/licences.json` or none; `OR` takes the best alternative, `AND` needs all. The current tree has no production dependencies, so it passes with no exceptions. The failing fixtures were committed first against an empty tool. Parentheses fail closed; an exception needs a reason. Next: F-029-T02 (CI). 2026-12-14 (F-029-T02, [#195](https://github.com/voidbrain/gauntlet-protocol/pull/195), a NERV API job started it): `npm run check:licences` is in `check:fast` and in the "Harness and record checks" step of `ci.yml`, so it runs on every PR. The green run on `main` is not yet seen: it follows the merge. PR / evidence: [#125](https://github.com/voidbrain/gauntlet-protocol/pull/125) (plan); [#184](https://github.com/voidbrain/gauntlet-protocol/pull/184) (F-029-T01); [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); owner decision 2026-11-26

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-031

**SBOM as a CI artifact**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-031-T01), each with its own dated evidence; PRs #125, #208, #220, merged on green CI.

| | |
|---|---|
| **Issue** | Seven of the nine repositories attach a CycloneDX SBOM generated from the lock file to CI; gauntlet-protocol does not. Evidence: [NERV practices transfer report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md), class A item A8; missing practice M6. Owner decision 2026-11-26 in chat: "NERV practices inventory accept all" (all 22 proposals of the [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); this record is proposal 16). |
| **Reproduce** | Read `.github/workflows/ci.yml`: no SBOM step. |
| **Check** | CI generates a CycloneDX SBOM from the lock file and uploads it as an artifact (F-031-T01). |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-031-T01), each with its own dated evidence; PRs #125, #208, #220, merged on green CI. 2026-12-15 (F-031-T01 implemented, branch `queue/gbp-gauntlet`, [#208](https://github.com/voidbrain/gauntlet-protocol/pull/208)): already in place, no workflow change. The harness reconciliation 10.27.0 -> 13.1.1 (F-042-T01, commit 21d93e8, 2026-12-13) added `npm sbom --sbom-format cyclonedx > sbom.cdx.json` from the lock file and its upload as artifact `dependency-sbom` with `actions/upload-artifact` pinned by SHA (`cf430e0...`, v7.0.2) to `ci.yml`. Evidence: main CI run [49419485117](https://github.com/voidbrain/gauntlet-protocol/actions/runs/49419485117) (success, head 80151bc) lists the artifact `dependency-sbom` (19813 bytes). Closing needs only this PR's own CI run showing it too. 2026-11-26: opened from the NERV practices transfer report, accepted by the owner in chat. Planning only: no code, tool or template text changed. The template wording arrives with project-harness F-108-T06; this step copies a sibling repository's step now and reconciles later. Next: F-031-T01. PR / evidence: [#125](https://github.com/voidbrain/gauntlet-protocol/pull/125) (plan); [report](https://github.com/voidbrain/coordinator/blob/main/docs/reviews/2026-11-26-nerv-practices-transfer.md); owner decision 2026-11-26

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### F-079

**search-memory-v1: search and memory retrieval pack, Italian and English**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-079-T01), each with its own dated evidence; PRs #178, #205, #220, merged on green CI.

| | |
|---|---|
| **Issue** | Owner 2026-12-14 in chat: "trial xerj". 𖣂 NERV:F-219 trials XERJ (a local BM25, vector, hybrid and facts search engine) against SQLite FTS5; its step NERV:F-219-T02 needs a side-by-side quality run on the same questions in Italian and English. No pack measures search or memory retrieval over a stored corpus: long-context-v1 tests retrieval from one long prompt, not from an indexed store. The owner uses NERV in Italian. |
| **Reproduce** | Not a defect. No pack in examples/ asks questions over an indexed corpus or scores declines (UNKNOWN) and conflicts (CONFLICT). |
| **Check** | A search-memory-v1 pack with invented, neutral NERV-shaped documents and facts, and question cases in Italian and English: answerable, unanswerable (the right result is a decline) and contradictory (the right result is a conflict); each case scores correct, wrong, declined and conflict; the runner loads it, the checks accept it, and NERV:F-219-T02 can run it against XERJ and FTS5 results. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-079-T01), each with its own dated evidence; PRs #178, #205, #220, merged on green CI. 2026-12-14 (F-079-T01 implemented, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): `examples/search-memory-v1.json` (`search-memory@1.0.0`, area `conversation-memory`, from the F-078 template) with its invented corpus `examples/search-memory-v1/corpus.json` (4 documents, 8 facts, 4 chat episodes, Italian and English): 14 cases, 7 Italian, regression and holdout each: 6 answerable, 4 unanswerable (expected `UNKNOWN`), 4 contradictory (expected `CONFLICT` with the disagreeing ids). Every prompt carries the whole corpus, so `gauntlet run` grades a model and a search engine indexes the same file. `scoreSearchMemory` (exported, `src/search-memory.ts`) scores a reply correct, wrong, declined or conflict, so NERV:F-219-T02 can score XERJ and FTS5 answers on the same cases. Tests committed failing first (`test/packs.test.ts`, `test/search-memory.test.ts`, catalog in `test/evidence-tools.test.ts`); index regenerated; PROTOCOL, "Search-memory scoring". No real-model run. 2026-12-14: opened; first step F-079-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

### F-083

**cad-3d runner reports which checks failed**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-083-T01), each with its own dated evidence; PRs #201, #220, merged on green CI.

| | |
|---|---|
| **Issue** | The cad-3d-reference runner writes only passed or failed and a check count; the failed check names (hole missing, volume, build error, truncated reply) never reach the report or stderr, so a model run cannot say why a case failed without a patched runner copy (F-037-T03 used one, 2026-12-14). |
| **Reproduce** | Run examples/cad-3d-v1/runner.mjs on a case whose candidate misses a hole: the report has status failed and checks 10, and no check name. |
| **Check** | A failed case's runner result names its grader reason and failed checks (bounded, no candidate source), proven by a failing-first fixture test; the morning summary or inspect-failures shows them. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-16: Closing sweep 2026-12-16: every step closed (F-083-T01), each with its own dated evidence; PRs #201, #220, merged on green CI. 2026-12-14: opened; first step F-083-T01. 2026-12-14: F-083-T01 implemented in #201 (adapter `reason` on failed results; cad-3d runner sends grader reason and failed checks; morning summary lists failed cases).

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-14 |
| Verification | Pending |
| Reviewed | 2026-12-14 |

</details>

---

<a id="archive-week-2026-12-21"></a>
## Closed 2026-12-21

### F-042

**Reconcile Gauntlet to the current 🦺 Harness**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-21: #171 #204 #223 merged on green CI; fresh-context reviews: #223 (design-reviewer APPROVE), #171 (design-reviewer APPROVE 2026-12-21, comment on #171); ciActionPins added in #232.

| | |
|---|---|
| **Issue** | Periodic audit 2026-12-09: Gauntlet is on 🦺 Harness 10.27.0 while the template is at 12.5.0, and no record tracked the gap. `npm run check:archive-recap` fails (F-001: archived record has no closing date); the check is not yet in Gauntlet's CI, and 🦺 Harness:F-135 puts it there. |
| **Reproduce** | `grep version .harness.json` reads 10.27.0; `npm run check:archive-recap` fails on F-001. |
| **Check** | F-042-T01: `.harness.json` names 12.5.0 or later, every upgrade note applied, the archive check passes in CI, and a fresh-context review is recorded. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-21: #171 #204 #223 merged on green CI; fresh-context reviews: #223 (design-reviewer APPROVE), #171 (design-reviewer APPROVE 2026-12-21, comment on #171); ciActionPins added in #232. 2026-12-21 (F-042-T01 closed, [#232](https://github.com/voidbrain/gauntlet-protocol/pull/232)): the owed fresh-context review of [#171](https://github.com/voidbrain/gauntlet-protocol/pull/171#issuecomment-7914256723) is APPROVE; its one finding, `ciActionPins` missing from `.harness.json`, is fixed here. F-042 has no open step left. 2026-12-14 (F-042-T01 implemented, branch `queue/g-f035-f041`, [#205](https://github.com/voidbrain/gauntlet-protocol/pull/205)): `.harness.json` names 14.2.2 (#171 to 13.1.1, then #204), past the 12.7.0 the lander-trains line needs. UI baseline: not applicable. Gauntlet has no UI, and the harness counts hand-built UI only through a stack's `check:conventions` (`tools/check-freshness.mjs` section 4d reads `docs/ui-baseline.json` only when it exists); this project's stack is `core`, with no `check:conventions`, so no baseline file is added (every count is 0 by construction). Still open: [#171](https://github.com/voidbrain/gauntlet-protocol/pull/171) records no fresh-context review in its body or reviews, so the review the acceptance asks for was not done before merge; a fresh-context review of the 13.1.1 reconcile after the fact is the check left before this step is verified. 2026-12-09: opened by the periodic audit ([report](../audits/2026-12-09-periodic-audit.md)). Next: F-042-T01. 2026-12-14: periodic audit ([report](../audits/2026-12-14-periodic-audit.md)): `.harness.json` names 14.2.1, `check:archive-recap` runs in CI (`.github/workflows/ci.yml:82`) and passes, and the blocker project-harness:F-139-T04 is closed. What is left of F-042-T01 is to confirm a fresh-context review was recorded and the UI-baseline note (Gauntlet has no UI), then close it at the next sweep. PR / evidence: [#166](https://github.com/voidbrain/gauntlet-protocol/pull/166) (audit)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-09 |
| Verification | Pending |
| Reviewed | 2026-12-09 |

</details>

---

### B-010

**`gauntlet scout` marks models of unknown size as fitting and lists unranked noise**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-21: Live scout rerun 2026-12-21 at 96d37a8 recorded in docs/evaluations/2026-12-21-scout-mac-36gb.md (#229, #230); fixes #161 #189 merged on green CI; follow-ups B-014, B-015.

| | |
|---|---|
| **Issue** | NERV owner 2026-12-04, asking for a stronger model for Neo Tokyo-3 ("more powerful for mac?"); the agent ran `gauntlet scout` for a 36 GB Apple M3 Pro profile. 25 of 25 proposals: size unknown but "fits"; newest uploads of the day, not the strongest; non-text models included. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=25` on 2026-12-04. |
| **Check** | B-010-T01 tests; a rerun lists sized, grouped, ranked text models; feeds F-040-T03. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-21: Live scout rerun 2026-12-21 at 96d37a8 recorded in docs/evaluations/2026-12-21-scout-mac-36gb.md (#229, #230); fixes #161 #189 merged on green CI; follow-ups B-014, B-015. 2026-12-21 (B-010-T02, live rerun, [#230](https://github.com/voidbrain/gauntlet-protocol/pull/230)): the Check passes. A live scout for the 36 GB M3 Pro at 96d37a8 listed 40 sized text-generation candidates in 34 groups, all fitting and ranked by fit then downloads, with no unknown-licence rows by default ([run and list](../evaluations/2026-12-21-scout-mac-36gb.md), F-040-T03 #229). A `--since-days=30` run kept 7 recent Hugging Face rows, so the `lastModified` sort is not needed. Ollama contributed none because its page markup changed: B-014. Six sizes read wrong against the Hugging Face metadata: B-015. No test: the live listing is an external service; the manual check is this rerun, and B-014 and B-015 start from recorded live-shaped rows. Closed 2026-12-21. 2026-12-14: B-010-T02 implemented in [#189](https://github.com/voidbrain/gauntlet-protocol/pull/189) (a NERV API job started it; not yet verified live): the Hugging Face list call used `full=true`, which returns file names without sizes and no parameter counts, so every size stayed unknown; it now asks `expand[]=safetensors,gguf` for text-generation models by downloads, and sizes from the parameter count (Q4 estimate). A Hugging Face model with no licence tag is no longer listed by default (`--allow-unknown-licence` lists it; Ollama's page has no licence field, so its entries stay listed, marked to check; `--allow-unknown-licence` documented in `docs/PROTOCOL.md`). The live rerun for the 36 GB profile was not possible in the job sandbox (no network), and why Ollama contributed none is not confirmed: both stay open for the Check row. The rerun also needs a `--since-days` run: ranked by all-time downloads, the Hugging Face listing keeps few recently updated models (review 2026-12-14; trade-off stated in `docs/PROTOCOL.md`); if that run proposes nothing new, sort by `lastModified` when `--since-days` is set. 2026-12-09: the periodic audit's live rerun failed the Check (25 of 25 size unknown, none fits a 36 GB Mac, newest uploads first); B-010-T02 added in [#166](https://github.com/voidbrain/gauntlet-protocol/pull/166). Next: B-010-T02. 2026-12-06: B-010-T01 implemented in #161 (Antigravity queue): sized, text-only, grouped and ranked proposals; next: a live `gauntlet scout` rerun for the Check row. 2026-12-04: recorded from a scout run for NERV's owner. Next: B-010-T01. PR / evidence: Recorded in [#160](https://github.com/voidbrain/gauntlet-protocol/pull/160)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-04 |
| Verification | No test: live external listing; manual check is the 2026-12-21 rerun |
| Reviewed | 2026-12-04 |

</details>

---

### F-035

**Image-understanding pack (vision-v1)**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-21: F-035-T06 gemma4:12b 24 of 24 on vision@1.0.0 (2026-12-21, #235); vision@1.0.0 released in v0.13.0 (#212); steps merged on green CI.

| | |
|---|---|
| **Issue** | Gauntlet has no pack that tests a model's understanding of an image: only `image-generation-v1`, which uses gemma4:12b as a judge. nerv:F-142 (vision in chat, parked until the owner picks a use) needs one to qualify a local vision model, and other consumers may too. Per coordinator:F-016's shared-asset rule, gauntlet owns general packs. The owner uses NERV in Italian, so every question has an Italian and an English form. Owner decision 2026-11-26 in chat: "open the Gauntlet pack record". |
| **Reproduce** | `ls examples` has no vision pack; `gauntlet validate` has no case with an image. |
| **Check** | `examples/vision-v1.json` gives an image and a question per case, in Italian and English, with regression and holdout splits; answers are graded deterministically (exact or json-match, OCR text within a stated tolerance, yes/no checklists), each rule proven by pass and fail fixtures; fixture images are drawn by code or openly licensed with the licence recorded, never model-generated (no Qwen images); a local model that accepts images (gemma4:12b on Ollama) has a recorded run; the pack has an index entry and a tagged release the owner cuts. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-21: F-035-T06 gemma4:12b 24 of 24 on vision@1.0.0 (2026-12-21, #235); vision@1.0.0 released in v0.13.0 (#212); steps merged on green CI. 2026-12-21 (F-035-T06, [#235](https://github.com/voidbrain/gauntlet-protocol/pull/235)): `vision@1.0.0` on gemma4:12b (digest 6114515d63c1, Ollama 0.40.19, M3 Pro 36 GB, busy day Mac): **24 of 24 passed**, Italian and English, regression and holdout; 6,677 output tokens, 259 s. Run with a private limits file allowing 24 cases (the example limits stop at 4 or 10). Images stayed local. No ledger write. The Check passes. 2026-12-21: owner "Gauntlet B-006-T06 and F-035-T06 ok": run request; F-035-T06 ready ([#231](https://github.com/voidbrain/gauntlet-protocol/pull/231)). 2026-12-15 (F-035-T07 closed): `vision@1.0.0` released in v0.13.0 ([release](https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.13.0), PR [#212](https://github.com/voidbrain/gauntlet-protocol/pull/212), tag on merge commit 36c3f86 after green main CI); nerv:F-142-T07 can pin v0.13.0. Next: F-035-T06 (run on gemma4:12b, on explicit request). Earlier implementation evidence (dated 2026-12-14/15, steps F-035-T05, F-035-T04, F-035-T03, F-035-T02, F-035-T01) was moved verbatim to the [evidence archive](evidence-2026.md#f-035) in the 2026-12-20 reconciliation, keeping this record within the token budget. 2026-11-26: opened from the owner's decision in chat. Planning only: no code changed. Steps: F-035-T01 design, T02 graders (failing test first), T03 code-drawn fixtures, T04 cases, T05 pack and index, T06 run on gemma4:12b (explicit run request), T07 owner release. Used by nerv:F-142-T07 (parked there); json-match comes from [F-032](../work/records/F-035.md#f-032). PR / evidence: Plan: pending; nerv:F-142; [#128](https://github.com/voidbrain/gauntlet-protocol/pull/128)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-26 |
| Verification | Pending |
| Reviewed | 2026-11-26 |

</details>

---

### B-006

**The bilingual pack grades free-text replies by exact wording**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-21: B-006-T06 gemma4:12b 4 of 4 on bilingual-it-en@2.1.0 (2026-12-21, #234); fixes #137 #194 merged on green CI; release v0.12.0/v0.13.0 carry the pack.

| | |
|---|---|
| **Issue** | The released `bilingual-it-en` pack (4 cases: summarize and clarify, Italian and English) expects the whole reply as exact JSON under `exact-json-v1`, including the free `reply` text (for example `The meeting moved to Tuesday.`, `Quale file devo aprire?`). Almost any correct phrasing fails, so a pass measures luck with wording, not language control. On 2026-11-27 (night run, MacBook M3 Pro 36 GB) `gemma4:12b` scored 0 of 4, every case `Independent acceptance mismatch` (report `extra-night/gemma4-12b-bilingual-it-en.json`, kept outside Git). Owner approval 2026-11-27 morning ("ok") to open this record. Related: F-032 plans `json-match` (ignored paths, ranges, order-free arrays) for the same class of case; this record decides how `reply` text is graded. |
| **Reproduce** | `gauntlet model-run --pack=bilingual-it-en` on any model that answers correctly in other words (for example `La riunione è stata spostata a martedì.`): the case fails with `Independent acceptance mismatch`. |
| **Check** | A correct paraphrase of each of the four cases, in Italian and English, passes; a wrong-meaning, wrong-language or wrong-`intent` reply fails; each rule is proven by pass and fail fixtures committed failing first; the pack carries a new version, the index is regenerated, and a recorded gemma4:12b run no longer fails on wording alone. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-21: B-006-T06 gemma4:12b 4 of 4 on bilingual-it-en@2.1.0 (2026-12-21, #234); fixes #137 #194 merged on green CI; release v0.12.0/v0.13.0 carry the pack. 2026-12-21 (B-006-T06, [#234](https://github.com/voidbrain/gauntlet-protocol/pull/234), owner run request "ok"): `gauntlet run --pack=examples/bilingual-it-en-v1.json` (bilingual-it-en@2.1.0, engine 122edc24a4b0) on gemma4:12b (digest 6114515d63c1, profile `examples/profiles/gemma4-12b.json`, limits `examples/limits-slow-host.json`, `--capture-failures`), Ollama 0.40.19, MacBook Pro M3 Pro 36 GB, busy day Mac (load average about 25): **4 of 4 passed**, 1,186 output tokens, 49 s wall time. Before: 0 of 4 on 2026-12-14 (keys not named) and on 2026-11-27 (wording). The Check passes. No ledger write. 2026-12-21: owner "Gauntlet B-006-T06 and F-035-T06 ok": run request; B-006-T06 ready ([#231](https://github.com/voidbrain/gauntlet-protocol/pull/231)). 2026-12-15 (B-006-T04 closed): v0.12.0 already carries `bilingual-it-en@2.1.0` and v0.13.0 ([release](https://github.com/voidbrain/gauntlet-protocol/releases/tag/v0.13.0), [#212](https://github.com/voidbrain/gauntlet-protocol/pull/212)) keeps it; consumers can pin either. Next: B-006-T06 re-measure on gemma4:12b (explicit run request). 2026-12-14 (B-006-T05 implemented, [#194](https://github.com/voidbrain/gauntlet-protocol/pull/194), a NERV API job started it): the four prompts now name `intent` (`summarize` or `clarify`), `language` (`en` or `it`) and `reply`, in the request's language; pack `bilingual-it-en@2.1.0`, `docs/test-index.md` regenerated, PROTOCOL updated. Failing test first (`test/packs.test.ts`, committed before the fix); no existing test edited. Before: the T03 replies under `summary`, `riepilogo`, `message`, `risposta`. No model call made; the effect on gemma4:12b is B-006-T06. 2026-12-14 (B-006-T03 implemented, owner go-ahead for real local runs in this session): `gauntlet run --pack=examples/bilingual-it-en-v1.json` (bilingual-it-en@2.0.0, engine b423bb5c276f) on gemma4:12b (digest 6114515d63c1, profile `examples/profiles/gemma4-12b.json`, limits `examples/limits-slow-host.json`), Ollama 0.40.19, MacBook Pro M3 Pro 36 GB, a busy day Mac (load average about 40, gemma4:26b loaded by another process), two runs: **0 of 4 both times**, 1,124 output tokens each, 46 s and 85 s wall time (cases 8 to 42 s; timings not representative of a quiet Mac). Reports kept outside Git. Cause, from `--capture-failures`: every reply was correct in meaning and language but used its own key (`{"summary": "The meeting was rescheduled to Tuesday."}`, `{"riepilogo": "La riunione neutrale è stata spostata a martedì."}`, `{"message": "Which file would you like me to open?"}`, `{"risposta": "Quale file intendi? Hai indicato solo 'aprilo'."}`), failing `keys, exact:intent, exact:language, reply:not-text`. The prompts say only "Return only JSON" and never name `intent`, `language` or `reply`, so the pack no longer fails on wording but fails on keys it never states. Before: 2026-11-27 night, 0 of 4 `Independent acceptance mismatch`. Next: B-006-T05 prompts name the keys (failing test first, pack version bump), B-006-T06 re-measure; B-006-T04 release now waits on T06. No ledger write. 2026-11-27 (T01, T02 implemented): design chosen: a deterministic rubric on `reply` (required facts in Italian and English, forbidden negation and wrong-day phrases, question mark for clarify), `intent` and `language` exact, new kind `json-rubric`; a model judge is rejected because each case has a few checkable facts and a judge is neither deterministic nor independent of the model under test. Limits are in PROTOCOL, "JSON reply with a free-text field". Pack `bilingual-it-en@2.0.0`, failing test first. Next: B-006-T03 re-measure (owner OK in a night). Earlier: opened from the owner's approval after the night run. Planning only: no code changed. Steps: B-006-T01 design (rubric or json-match for `reply`; no model judge unless a rubric cannot separate), B-006-T02 failing test then fix and a pack version bump, B-006-T03 re-measure gemma4:12b (real run on the owner's go-ahead), B-006-T04 the owner tags the release. T02 may build on [F-032-T01](../work/records/B-006.md#f-032-t01) if the design picks json-match. Verification: Unit/integration · 2026-12-01 · B-006-T01 and B-006-T02 verified on merged PR #137 green CI. Real model · 2026-12-21 · B-006-T06 gemma4:12b 4 of 4 on bilingual-it-en@2.1.0 (#234); the 2026-12-14 run (0 of 4, keys) is in Notes PR / evidence: Plan: [#133](https://github.com/voidbrain/gauntlet-protocol/pull/133); fix (T01, T02): [#137](https://github.com/voidbrain/gauntlet-protocol/pull/137); owner approval 2026-11-27 ("ok"); re-measure (T03) and new steps T05, T06: [#186](https://github.com/voidbrain/gauntlet-protocol/pull/186)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-11-27 |
| Verification | Pending |
| Reviewed | 2026-12-01 |

</details>

---

## Closed 2026-12-22

### B-014

**`gauntlet scout` finds no sized Ollama entry: the library page markup changed**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-22: [#244](https://github.com/voidbrain/gauntlet-protocol/pull/244) and [#251](https://github.com/voidbrain/gauntlet-protocol/pull/251) merged on green CI; second live run 2026-12-22 16:36 UTC: 17 of 21 Ollama entries sized, 4 cloud only.

| | |
|---|---|
| **Issue** | The live scout for the 36 GB Mac on 2026-12-21 (F-040-T03) listed no Ollama entry with a size or a date: the Ollama search page no longer carries the `x-test-size` and `x-test-updated` spans `parseOllamaLibraryHtml` reads. Every Ollama candidate is "size unknown", fits no machine and ranks below every Hugging Face row, so a `--limit` run shows none. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --sources=ollama --json` on 2026-12-21: 20 candidates, all `sizeBasis: unknown`, `releasedAt: null`, no fitting machine. |
| **Check** | B-014-T01: a recorded fragment of the current markup parses to a date and downloads, sizes come from the listing or a bounded model-page read, and a live rerun lists sized Ollama entries. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-22: [#244](https://github.com/voidbrain/gauntlet-protocol/pull/244) and [#251](https://github.com/voidbrain/gauntlet-protocol/pull/251) merged on green CI; second live run 2026-12-22 16:36 UTC: 17 of 21 Ollama entries sized, 4 cloud only. 2026-12-22 ([#254](https://github.com/voidbrain/gauntlet-protocol/pull/254)): B-014-T01 closed. The sizes and the live rerun the note below leaves open came with #251. 2026-12-22: B-014-T01 implemented in [#251](https://github.com/voidbrain/gauntlet-protocol/pull/251): sizes come from each model's own page. Live rerun 2026-12-22 for the 36 GB profile: 17 sized Ollama builds that fit, 4 cloud-only models, 5 builds too large. 2026-12-21: recorded from F-040-T03 ([evaluation page](../evaluations/2026-12-21-scout-mac-36gb.md)). Next: B-014-T01. 2026-12-22, B-014-T01 (branch queue/q2-b155, not pushed, PR number pending): `parseOllamaLibraryHtml` now reads the date from `title="Updated <Month> <d>, <yyyy>"` and downloads from `title="<n> downloads"` (test B-014-T01 in test/scout.test.ts failed first, in its own commit). The old-markup fixture still passes. Still open: sizes (the neutral fragment has none, and the real model-page markup was not recorded, so none is invented: sizes stay `unknown`) and the live rerun for the 36 GB profile, which needs the live site and an owner-run scout. Next: record a model-page fragment, then read sizes from it. PR / evidence: Recorded in [#229](https://github.com/voidbrain/gauntlet-protocol/pull/229)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#229](https://github.com/voidbrain/gauntlet-protocol/pull/229), [#244](https://github.com/voidbrain/gauntlet-protocol/pull/244), [#251](https://github.com/voidbrain/gauntlet-protocol/pull/251) |
| Components | — |
| Decisions | — |
| Opened | 2026-12-21 |
| Verification | failing tests first, on main; CI green on the PRs and on main f6d4073; two live reruns for the 36 GB profile |
| Reviewed | 2026-12-22 |

</details>

---

### B-016

**The night launcher logs exit=0 when the night did not run**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-22: [#248](https://github.com/voidbrain/gauntlet-protocol/pull/248) merged on green CI, review APPROVE; test/night-launcher.test.ts and test/night-join.test.ts pass.

| | |
|---|---|
| **Issue** | The night of 2026-12-22 (F-036-T09) left no report, yet its launch.log ends with exit=0. The launcher was written by hand, outside Git: it did `cd <night worktree> && … night-run`, and the worktree was gone. The cd error went to no log, and the last line, `echo "$(date …) exit=$?"`, prints the exit code of date, not of the run. docs/guides/night-runs.md gives no launcher, although `npm run new -- night` already writes one that makes a fresh worktree when the night starts and logs each stage's own exit code. What removed the worktree is unknown. |
| **Reproduce** | `bash -c 'cd /gone && true; echo "$(date) exit=$?"'` prints exit=0 |
| **Check** | The launcher the guide gives, run with its checkout gone, exits 1 and logs the reason; with a failing stage it logs that stage's exit code (test/night-launcher.test.ts) |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-22: [#248](https://github.com/voidbrain/gauntlet-protocol/pull/248) merged on green CI, review APPROVE; test/night-launcher.test.ts and test/night-join.test.ts pass. 2026-12-22 ([#254](https://github.com/voidbrain/gauntlet-protocol/pull/254)): B-016-T01 and B-016-T02 closed. What removed the night worktree stays unknown; the guide's launcher makes its own. 2026-12-22: opened; first step B-016-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | [#248](https://github.com/voidbrain/gauntlet-protocol/pull/248) |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | failing tests first, on main; CI green on the PRs and on main f6d4073; no real night has used the launcher yet (F-039-T05) |
| Reviewed | 2026-12-22 |

</details>

---

## Closed 2026-12-23

### B-015

**`gauntlet scout` misreads the size of GGUF repos and pre-quantized Hugging Face builds**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-23: #254 merged on green CI, live rerun recorded.

| | |
|---|---|
| **Issue** | The live scout for the 36 GB Mac on 2026-12-21 (F-040-T03) sized six of 40 Hugging Face rows wrongly against the public model API: GGUF repos whose `gguf.total` describes one small file (~0.0 GiB for a 35B model), a `safetensors.total` far below its per-type parameter counts, and NVFP4 builds whose 4-bit weights packed in U8 halve the count (~12.1 GiB against a 23.4 GB download). Those rows "fit" a machine they may not fit. |
| **Reproduce** | `gauntlet scout --machines=<36 GB darwin arm64 profile> --limit=40 --json` on 2026-12-21, then `https://huggingface.co/api/models/<id>?expand[]=safetensors&expand[]=gguf` for the rows in the [evaluation page](../evaluations/2026-12-21-scout-mac-36gb.md). |
| **Check** | B-015-T01: recorded live-shaped rows as failing tests; pre-quantized builds sized from their file size, a wrong total replaced by the per-type sum, a near-zero GGUF size never fits; a live rerun recorded. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-23: #254 merged on green CI, live rerun recorded. 2026-12-22 ([#254](https://github.com/voidbrain/gauntlet-protocol/pull/254)): B-015-T01 and B-015-T02 closed. Live rerun at 16:36 UTC on main f6d4073 (36 GB profile, --limit=100, public metadata only): 90 candidates, no source error. The six rows of the [first run](../evaluations/2026-12-21-scout-mac-36gb.md): OS-Software Qwen4-35B size unknown, no longer fitting; Ornith-1.0-35B 24.5 GB (was ~0); nvidia Qwen3.6-35B NVFP4 23.4 GB and Gemma-4-26B NVFP4 18.8 GB, both exact. Two still read wrong: GLM-5.3-Flash-Maya 0.8 GB (its builds are 73 to 156 GB) and Strata 14.3 GB (its main builds are 11.5 to 28.1 GB), because `gguf.total` describes one file of the repo. B-015-T03, implemented in the same PR, reads each GGUF repo's file list: at 16:54 UTC Strata is size unknown and GLM-5.3-Flash-Maya is skipped as too large. Next: close B-015-T03 after the merge. The two open assumptions of the note below are settled: the listing carries `safetensors.totalFileSize`, and `gguf.totalFileSize` is not used (#250). 2026-12-22: Known limit of B-015-T02 (review of #250): the listing's total can leave out companion files. RedHatAI/Qwen3.6-35B-A3B-NVFP4 shows 22.5 GB for 25.0 GB of weight files, because model_mtp.safetensors (1.7 GB) and model_visual.safetensors (0.9 GB) are not in it (read file by file on 2026-12-22). The gap is too small for the lower limit to catch. 2026-12-22: B-015-T02 implemented (#250). Checked with the new parser on eight live listings read without a token on 2026-12-22: of 164 rows with safetensors, 116 packed or named rows take the listing's file size, 48 plain rows keep the Q4 estimate, none reads unknown. In four repositories read file by file, the listing's total was one set of files, also where the repository holds a second one, so the size-unknown rule for two sets is a guard no live row has needed. A native FP8 model now reads its real size too. 2026-12-22: Correction to the B-015-T01 note of 2026-12-21 (#242): the list request already returns `safetensors.totalFileSize`, so a pre-quantized build on its format list does get an exact size (92 to 98 of 100 rows on live listings, review of #242). Still wrong, unchanged by #242: packed formats outside that list. Next: B-015-T02. 2026-12-21: recorded from F-040-T03. Next: B-015-T01. 2026-12-21: B-015-T01 implemented on branch queue/q1-b225 (failing-test commit e2b41ba, then the fix; not pushed by the agent, NERV pushes). Rules in `parseHuggingFaceModels` and docs/PROTOCOL.md. Still open: the live rerun (needs network, not run in a job) and two assumptions it must check: where the listing carries `totalFileSize` (read from the top level, else `safetensors`/`gguf`; the list request does not ask for it yet, so pre-quantized rows read "size unknown" until it does) and the "under a quarter of the name's count" threshold for GGUF repos. `npm run format:check` and `check:fast` could not run here (no node_modules). PR / evidence: Recorded in [#229](https://github.com/voidbrain/gauntlet-protocol/pull/229)

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-21 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### B-017

**`gauntlet scout` says a model fits without counting its context memory**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-23: #253 merged on green CI.

| | |
|---|---|
| **Issue** | The fit rule is the weights' size against 70 % of the machine's memory (maxMemoryFraction in src/scout.ts). The memory a model needs for its context is not counted, and neither is the machine's other load: a 27 GB model "fits" a 36 GiB Mac, which leaves about 11.6 GB for the context, the system and every other program. |
| **Reproduce** | Read the scout's fitsMachines for a 27 GB build on a 36 GiB machine profile: the budget is 25.2 GiB (27.1 GB), so it fits. |
| **Check** | The scout counts an estimate of the context memory for a stated context length beside the weights, says what it assumed, and a build that fits only without its context is not offered as fitting. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-23: #253 merged on green CI. 2026-12-22 ([#253](https://github.com/voidbrain/gauntlet-protocol/pull/253)): B-017-T01 implemented. The queue job left only the failing test; the fix was added on its branch. The 27 GB build no longer fits 36 GiB: 25.1 GiB of weights leave 0.05 GiB of the budget. Next: close B-017-T01 after the merge. 2026-12-22: opened; first step B-017-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### B-018

**README lists every pack and names no outdated version**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-23: #257 merged on green CI.

| | |
|---|---|
| **Issue** | README.md opens with version 0.11.0 (package.json: 0.13.0) and project-harness 4.8.0, calls six packs 1.0.0 although two are 2.1.0, gives cad-3d 10 cases (it has 18), and misses the aero-design and search-memory packs. docs/areas.json describes finished packs as to come and names an archived roadmap. |
| **Reproduce** | Read README.md beside the code, npm and the step records on origin/main (2026-12-23); compare with docs/test-index.md and examples/*.json. |
| **Check** | README links CHANGELOG.md, the pack index and .harness.json instead of numbers and describes every pack in docs/test-index.md; the packs scope in docs/areas.json matches, words only. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-23: #257 merged on green CI. 2026-12-22: opened; first step B-018-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### F-090

**Reconcile 🦺 Harness 14.9.0 to 14.13.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-23: #256 and #258 merged on green CI, check-harness --strict matched.

| | |
|---|---|
| **Issue** | 🦺 Harness 14.13.0 is out: a safer lander and sweep, claims recovered before they expire, records-only PRs that skip the heavy CI steps. Gauntlet is on 14.9.0. |
| **Reproduce** | npm run check:freshness lists the template files changed since v14.9.0. |
| **Check** | check-harness --strict matches v14.13.0: every copied file byte-identical with the tag, adapted files carry the template diff with every project line kept; checks and CI green. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-23: #256 and #258 merged on green CI, check-harness --strict matched. 2026-12-22: opened; first step F-090-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

### F-089

**A PR that changes only records skips the heavy CI steps**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-23: records-only CI run 51282907474 (#259) skipped the heavy steps with every check name reported; code PR #256 ran them all.

| | |
|---|---|
| **Issue** | CI runs every step on every PR (1.4 min, 1 job, median of eight runs on 2026-12-22), also when only records changed: the verification planner is off here. Owner 2026-12-22 in chat, about running only the tests a change needs: "shouldnt have been already ??", then "on on all". |
| **Reproduce** | Open a PR that changes only docs/work/**: every test step runs. |
| **Check** | A records-only PR skips the heavy steps, says so in the job summary and still reports every check under its own name; any other change, a train, a push to main and a failed plan run everything. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-23: records-only CI run 51282907474 (#259) skipped the heavy steps with every check name reported; code PR #256 ran them all. 2026-12-22: opened; first step F-089-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-22 |
| Verification | Pending |
| Reviewed | 2026-12-22 |

</details>

---

<a id="archive-week-2026-12-28"></a>
## Closed 2026-12-30

### B-020

**A night run repeats cases the plan left out as already run**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: every step read on main and closed. Test: test/night-join.test.ts. B-020-T01: test/night-join.test.ts:388 runs plan, night-run, report and ledger through the real command, run by this reader on 2026-12-30 at d5514925: green.

| | |
|---|---|
| **Issue** | night-plan picks and times only the cases the ledger lacks, but night-run starts `gauntlet run` without `--pending`, so the whole pack runs again. The plan for 2026-12-22 had 8 and 12 pending cad-3d cases for two models; the run would have done 18 each, 36 instead of 20. The time estimate is short by the same amount, so the end-time guard is wrong too. |
| **Reproduce** | Compare `pendingCases` and `estimate.cases` of a stage in a night plan with the arguments bin/gauntlet.mjs gives its child in night-run: no `--pending` and no `--ledger`. |
| **Check** | night-run executes exactly the cases its plan names; the others are `not-run` / `skipped-current`, as in `run --pending`; the report still validates for the ledger, and the ledger is only read. A test covers plan, runner and report together. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: every step read on main and closed. Test: test/night-join.test.ts. B-020-T01: test/night-join.test.ts:388 runs plan, night-run, report and ledger through the real command, run by this reader on 2026-12-30 at d5514925: green. 2026-12-23: opened; first step B-020-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### B-023

**An image file is read whole before its size limit is checked**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: every step read on main and closed. Test: test/vision-cases.test.ts. B-023-T01: test/vision-cases.test.ts:283 (refused from its size, before it is read or hashed) and :304 (the reason), green in main run 52661806440 (d5514925).

| | |
|---|---|
| **Issue** | imageMessages (src/runtimes.ts) reads the whole file into memory and hashes it, and only then checks the limit of 512 KiB. The result is right, an error and no model call, but a very large file named by a pack takes the memory of its size first. Until F-091-T01 (PR #264) only this package's own pictures could be named; after it a project's pack names its own files, so the case becomes possible. |
| **Reproduce** | Probe of the audit of 2026-12-28 (finding G1) on df6fd0ec (PR #264): an empty-content file of 1.5 GB named as a pack's image gives Image hash mismatch after 0.8 s and 1.5 GB of memory. The order is the same on 5c646a3. |
| **Check** | A file above 512 KiB is refused from its size, before it is read, with the reason Image is not a bounded PNG; a failing test first; the other refusals keep their reasons |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: every step read on main and closed. Test: test/vision-cases.test.ts. B-023-T01: test/vision-cases.test.ts:283 (refused from its size, before it is read or hashed) and :304 (the reason), green in main run 52661806440 (d5514925). 2026-12-28: opened; first step B-023-T01. 2026-12-28: B-023-T01 implemented on the job branch coding/job-b-023-t01-1591d072: imageMessages looks at the file's size first and refuses one above 512 KiB as Image is not a bounded PNG before reading or hashing it; test first in its own commit. 0 h remain. Review of #266 the same day: the test's file cannot be read, so it also fails when the file is read before its size is looked at.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

### B-024

**Reading an Ollama model page takes time that grows with the square of its links**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: every step read on main and closed. Test: test/scout.test.ts. B-024-T01: test/scout.test.ts:1113 (a page of 2 MiB within 0.5 s), green in main run 52661806440 (d5514925).

| | |
|---|---|
| **Issue** | parseOllamaModelHtml (src/scout.ts) compares every tag with every other tag to leave out builds of the same model. The comment above ollamaTagSizes says that a hostile page stays linear (B-011), and that is true of the link pass, not of this comparison. A real page has some tens of tags; only a broken or hostile answer within the 2 MiB limit is slow, and the time limit of a request does not cover it. |
| **Reproduce** | Probe of the audit of 2026-12-28 (finding G2) on 5c646a3: pages with 2,000, 10,000 and 40,000 different tags (0.07, 0.36 and 1.5 MB) take 0.03, 0.6 and 8.9 s. |
| **Check** | A page of 2 MiB is read within 0.5 s and gives the same tags as before on the fixture page; a failing test first |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: every step read on main and closed. Test: test/scout.test.ts. B-024-T01: test/scout.test.ts:1113 (a page of 2 MiB within 0.5 s), green in main run 52661806440 (d5514925). 2026-12-28: opened; first step B-024-T01. 2026-12-28: B-024-T01 implemented on branch coding/b-024-t01-41083eb3: a failing test first (40,000 tags in 2 MiB took 10 s), then parseOllamaModelHtml checks each tag's dash prefixes against a map and counts sizes once, so the same page reads in about 0.1 s with the same tags. 0 h remain. Nothing is left to check.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

### F-093

**One timed-out case no longer costs the rest of a pack**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: every step read on main and closed. F-093-T02: test/token-totals.test.ts:245-420 and test/night-join.test.ts:516-604, run by this reader on 2026-12-30 at d5514925: green; docs/PROTOCOL.md:50 states the rule and names the owner's decision of 2026-12-23.

| | |
|---|---|
| **Issue** | When one model case ends in an error (time limit, cut-off reply), every later model case of that run is not run, because the tokens it used are unknown (B-007-T03, kept as intended on 2026-12-06). On 2026-11-27 this lost 9 cad-3d cases after one cut-off reply and, in two more packs, 5 cases each after a slow first case (the time limits were raised since). B-007 named the alternative and left it to the owner: count the failed case at the most it could have used and go on. |
| **Reproduce** | docs/PROTOCOL.md, "Inputs and execution": `Prior model execution has unverified consumption`; src/index.ts, `known = false`. |
| **Check** | The owner's choice is recorded. If it is to go on: the failed case is charged its full reserved reply, the token ceiling still holds, a changed model or runtime still stops the run, and the report stays incomplete with unknown usage, so it can qualify nothing. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: every step read on main and closed. F-093-T02: test/token-totals.test.ts:245-420 and test/night-join.test.ts:516-604, run by this reader on 2026-12-30 at d5514925: green; docs/PROTOCOL.md:50 states the rule and names the owner's decision of 2026-12-23. 2026-12-23: opened; first step F-093-T01. 2026-12-23: Owner decision, 2026-12-23, in chat, passed on by the coordinator, quoting the recommendation: "I recommend going on with the rest. ok". That is B: after one timed-out case the run goes on, the case counts as failed at its full reserved reply, the token ceiling holds and the incomplete report cannot qualify a model. It replaces the B-007-T03 decision of 2026-12-06 (keep the cascade) for direct model calls. As the option said, cases run by an adapter keep the old rule until their adapter proves the same limit, so the cad-3d pack, which runs through one, gains nothing yet.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### B-021

**The project pack guide names a tag form and a waiting feature that are out of date**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: Read against the Check on 2026-12-30: #260 and #261 merged on green CI: the guide has the tag form, the tools check and a pin that has it. No test: the fault was in the words of a page, which no test reads.

| | |
|---|---|
| **Issue** | docs/guides/project-packs.md tells a project to tag `v0.1.0`, while NERV, the consumer, accepts only a tag naming the pack and its version (`grover-v1-1.3.0`, nerv:F-120-T11). It says `validate --tools` comes once F-033 lands; F-033 landed on 2026-12-14 and is in 0.12.0. Its example pins 0.11.1, which lacks it. On 2026-12-23 none of five project packs is checked with `--tools`. |
| **Reproduce** | Read sections 1, 4 and 6 of the guide. |
| **Check** | The guide shows the `<pack id>-<pack version>` tag, gives `--tools` as available from 0.12.0 with how to make the snapshot, and its pin example is a release that has it. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: Read against the Check on 2026-12-30: #260 and #261 merged on green CI: the guide has the tag form, the tools check and a pin that has it. No test: the fault was in the words of a page, which no test reads. 2026-12-23: opened; first step B-021-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### F-092

**Agents read one section of PROTOCOL.md, not the whole page**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: Read against the Check on 2026-12-30: #260 and #261 merged on green CI: PROTOCOL.md opens with its sections and the area note says to read the one concerned.

| | |
|---|---|
| **Issue** | docs/PROTOCOL.md is 58,000 characters, about 14,500 tokens: five times what AGENTS.md costs, and 49 commits touched it between 2026-11-22 and 2026-12-23. It has 26 headings but no list of them, and no rule says to read only the section a change needs. |
| **Reproduce** | wc -c docs/PROTOCOL.md; docs/agents/areas.md names no way to read it. |
| **Check** | The page opens with a list of its sections; the Protocol area note says to read the list and the section concerned. No contract text is removed and every anchor stays valid. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: Read against the Check on 2026-12-30: #260 and #261 merged on green CI: PROTOCOL.md opens with its sections and the area note says to read the one concerned. 2026-12-23: opened; first step F-092-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-23 |
| Verification | Pending |
| Reviewed | 2026-12-23 |

</details>

---

### F-095

**Owner: the merge settings of main, as in the other projects**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P2 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: Read against the Check on 2026-12-30: the owner chose A on 2026-12-29 (noted in the record); the settings were read on GitHub on 2026-12-30.

| | |
|---|---|
| **Issue** | The repository settings of main differ from most of the sibling projects: GitHub shows no rule and no required check for it (audit of 2026-12-28, finding G3). So the check that must pass before a merge holds here by the working rules alone. Settings are the owner's to change. |
| **Reproduce** | gh api repos/voidbrain/gauntlet-protocol/rules/branches/main gives an empty list |
| **Check** | The owner has chosen, and the choice is noted here: - A, recommended: as in the sibling projects. A merge to main needs a pull request and a passed CI check, also for admins; main cannot be deleted or rewritten. The landing queue already works that way there. - B: leave it as it is; the working rules in AGENTS.md alone hold the check. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: Read against the Check on 2026-12-30: the owner chose A on 2026-12-29 (noted in the record); the settings were read on GitHub on 2026-12-30. 2026-12-28: opened; first step F-095-T01. 2026-12-30: the owner chose A on 2026-12-29 ("b y", to the question whether main gets the settings of the sibling projects): a pull request and a passed `validate` check, also for admins; no forced push and no deletion. Set and read back on GitHub on 2026-12-30.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

### F-094

**Reconcile Harness 14.16.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-30: Harness 18.0.1 is past 14.16.0, the skills review of 2026-12-29 is written, check:freshness names neither, main CI is green on 5e6a7d6.

| | |
|---|---|
| **Issue** | check:freshness on 2026-12-28: the project is on Harness 14.14.0, the template on 14.16.0; it lists the copied files to take over and AGENTS.md to reconcile by hand. The skills review is also past its interval (2026-11-24, limit 30 days). |
| **Reproduce** | npm run check:freshness |
| **Check** | check:freshness names no harness release and no review that is due; CI passes |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-30: Harness 18.0.1 is past 14.16.0, the skills review of 2026-12-29 is written, check:freshness names neither, main CI is green on 5e6a7d6. 2026-12-28: opened; first step F-094-T01.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-28 |
| Verification | Pending |
| Reviewed | 2026-12-28 |

</details>

---

## Closed 2026-12-31

### F-096

**This project follows the harness: releases 18.4.0 to 18.6.0**

| Signal | Priority | Status | Effort |
|:---:|---|---|---|
| 🔵 | ◻️ P3 | Closed | 🟢 Small |

💻 **→ Human action required: No**<br />Closed 2026-12-31: both steps are closed: .harness.json names 18.6.0, each of the 109 copied files is the one of that release, and the checks pass in CI (runs 52926918880 and 52928558780).

| | |
|---|---|
| **Issue** | The project is on harness 18.3.0; 18.5.0 is out. The record of the releases before, F-090, is closed. |
| **Reproduce** | Read the version in .harness.json. |
| **Check** | .harness.json names 18.5.0, every copied file is the one of that release, and the checks pass here and in CI. |

<details>
<summary>Next action, estimates and evidence</summary>

**Next action / closure evidence:** Closed 2026-12-31: both steps are closed: .harness.json names 18.6.0, each of the 109 copied files is the one of that release, and the checks pass in CI (runs 52926918880 and 52928558780). 2026-12-31: opened; first step F-096-T01. 2026-12-31: 2026-12-31: harness 18.6.0 is out; step F-096-T02 brings it.

**Estimates:** No remaining effort.

| Field | Value |
|---|---|
| PR / evidence | — |
| Components | — |
| Decisions | — |
| Opened | 2026-12-31 |
| Verification | Pending |
| Reviewed | 2026-12-31 |

</details>

---

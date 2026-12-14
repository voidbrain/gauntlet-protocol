# Threat map

Gauntlet Protocol runs candidate models and agents against evaluation packs and grades what they return. It has no hosted service. The exposed surface is model output, pack and task input, the trusted runner or adapter a consumer registers, and the container that runs untrusted candidate code.

Each row below is one applicable risk from the OWASP Top 10 for Agentic Applications or for LLM Applications. The last column is the test that proves the control or, for a gap, the open record that owns the fix. `npm run check:threat-map` (part of `check:fast` and CI) fails on a row with neither, on a cited test file that does not exist and on a gap whose record is closed. No secret value or personal data belongs on this page.

Scope note: a process group is supervision, not a security sandbox; trusted runner registration does not qualify an arbitrary model or authorize production execution (AGENTS.md, "Known pitfalls").

| Risk | What reaches the model, a tool or a key | Control | Evidence |
|---|---|---|---|
| Prompt injection (LLM01) and agent goal hijack | Pack prompts and task text go to the model; its replies come back and are graded | Grading is independent of the reply: the grader compares against the expected answer, and a pass flag in the reply is rejected | `test/protocol.test.ts` |
| Sensitive information disclosure (LLM02) | A failed final reply can hold private text; capture is opt-in | Captures stay private, are byte-capped, never overwrite existing files or links, and need Git to authorise a path inside a checkout | `test/failures.test.ts` |
| Supply chain (LLM03) and agentic supply chain | Production dependencies and the container images that run candidates | A licence allow-list check on production dependencies; the OpenSCAD image is pinned by digest | `test/check-licences.test.ts`, `test/cad-3d.test.ts` |
| Data and model poisoning (LLM04) | Holdout and regression splits decide qualification | Identical fixtures cannot create holdout coverage; evidence is bound to its case | `test/protocol.test.ts` |
| Improper output handling (LLM05) | Model replies, forged summaries, STL files and candidate code reach graders and containers | Contracts are strict (unknown fields, unsafe endpoints and command injection are rejected); forged or empty STL output and unsafe file directives are refused | `test/cad-3d.test.ts` |
| Excessive agency and tool misuse (LLM06, agentic tool misuse) | Candidate code runs commands and writes files | The container denies network, host files and writes outside the workspace, and runs as a non-root user | `test/coding-runner.test.ts` |
| Identity and privilege abuse, credentials | Provider endpoints and any key a consumer passes to its runner | A subprocess runner receives only PATH, HOME and TMPDIR from the host environment; no key is stored in the repository or in evidence | `test/protocol.test.ts` |
| Unexpected code execution (agentic) | A trusted subprocess adapter runs outside the container path | Timeouts and cancellation end the run, and a leftover process cannot keep writing to the workspace; the adapter itself is not a sandbox, so a runner other than the container one has no isolation: an accepted risk (owner decision 2026-12-14, archived in docs/archive/backlog-2026.md; docs/PROTOCOL.md, trusted runners) | `test/protocol.test.ts` |
| System prompt leakage (LLM07) | Pack prompts are public by design; the library keeps no secret system prompt | Nothing secret is placed in a prompt; private model replies stay in opt-in captures | `test/failures.test.ts` |
| Vector and embedding weaknesses (LLM08) | Not applicable: the library has no retrieval store, only supplied sources in packs | Not applicable | `test/packs.test.ts` |
| Misinformation and overreliance (LLM09) | A passing score is read as proof of capability | Insufficient budget is not-run, never a zero-cost success; quantization and remote identity fail closed | `test/protocol.test.ts` |
| Unbounded consumption (LLM10) | Candidate runs spend time, memory, CPU and tokens | Budgets, timeouts, a memory limit and a CPU limit; a timed-out case leaves no container | `test/coding-runner.test.ts` |
| Rogue agents and cascading failures (agentic) | A multi-step runner or a night run chains many cases | Errors and timeouts stay errors and are not scored as wrong answers; duplicate results are rejected | `test/night-runner.test.ts` |

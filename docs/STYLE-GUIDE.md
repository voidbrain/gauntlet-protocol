# Writing and CLI style

Gauntlet Protocol uses concise plain English. Report observations and explicit limits; distinguish failed, error, not-run and unknown. CLI output is machine-readable JSON except concise validation/errors. Never print prompts, provider responses, secrets or personal host paths in evidence. There is no visual UI or colour-token system in this release.

Opted-in private failure sidecars are separate artifacts, not public report fields. Their explicit local inspector may display untrusted final response text; public reports retain only identities, hashes, grades and the diagnostic-enabled marker. Follow [failure-capture limits](FAILURES.md); exclude prompts, expected answers and separate hidden-reasoning fields.

## Errors in code

- A program says what it could not do. Never catch an error and drop it: answer it (show it, return it, throw it on) or leave a comment beside it that says why nothing is done. `check:rules` refuses a new one in JavaScript and TypeScript and counts those that stand; the list only gets shorter.
- A list that was cut says so, with the number that is left ("… and 5 more"): a part is never shown as the whole. Cut with `cut` and `cutLine` from `tools/cut-lists.mjs`, and point `cutListProblems` at each of the project's own lists in a test.

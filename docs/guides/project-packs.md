# Writing a project domain pack

Each project owns its domain evaluation pack; Gauntlet stays domain-agnostic and provides the schema, validation, bounded execution and grading contracts. Use this guide to add a pack to a project repository so CI validates it and a consumer runner (for example NERV) can execute it against local models.

## 1. Pin `@voidbrain/gauntlet-protocol`

Install `@voidbrain/gauntlet-protocol` as a pinned `devDependency` in the project's `package.json`:

```json
{
  "devDependencies": {
    "@voidbrain/gauntlet-protocol": "0.13.0"
  }
}
```

Use an exact released version (or a tagged GitHub release) rather than a floating range or branch so validation and grading results stay reproducible across runs. Move the pin deliberately when adopting new graders or validation flags.

## 2. File layout, splits and invented data

Keep the pack at:

```text
evals/gauntlet/<project>-v1.json
```

Bump the suffix (`-v2.json`) and the pack `"version"` when breaking case semantics or output contracts.

- **Splits:** include both `"split": "regression"` and `"split": "holdout"` cases for the capabilities the project cares about. Public holdouts committed in an open repository are contamination-exposed examples, not unseen holdouts; state that explicitly in the pack or project docs.
- **Invented data only:** every prompt, fixture, entity name, identifier, schedule or parameter must be neutral and invented. Never commit personal data, real locations/addresses tied to a person, private user stores, secrets or tokens.
- **Images:** a case can ask about the project's own pictures, kept beside the pack, for example `evals/gauntlet/<project>-v1/images/label.png`, named in the case as `<project>-v1/images/label.png` with its sha256 ([PROTOCOL](../PROTOCOL.md#json-match-grading), "A user message may carry `images`"). This needs the first release after 0.13.0.
- **Keep domain contracts local:** expected tool calls, schemas and domain graders stay in the owning project; do not push project-specific semantics into Gauntlet.

## 3. Languages

Project packs include **Italian phrasings alongside English** (owner decision 2026-11-26):

- **Every capability in both languages:** for each capability the pack covers, include Italian and English user requests — for example:
  - `"accendi la luce"`
  - `"aggiungi Rocca Calascio al trip di agosto"`
  - `"carica le batterie 7 e 8 blu"`
- **Language-independent tool calls:** expected tool names and structured argument keys/values stay identical in Italian and English cases. Only the user phrasing (and any free-text reply) varies by language.
- **Free text and grading:** `exact-json-v1` checks strict deep equality and will fail acceptable free-text replies (including Italian phrasing and accents) or order-insensitive arrays. Where a case allows free-text fields, numeric tolerance or unordered arrays, use the `json-match` grader rather than pinning one rigid wording ([PROTOCOL](../PROTOCOL.md), "JSON match grading"). Example: `azione` must match, `tags` may come in any order, `risposta` (free Italian text) is not graded, and `ore` may be 1.5 to 2.5:

  ```json
  "expected": {
    "kind": "json-match",
    "value": {
      "expected": { "azione": "attendi", "risposta": "", "tags": ["rosso", "blu"], "ore": 2 },
      "ignore": ["risposta"],
      "unordered": ["tags"],
      "numbers": { "ore": { "min": 1.5, "max": 2.5 } }
    }
  }
  ```

## 4. Validate in CI

Run `gauntlet validate` in the project's CI workflow so malformed cases fail before merge:

```bash
npx gauntlet validate --pack=evals/gauntlet/<project>-v1.json
```

`validate` checks the pack schema locally without contacting any model or downloading weights.

From 0.12.0, also validate the pack against a committed snapshot of the server's tools, so a renamed tool or a removed argument fails CI instead of silently going stale:

```bash
npx gauntlet validate --pack=evals/gauntlet/<project>-v1.json --tools=evals/gauntlet/tools.json
```

The snapshot is the server's answer to the MCP request `tools/list`: `{"tools": [{"name", "inputSchema"}]}` or the bare array. Save it with any MCP client, for example:

```bash
npx @modelcontextprotocol/inspector --cli <server command> --method tools/list > evals/gauntlet/tools.json
```

Make it again in the change that renames a tool or changes its arguments. What is and is not checked: [PROTOCOL](../PROTOCOL.md#stale-tool-references-gauntlet-validate---tools).

## 5. Record skips

If a project intentionally skips a capability, a split, or a domain pack altogether (for example a library with no model-facing tools), record the skip and its reason explicitly in the project's backlog or shared-asset record rather than leaving an empty file or omitting it silently.

## 6. Tagging and running from a consumer

When the pack is ready or updated, tag the project repository `<pack id>-<pack version>`, for example `grover-v1-1.3.0`. The tag names the pack, not a release of the project, so each pack version can be pinned on its own.

A consumer runner (such as NERV) consumes the pack by pinning or checking out the project's tag, reading `evals/gauntlet/<project>-v1.json`, and running it explicitly with its own local model profile, limits and private output path:

```bash
npx gauntlet run \
  --pack=evals/gauntlet/<project>-v1.json \
  --profile=<consumer-profile.json> \
  --limits=<consumer-limits.json> \
  --execute --allow-models --fresh \
  --out=<private-results-dir>/<project>-run.json
```

Evaluation runs and failure captures stay outside the project repository; never commit private run outputs back to Git.

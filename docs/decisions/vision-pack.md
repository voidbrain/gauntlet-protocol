# Image-understanding pack (vision-v1): design

F-035-T01, 2026-12-14. How a case carries an image, how each answer kind is graded and where the fixtures come from. The later steps build on this page: graders (F-035-T02), fixtures (F-035-T03), cases (F-035-T04), pack and runner (F-035-T05), the run on gemma4:12b (F-035-T06) and the release (F-035-T07).

**Why.** Owner decision 2026-11-26 in chat (relayed by the coordinator): "undo the F-143 dependency, park F-142 with its possible uses, and open the Gauntlet pack record". nerv:F-142 (vision in chat, parked) waits on this pack to qualify a local vision model. Under coordinator:F-016's shared-asset rule Gauntlet owns general packs and a consumer keeps its own cases: this pack holds only invented, general images and questions, and nerv adds its own cases in its own repository. The owner uses NERV in Italian, so every question has an Italian and an English form.

## The image field

A user message may carry `images`, a list of at most 4 entries:

```json
{
  "role": "user",
  "content": "How many red circles are in the image? Reply with JSON {\"count\": <integer>}.",
  "images": [{ "path": "vision-v1/images/count-circles-01.png", "sha256": "<64 hex>" }]
}
```

- `path` is relative to the pack file and stays below its folder, so a project's own pack carries its own images (F-091; until then only `examples/vision-v1/images/` was allowed). An absolute path or `..` is a validation error; a link is refused when the file is read, before the case's model call.
- `sha256` is the hash of the file's bytes. The runner reads the file, checks the hash before any model call and refuses the case with `error` (`Image hash mismatch`), never a `failed`, when it differs or the file is missing.
- Only PNG, at most 1024 x 1024 pixels and 512 KiB per file; the runner checks the signature and size before sending.
- Ollama `/api/chat` receives the bytes in the message's `images` list (base64), as Ollama documents for vision models. An OpenAI-compatible runtime receives a content array with an `image_url` part holding a `data:image/png;base64,...` URL. A runtime that rejects images (HTTP 400 or 501) gives `error` named `Runtime does not support images`, like a runtime without tool calling (PROTOCOL, "Native tool calling"); it is not counted as a failure of the model.
- Only a local model that accepts images is in scope. No cloud model, no download in CI: CI runs the graders on fixtures and a fake runtime.

### Fixture-hash identity

The case's `fixtureHash` stays `hash(messages)`, and each message holds the image's `sha256`, not its bytes: the identity is the image bytes plus the prompt. Redrawing an image with different bytes changes its `sha256`, so the case hash and the fixture hash change and old evidence is not reused. The image bytes join no report; reports name the path and hash only.

## Answer kinds

Each case uses exactly one kind. All are deterministic: no model judges another model here (the F-021 judge stays in the image-generation pack, where no reference answer exists).

| Kind | Used for | Rule |
|---|---|---|
| `text` (exists) | A single word or number: a colour name, a count when the case asks for a bare number | Exact after trim. Prefer `json-match` when the answer word changes with the language |
| `json-match` (exists, F-032) | Counts, colours, positions, a chart value | The prompt names the keys and allowed values (the B-006 lesson: never grade keys the prompt does not state). Colours are English ids (`red`, `blue`) named in both languages' prompts; a chart value uses a `numbers` rule with a `tolerance` (for example plus or minus 1 on a 0 to 50 axis); lists of objects use `unordered` |
| `ocr` (new, F-035-T02) | Reading printed text | Value `{ "text": "<reference>", "maxEditRatio": <0..0.5> }`. Both texts are normalised: Unicode NFD with marks removed (so `è` equals `e`), lower case, punctuation removed, whitespace collapsed to one space. Pass when the Levenshtein distance divided by the reference's normalised length is at most `maxEditRatio` (default 0.1). An empty reply, or one longer than 4 times the reference, fails. Failure reasons give the ratio, never the reply text |
| `checklist` (new, F-035-T02) | Yes/no questions about the image | Value `{ "items": { "<id>": true | false } }`, at most 10 items. The reply is a JSON object with exactly those ids; each answer, after trim, lower case and accent removal, must be `yes`, `si` (`sì`) or `no`; every item must match. A missing id, an extra id or another word fails and the reason names the id |

The Italian and English cases of one image share its expected value: ids and colour names are English identifiers named in both prompts, and only the prose changes. OCR is the exception: an Italian case reads Italian text (accents included) and an English case reads English text, each from its own image.

## Questions in Italian and English

Each question is written twice, as two cases with the same image and the suffixes `-it` and `-en` (for example `count-circles-regression-it`). The Italian prompt is written in Italian, not machine-translated, and states the reply shape in Italian with the same keys. Each pair sits in the same split, regression or holdout, so a model is never trained on one language's form of a holdout question. Holdouts are public and therefore contamination-exposed, as for every pack (owner decision H1).

Planned questions (F-035-T04): count shapes of one colour; the colour of a named shape; read a short printed line (OCR); a yes/no checklist of 3 to 5 facts; read one bar's value from a simple bar chart (json-match with tolerance).

## Fixtures

- Drawn by code: a script `examples/vision-v1/draw.mjs` (F-035-T03) draws every image from flat shapes and a block font. Its PNG encoder is its own (palette colours, Up filter, fixed-Huffman deflate) rather than Node's `zlib`, whose compressed bytes may change between Node versions (local Node 26, CI Node 24), so every run on every version gives the same bytes. It writes `examples/vision-v1/images.json` with each image's `sha256`, size and what it shows; `test/vision-fixtures.test.ts` redraws twice and compares with the committed files and their `sha256`. Printed text uses the block font scaled up, with the Italian accented letters the cases need (`à è é ì ò ù`).
- Openly licensed images are allowed only with the licence, author and source URL in `examples/vision-v1/images/SOURCES.json` beside them, with EXIF stripped; none is planned for the first version.
- Never an image generated by Qwen or any other model, never a personal photo, never a photo from a real device.

## Model and runs

Candidate: `gemma4:12b` on Ollama, local and image-capable (`ollama show`; already installed, ID `6114515d63c1`, see [image generation](image-generation.md)). Real model calls happen only on an explicit run request (F-035-T06); the steps up to F-035-T05 call no model.

## Links

- nerv:F-142 waits on this pack (parked until the owner picks a use).
- coordinator:F-016, shared-asset rule: Gauntlet owns general packs; a consumer keeps its own cases.
- [F-032](../work/records/F-032.md): `json-match`.
- [B-006](../work/records/B-006.md): prompts must name the keys they grade.

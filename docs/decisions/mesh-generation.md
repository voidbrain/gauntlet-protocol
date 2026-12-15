# Mesh generation: owner decision (F-038-T01)

Proposal for the owner, drafted 2026-12-02 (`F-038-T01`). The `mesh-generation-v1` pack needs a local image-to-3D (and chained text-to-image → image-to-3D) runner and a deterministic + vision grader for web/game assets (avatars, props) and printable organic shapes (for example a drone canopy).

Owner request 2026-11-28 in the consumer session (`𖣂 nerv` chat): *"image to 3d, text to 3d … 3d avatar for web / gaming"*. `𖣂 nerv` is the first consumer; Gauntlet holds no consumer-specific state. Cloud services (such as Hunyuan3D 3.0 API or Meshy) are out of scope for a local pack.

**Status: decided 2026-12-15 (`F-038-T01`, closed).** The owner chose generator **TRELLIS.2**, runtime **A** (TRELLIS.2 through the local ComfyUI on loopback) and grader **D+V** as proposed (𖣂 NERV chat answering the #148 draft; then "a" = runtime A (ComfyUI) is final, PR #209). Options B and C are not taken. `F-038-T02` installs TRELLIS.2 in the existing ComfyUI and records its workflow, time per mesh and peak memory; `F-038-T03` builds the runner and grader.

## 1. Local runtimes and generators on Apple M3 Pro (36 GiB unified memory)

Both leading open-weight image-to-3D families were originally written for NVIDIA CUDA (`nvdiffrast`, custom CUDA sparse convolutions / rasterizers, Flash Attention), so running them locally on Apple Silicon (PyTorch MPS) relies on community MPS ports or ComfyUI wrappers with `PYTORCH_ENABLE_MPS_FALLBACK=1`.

| Option | Generator & runtime | Apple Silicon (MPS) fit on 36 GiB | Peak memory & disk (estimates, not measured) | Licence | Trade-offs |
|---|---|---|---|---|---|
| **A. TRELLIS.2 (4B) via ComfyUI (`ComfyUI-TrellisMac` / `trellis-mac` MPS backend)** *(recommended)* | `microsoft/TRELLIS.2-4B` wrapped in the existing local loopback ComfyUI (`127.0.0.1:8188`) with pure-PyTorch/Metal sparse replacements | Runs locally on MPS at `512³` (and `1024³` cascade with swap headroom) when Ollama is unloaded | ~21–24 GB unified memory peak; ~16–20 GB disk for weights + deps | **MIT License** (permissive, commercial & EU OK); Hugging Face weights are gated (one-time click-through acceptance) | Reuses the F-021 ComfyUI loopback transport, `/free` unload lifecycle, and phased memory discipline; outputs textured GLB directly; avoids CUDA-only `nvdiffrast` crash via MPS port. |
| **B. TRELLIS.2 (4B) standalone (`trellis-mac` CLI / local HTTP)** | Separate Python venv running `trellis-mac` directly on PyTorch MPS | Same ~21–24 GB memory profile as Option A | ~21–24 GB peak; ~16–20 GB disk | MIT License (gated HF checkpoint) | Simpler Python dependency tree than ComfyUI custom nodes, but introduces a second local runtime alongside ComfyUI and cannot reuse F-021's ComfyUI workflow/queue API for text-to-3D chaining. |
| **C. Hunyuan3D 2.1 via ComfyUI or Mac port** | Tencent `Hunyuan3D-2.1` | High MPS friction: shape-only works at low resolution (512), but texture/paint stages frequently hit PyTorch MPS 4 GB single-tensor (`NDArray > 2^32`) limits or fall back to multi-hour CPU execution without CUDA Flash Attention / `custom_rasterizer` | ~16–32 GB shape-only; 36–64+ GB recommended for full textured pipeline | **Tencent Hunyuan 3D Community License** — check exact model-card terms carefully; iterations of Tencent's community licence include EU/UK/KR territorial exclusions | Higher install/runtime risk on M3 Pro 36 GiB and potential EU licence restriction. Not recommended as primary local generator. |

## 2. Memory plan (36 GiB host, runs alone)

Like `F-021` (`docs/decisions/image-generation.md`), a 3D mesh generator (~21–24 GB peak), Qwen Image 2.1 Turbo (~20 GB peak for text-to-3D stage 1), and the vision judge (`gemma4:12b`, ~8 GB) **cannot share RAM simultaneously**:

1. **Pre-check:** Verify Ollama `/api/ps` is empty (or unload via `keep_alive: 0` when `--unload-ollama` is passed). Never run alongside coding/LLM stages (`night-plan` serializes `comfyui` and `ollama`).
2. **Text-to-3D phase 1 (only for text-to-3D cases):** Generate the neutral input PNG with F-021's ComfyUI workflow (Qwen Image 2.1 Turbo), write image + SHA-256 outside the repo, then `POST /free {"unload_models": true, "free_memory": true}`.
3. **Image-to-3D phase 2:** Run the chosen generator on loopback (`127.0.0.1`) to produce a GLB outside the repo (default `~/gauntlet-mesh-runs`), record seed, workflow/command digest, generator version and GLB SHA-256, then unload/free GPU memory.
4. **Grading phase 3:** Run deterministic GLB checks locally (CPU, negligible memory), render orthographic/front silhouette + multi-view previews, then load `gemma4:12b` once at temperature 0 / seed 0 for the appearance checklist and unload with `keep_alive: 0`.

## 3. Grader architecture (D+V, extending F-021 S+V)

Deterministic gates run first; only meshes that pass all structural gates are sent to the vision judge:

1. **Valid glTF 2.0 / GLB container & texture check:** Binary GLB header (`glTF` magic, version 2, JSON + BIN chunks), valid mesh primitives, and at least one embedded PBR base-colour texture when the case asks for a textured web/game asset.
2. **Triangle count and file-size budget:** Within the case's stated budget (for example `<= 20,000` triangles and `<= 5 MB` GLB for a web/game avatar or prop).
3. **Watertight / closed-manifold check (printable cases only):** Same quantized half-edge balance check used in `examples/cad-3d-v1/grade.mjs` (`F-037-T02`) so printable organic shells (for example a drone canopy) fail immediately if open or non-manifold.
4. **Scale / bounding-box proportions:** After normalising or scaling to the requested target height/span, aspect ratios lie within the case's tolerance.
5. **Silhouette agreement (IoU):** Software-rasterise the generated mesh from the canonical front/input camera view and compute binary silhouette Intersection-over-Union (IoU) against the input reference image's foreground mask (threshold e.g. `>= 0.70`, calibrated on committed pass/fail GLB fixtures).
6. **Appearance judge (reusing F-021 `gemma4:12b`):** Render front + 3/4 + back views to PNG and pass them with the case's fixed yes/no checklist to the pinned `gemma4:12b` judge (`examples/image-generation-v1/judge.json`, temperature 0, seed 0, thinking off).

All CI tests use hand-built committed GLB fixtures (pass, open mesh, over-budget mesh, wrong-silhouette mesh) and a fake loopback runtime/judge; no real generator or weights run in CI.

## 4. Decision (owner, 2026-12-15)

1. **Runtime / generator:** **A**, TRELLIS.2 (4B) through the local ComfyUI (`127.0.0.1:8188`). Owner words: "a" = runtime A (ComfyUI) is final; the open choice B is closed.
2. **Grader:** **D+V** as proposed above, with the budgets and the silhouette threshold set per case and calibrated on the committed fixtures.

`F-038-T02` installs the generator on the Mac and measures real time per mesh and peak memory on one neutral image, and commits the ComfyUI workflow the runner submits; `F-038-T03` builds the runner and the deterministic grader.

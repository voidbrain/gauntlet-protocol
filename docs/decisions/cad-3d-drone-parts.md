# cad-3d: small-drone component cases (F-037-T01)

Design for extending `examples/cad-3d-v1.json` (version `1.0.0` → `1.1.0`) with eight small-drone component OpenSCAD tasks whose functional fit depends on exact mounting patterns, hole diameters, tilt angles, strap slots, watertight geometry and printable wall thickness.

Owner request 2026-11-28 in the consumer session (`𖣂 nerv` chat): *"3d print components for drones"*. `𖣂 nerv` runs Gauntlet packs and is the first consumer; Gauntlet holds no consumer-specific state.

## What the existing grader measures and what is added

| Check | `cad-3d` v1.0.0 (`examples/cad-3d-v1/grade.mjs`) | Added in v1.1.0 (`F-037-T02`) |
|---|---|---|
| Outer dimensions | `sizeX`, `sizeY`, `sizeZ` from STL vertex min/max | Kept (`±0.2 mm`, or `±0.25 mm` on trig-derived wedge height) |
| Signed volume | Tetrahedral volume sum (anti-gaming vs solid bounding box) | Kept |
| Watertight solid | Not checked | `closedSolid`: quantized half-edge balance — every directed edge `(u -> v)` must be paired by `(v -> u)` with zero open boundary edges |
| Hole centres and diameters | Not checked | `holes`: horizontal cross-section slices at 25 %, 50 % and 75 % of the hole's Z span (translation-invariant relative to bounding-box `(midX, midY, minZ)`), point-in-polygon void check at the nominal centre, 36-ray radial wall cast and algebraic circle fit checking centre within `±0.2 mm`, diameter within `±0.2 mm` and circularity |
| Strap slots | Not checked | `slots`: cross-section slices at 25 %, 50 % and 75 % of Z span, void check at nominal centre and axis-aligned ray spans measuring slot centre, width and length within `±0.2 mm` |
| Tilt angles | Not checked | `angles`: area-weighted clustering of non-horizontal, non-vertical facet normals (`acos(|n_z|)`) verifying a tilted deck of at least `minArea` mm² at `targetDeg ± 1.0°` |
| Minimum wall thickness | Not checked | `minWallMm`: opposing-face inward-normal raycast (`dot(n_i, n_j) < -0.7`) across non-sliver faces (`area >= 0.5 mm²`) verifying minimum solid thickness |

All four existing v1.0.0 tasks (`spacer-cylinder-regression`, `l-bracket-regression`, `open-tray-holdout`, `flanged-bushing-holdout`) keep only their original four dimension checks (`sizeX`, `sizeY`, `sizeZ`, `volume`) so existing expectations remain unchanged.

## Case list (8 new OpenSCAD tasks)

All eight cases live in `examples/cad-3d-v1/tasks/<id>/`, use `layer: "coding"`, `area: "cad-3d"`, `runner: "cad-3d-reference"`, `requirements: ["coding-sandbox"]`, `capabilities: ["code-generation", "openscad", "cad-3d"]`, `critical: true`, `expensive: false`. Hole and slot coordinates are specified relative to the bounding-box XY centre and bottom Z (`(midX, midY, minZ)`), so both `center = true` and corner-aligned OpenSCAD solutions grade identically.

| Case ID | Split | Lang | Part and key dimensions | Geometric tolerances |
|---|---|---|---|---|
| `fc-stack-plate-305-regression` | regression | EN | 37 × 37 × 3 mm FC mounting plate; 4 × M3 Ø 3.2 mm through-holes on 30.5 × 30.5 mm square (`(±15.25, ±15.25)`) | Outer `±0.2 mm`, vol `4010.5 ± 60 mm³`, holes `±0.2 mm` centre & dia, closed solid, min wall `1.4 mm` |
| `fc-stack-spacer-20-regression` | regression | IT | 27 × 27 × 4 mm FC stack spacer; 4 × M2 Ø 2.2 mm through-holes on 20 × 20 mm square (`(±10, ±10)`) + Ø 8.0 mm centre hole | Outer `±0.2 mm`, vol `2654.1 ± 50 mm³`, holes `±0.2 mm` centre & dia, closed solid, min wall `1.8 mm` |
| `motor-mount-16x16-regression` | regression | EN | 24 × 24 × 3.5 mm brushless motor mount; 4 × M2 Ø 2.2 mm on 16 × 16 mm (`(±8, ±8)`) + Ø 6.0 mm centre shaft hole | Outer `±0.2 mm`, vol `1863.8 ± 40 mm³`, holes `±0.2 mm` centre & dia, closed solid, min wall `2.0 mm` |
| `camera-mount-tilt-25-regression` | regression | IT | 28 × 24 mm FPV camera wedge: 3 mm front height, 25° sloped top deck (14.19 mm rear height), 2 × M2 Ø 2.2 mm holes at `(±10, -6)` | Outer `±0.2 / ±0.25 mm`, vol `5732.2 ± 90 mm³`, holes `±0.2 mm`, tilt `25° ± 1°` (`>= 400 mm²`), closed solid, min wall `2.0 mm` |
| `motor-mount-19x19-holdout` | holdout | IT | 28 × 28 × 4 mm brushless motor mount; 4 × M3 Ø 3.2 mm on 19 × 19 mm (`(±9.5, ±9.5)`) + Ø 8.0 mm centre shaft hole | Outer `±0.2 mm`, vol `2806.3 ± 55 mm³`, holes `±0.2 mm` centre & dia, closed solid, min wall `2.0 mm` |
| `camera-mount-tilt-35-holdout` | holdout | EN | 26 × 22 mm micro-camera wedge: 3 mm front height, 35° sloped top deck (18.40 mm rear height), 2 × M2 Ø 2.2 mm holes at `(±9, -5.5)` | Outer `±0.2 / ±0.25 mm`, vol `6069.6 ± 95 mm³`, holes `±0.2 mm`, tilt `35° ± 1°` (`>= 400 mm²`), closed solid, min wall `2.0 mm` |
| `antenna-tube-holder-holdout` | holdout | IT | 24 × 12 × 3 mm base with 2 × M2 Ø 2.2 mm holes at `(±8, 0)` + centred Ø 8.4 mm collar to Z = 15 mm with Ø 3.4 mm antenna through-bore | Outer `±0.2 mm`, vol `1370.0 ± 35 mm³`, holes `±0.2 mm` centre & dia, closed solid, min wall `1.8 mm` |
| `battery-strap-plate-holdout` | holdout | EN | 44 × 36 × 3 mm top plate with 2 parallel strap slots (`3.5 × 22 mm` at `(±16, 0)`) + 4 × M3 Ø 3.2 mm holes on 20 × 20 mm (`(±10, ±10)`) | Outer `±0.2 mm`, vol `4193.5 ± 65 mm³`, holes & slots `±0.2 mm`, closed solid, min wall `2.0 mm` |

## Fixtures and verification plan

- **Failing-first contract tests (`F-037-T02`):** Committed before grader implementation: a part with a hole shifted 0.5 mm off centre fails, a part with a wrong hole diameter fails, a camera mount at the wrong tilt angle (5° off) fails, an open (non-watertight) mesh fails, and a thin-wall part fails; all eight reference OpenSCAD parts pass.
- **Stand-in executor (`test/fixtures/fake-openscad.mjs`):** Generates genuine watertight ASCII STL meshes (triangulated plates with polygonal circular through-holes, slots, stepped collars and sloped wedges) so fast unit tests exercise the real STL geometry parser and grader rather than mocked boxes.
- **Real model night run (`F-037-T03`) and physical print check (`F-037-T04`):** Separate later steps; no real model calls run in CI or in `F-037-T02`.

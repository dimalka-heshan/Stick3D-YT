# Environment and look-development upgrade — 2026-12-02

The user redirected the reference-informed work toward visible environments, lighting, textures and colors. This implementation extends the existing renderer and Last Light production. Character source and choreography are preserved. The earlier render-lock/versioning/temporal-blur proposal is separate and is not claimed as implemented here.

## Starting state and preservation

The working folder already contained uncommitted skies, procedural materials, world-building, grading, asset and effect changes. A source checkpoint was taken under `../graphics-checkpoints/2026-12-02-start` before this pass. Those changes were preserved and integrated, not attributed wholesale to this pass. Existing exported films remain intact.

The initial TypeScript check and test compilation failed. Evidence is retained in `docs/evidence/graphics-upgrade-baseline-*.log`. Windows resolution confused `WorldBuilder.tsx` with `worldBuilder.ts` and could similarly confuse `ParametricAssets.tsx` with `parametricAssets.ts`. Component modules are now `BuiltWorld.tsx` and `ParametricModels.tsx`; their public component names remain unchanged. A SkyMode type import also pulled TSX into the pure evaluator test build. `skyModel.ts` now owns the type and pure sky parameter evaluator. Story effect authoring now uses the input type, so schema-defaulted seed/wind fields are optional during authoring. The built-world Block forwards its authored scratches field.

An old gesture test assumed exactly 17 definitions; the starting folder already contained 22. It now requires every original named gesture and evaluates all current definitions. No character implementation was changed by this pass.

## Reusable modules and interfaces

| Module | Public interfaces and purpose |
| --- | --- |
| `scenicLayout.ts` | `leafBladeData(segments=12)` returns indexed positions/UVs for a curved midrib leaf. `botanicalPlacement({seed,count,width,depth,corridor,heightAt})` reserves the full plant radius outside the action corridor. |
| `ScenicDetails.tsx` | `BeveledBlock`, `ArchitecturalWindow`, `StripedAwning`, `BotanicalBed`, `LeafCanopy`, `MasonryArch`, `ReadingNook`. Configurable scene details using world units and existing materials. Awning/wind animation uses supplied absolute time. |
| `shadowProjection.ts` | `stableShadowFrame(target,offset,radius,mapSize)` snaps the projection in the light view plane while preserving light direction and longitudinal position. Supports vertical lights. |
| `ProceduralWorld.tsx` | Existing vegetation now uses individual curved leaves, textured bark and instancing. Optional `placements` accepts authored/generated ScatterPoint data so rendered plants consume the tested corridor-safe layout. Existing Terrain/FlowWater/LightShafts APIs remain. |
| `ParametricModels.tsx` | Existing broadleaf DetailedTree uses an instanced LeafCanopy; cedar/snow-pine silhouettes stay conical. Existing public exports remain. |
| `proceduralMaterials.ts` | Validates finite material parameters, bounds recipe values, and caches up to 48 immutable CPU channel sets. Every consumer still owns its Texture objects and disposal; no live global GPU texture cache. Borrowed pixel arrays must not be mutated. |
| `CinemaPost.tsx` | Bloom now extracts HDR highlights at quarter resolution and applies horizontal/vertical Gaussian passes before composition. Replaces the repeated ring taps. Explicit target/material ownership and cleanup; no temporal accumulation. |
| `CinematicLights.tsx` | Uses a separate stabilized key-light target, preserving unsnapped fill/rim targets. Existing rig/target/shadowRadius/shadowSize interfaces remain. |

No new npm or Python dependencies were introduced. No reference-package code was installed or executed. Its non-character techniques informed the design; the package's instructions were not production instructions.

## Actual scene changes

Last Light retains its 36-second timeline, 12 shots, cast and prop ownership. Its world extension now provides:

- Rainforest/renewal: leaf silhouettes, branch detail, planted margins, less dominant rocks, longer boardwalk, rounded rails/supports and restrained wood/bark normals.
- Historical city: plaster-like facades, window jambs/sills/mullions, fabric awnings, segmented masonry arch, a distant quarter, warm stone against cooler haze.
- Neon city: storefront windows, awnings, plinths, street lamps, curb detail, smoother building surfaces and less mirror-like wet paving. Reflections remain HDR/material/analytic-water approximations, not live scene reflections.
- Interior: warm wood flooring, a large framed window, architectural trim/ceiling, rug, floor lamp and bookshelf. Existing furniture/imported model remain.
- Storm: readable cool fill and lifted background treatment, preserving the authored rain/lightning cue. This was corrected after the first close inspection found clipped blacks.

Per-world lighting/grade callbacks are visible in `src/productions/last-light/Worlds.tsx`. They supplement the reusable core; other productions keep their authored palettes. The generic BuiltWorld forest also consumes the new botanical layer, and DetailedTree consumes the new canopy renderer. Its other biomes are not all visually certified by this pass.

## Validation and artifacts

Initial failing regressions: `graphics-upgrade-red.log`. Fresh TypeScript and 81 Node tests pass, including new light-space snapping, vertical-light handling, corridor clearance, leaf topology/UVs, invalid material input, wetness response and deterministic channel generation. The 27 Python tests and seven-asset/17-file cache validation passed. Complete HybridShort preflight reports 1,080 frames and zero issues.

Matched 50%-scale captures use identical composition/frame/backend/camera/choreography: `99-exports/v5/graphics-upgrade/before`, `after-v1`, `after-v2` and subsequent review/final folders. These are actual captures, not generated images. Initial bark/metal strength, empty background and storm exposure findings drove corrections. Final results are in `docs/evidence/graphics-upgrade-delivery.json`: 36s, 1080x1920/30, 1,080 decoded frames, 216 samples, zero exposure/change warnings, 12 reviewed shot strips and selected full-size encoded images. Local ANGLE/two-worker render time was 307.478s. Six software/ANGLE seek/FPS comparisons at two timestamps passed at 50% scale.

New geometry extends custom worlds. Their original preflight coverage is conservative and does not validate every decorative mesh. Inspect the actual camera corridor, leaves, glass, canopy shadows and cut boundaries. CPU cache timing observations are not a controlled cross-machine benchmark. Cloud/Linux and complete software-rendered films remain unverified.

## Next session

1. Read the delivery JSON and review record before making any success claim about this pass. Watch the final encoded film and compare matched before/after frames.
2. Reuse ScenicDetails/VegetationScatter instead of rebuilding these details for each story. Keep prop/camera clearance explicit and count a full plant silhouette when excluding an action corridor.
3. Supply separate production art direction for new worlds. Add detail where the lens can see it; preserve foreground/middle/background hierarchy and intentional negative space.
4. Validate additional BuiltWorld biomes separately before calling all of them production-ready. Add exact geometry proxies where new interactions require them.
5. Treat render locks, overwrite-safe publication and temporal motion blur as outstanding work from the prior proposal. Do not describe Gaussian bloom or a screen smear as temporal motion blur.
6. Existing ZIP releases predate this pass unless a new archive explicitly includes the current evidence. Repackage/push only under the user's release instructions.

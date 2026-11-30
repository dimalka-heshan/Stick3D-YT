# Hybrid graphics architecture

Keep the released Remotion/Three/R3F backend and rig. New worlds are production-owned TypeScript components rendered inside the shared CinematicScene. ProductionInput still supplies persistent actors, props, action time, cameras, scene objectives, media and transitions. `scene.customWorld` explicitly identifies an authored world; passing no world extension throws rather than silently substituting a catalog set. `ProductionExtensions` supplies world, optional lighting and grade callbacks; `replaceEnvironment:true` suppresses the catalog background. Existing actor/prop rendering remains shared.

## Four complementary methods

1. Existing ASSETS/Environment/Character remain optional tools with material/transform/socket configuration.
2. `hybrid_assets.py` imports reviewed local or documented public resources into hash-addressed files. PBRSurface, ImageLighting and ImportedModel load only cached paths. GLB ingestion rejects external resources; model/source files and provenance are packaged.
3. Seeded heightfields/scatter and explicit-time vegetation/water/shaft approximations provide configurable algorithms. See V5_PROCEDURAL.md; avoid turning the example jungle into a universal environment.
4. Write ordinary TSX/Three geometry, custom material/shaders and choreography in `engine/src/productions/<story>`. There is no eval of untrusted JSON. Use frame-derived uniforms and own resource cleanup. The Last Light example adds lathed pottery, architectural detail, an animated sign, storm sky and light timing without rewriting the core renderer.

## Public render interfaces

`PBRSurface({asset,repeat,color,roughness,metalness,normalScale,displacement,opacity,side})` loads color/normal/roughness/metalness/AO/displacement/emissive/alpha channels. Color/emission are sRGB; data maps are noncolor. Meshes need valid UVs; AO also needs an appropriate second UV set depending on Three material configuration. Displacement requires sufficient mesh subdivisions. Only color/normal/roughness are exercised by shipped downloaded surfaces. Source textures are loader-cached; each configured clone is disposed by its owner.

`ImageLighting({asset,background?})` loads Radiance HDR and generates PMREM environment lighting/reflection on commit. It restores prior scene state and disposes its processed target; source HDR stays cached. This is image-based lighting, not dynamic reflection or GI.

`ImportedModel({asset,height?,position?,rotation?,time?,clip?,speed?,materialColor?})` clones embedded GLB scenes/skeletons, normalizes the ground/center and uniform scale, optionally recolors owned material clones, and evaluates a named clip with absolute mixer.setTime. Native geometry/textures stay shared; owned cloned skeletons/mixer/materials are cleaned. Static GLB rendering is demonstrated. Animated/skinned imported files are not part of the shipped render evidence, and no motion retargeting is claimed.

`texturePlan` gives channel roles. `selectTextureVariant(variants,projectedPixels,budgetBytes)` chooses only actual available cached variants for shot authoring. Production code supplies projected coverage and a real byte budget; there is no hidden network download or automatic quality downgrade. 2K/4K acquisition is supported by the tool, but the example caches1K maps. Use higher resolution only after inspecting a close-up.

## Loading and deterministic capture

An explicit Suspense barrier blocks Remotion while a world loads and until its canvas submission can complete. The first implementation produced background-only cold frames; the corrected path matched cold/repeated seeks. CinematicScene also invalidates on timeline change. Browser animation callbacks only acknowledge submission; no visible animation reads wall-clock time. Missing loaders/resources must fail visibly, and preflight runs offline file/hash validation before a registered hybrid export.

Custom worlds replace catalog environment-envelope checks with production-authored obstacle proxies. The director still validates actors, props, contacts and protected framing. It does not inspect arbitrary shader geometry or certify model/limb collision. This explicit limitation is why rendered review and production-specific checks are mandatory.

New JSON-backed productions may set STICK3D_SPEC to their canonical story.json and render the registered Root composition without editing the core preflight ID list. The wrapper checks identity and composition fps/duration against the preflight report. The rendering component must consume the same canonical JSON. Source-owned TSX extensions remain statically bundled through normal imports.

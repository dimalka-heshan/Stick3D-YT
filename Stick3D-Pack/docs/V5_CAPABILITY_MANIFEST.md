# V5 compact capability manifest

For topic-to-video work use `$stick3d-video`. The JSON composition, searchable catalogue, local audio preparation, preview and resumable picture cache are documented in [SHORTS_WORKFLOW.md](SHORTS_WORKFLOW.md). Use this route before looking up engine implementation details.

## Graphics refinement entry point

Read V5_GRAPHICS_UPGRADE.md for ScenicDetails (windows/awnings/arches/beveled blocks/botanical layers), instanced individual-leaf vegetation, terrain-root sampling, stabilized key shadows and filtered Gaussian bloom. Component modules are BuiltWorld.tsx / ParametricModels.tsx; pure blueprints remain worldBuilder.ts / parametricAssets.ts. No character rewrite or dependency upgrade is required.

Read this first for new hybrid productions, then only the relevant guide/source interfaces. This is a programmable studio, not a mandatory asset/style/template list.

| Need | Reuse |
| --- | --- |
| Story/timeline/identity | ProductionInput, parseProduction, compileProduction, DirectedFilm; V5_DIRECTOR.md |
| Production-specific world, geometry/shader/lighting | ProductionExtensions.world/lighting/grade, scene.customWorld; src/productions/last-light is one example, not a template |
| External asset discover/import/cache/provenance | tools/hybrid_assets.py; V5_ASSET_INTEGRATION.md |
| PBR/HDR/embedded GLB | PBRSurface, ImageLighting, ImportedModel; HybridAssets.tsx |
| Terrain/vegetation/wind/water/beams | procedural.ts, ProceduralWorld.tsx; V5_PROCEDURAL.md |
| Rig/custom character/socket | createRig, evaluateRig, Character, SocketAttachment; V5_ANIMATION.md |
| Natural gait/support/gestures/interactions | locomotion.ts, motions.ts, acting.ts, interactions.ts; V5_ANIMATION_GUIDE.md |
| Camera/composition/light/weather/edit | CinematicScene, evaluateShot, LIGHT_RIGS, EnvironmentalParticles, ElectricArc, CinematicTransition; V5_CINEMATICS.md |
| Grade/quality | scene.grade, scene.quality, CinemaPost, CINEMA_QUALITY; V5_RENDERING_GUIDE.md |
| Voice/captions | Shorts CLI prepares Kokoro or Chatterbox, four stems, PocketSphinx words and measured AAC. Use [audio settings](SHORTS_AUDIO.md). Existing `media.audio` remains supported. |
| Validation/export/inspection | preflight-director.cjs, render-demo.mjs, verify_v5_production.py; V5_QUALITY_ASSURANCE.md |

Coordinates: +Y up, +Z forward, world meters convention; actor default height3.6 stylized units. Every motion uses frame/fps. Camera keys are shot-local seconds; actions/media/environment time are global seconds. Imported geometry normalization metadata uses metersPerUnit; explicit hero height may deliberately exaggerate scale.

Creation choices: reuse a suitable asset; import a legally usable cached asset; generate procedural data; write production-owned TSX/GLSL. Combine freely, with no reuse quota. Extend code when JSON cannot express the intended scene. Register only useful permanent resources; one-off production code may stay private to its production folder.

Important limits: no automatic freeform-story neural model, no imported-rig retargeting, no general mesh physics/collision, no SSR/path-traced GI, no real volumetric integration/fluid simulation. Custom code is powerful and must supply its own meaningful geometry/contact/proxy tests. See V5_KNOWN_LIMITATIONS.md for status and current evidence.

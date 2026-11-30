# Stick3D V5 hybrid animation engine

Programmatic vertical animation with Remotion, Three.js and React Three Fiber. Includes the articulated character/animation foundation, cinematic director, licensed local asset registry, PBR/HDR/GLB integration, procedural worlds, media validation and production examples.

Start with [the capability manifest](docs/V5_CAPABILITY_MANIFEST.md) and [production workflow](docs/V5_PRODUCTION_WORKFLOW.md). Measured results are in [benchmarks](docs/V5_BENCHMARKS.md); feature status and unfinished work are explicit in [known limitations](docs/V5_KNOWN_LIMITATIONS.md) and [continuation instructions](docs/V5_HYBRID_CONTINUATION.md).

## Setup

From `engine`, run `npm ci`, `npm test` and `npm run typecheck`. See [rendering instructions](docs/V5_RENDERING_GUIDE.md) for Windows/browser setup, Python dependencies, explicit GPU/software selection and cloud limitations.

## Examples and distributable

- [36-second hybrid short](99-exports/v5/hybrid/HybridShort.mp4)
- [52-second natural-animation showcase](99-exports/v5/hybrid/HybridMotion.mp4)
- [Six capability demonstrations](99-exports/v5/hybrid/demos/index.json)
- [Validated distributable ZIP](distributions/Stick3D-V5-hybrid.zip)

ZIP files use Git LFS. Install Git LFS and run `git lfs pull` after cloning to retrieve the distributable. Source, local licensed assets, rendering evidence and prior productions are versioned; dependencies, browser caches and compiled test output are generated locally.

External assets retain their individual provenance and license metadata in `engine/public/hybrid/registry.json`; see [asset integration](docs/V5_ASSET_INTEGRATION.md). No new license grant for unrelated source material is implied. The broad Ultimate Hybrid brief remains partly implemented; successful rendering is not a claim of photorealism or completion of every requested advanced feature.

# Hybrid upgrade execution plan

The attached Ultimate Hybrid brief is the current mandate. It supersedes legacy bans on licensed imports and rigid preset-only graphics. Existing V4 and released V5 APIs stay valid. Work in the archive workspace, with no dependency upgrade or renderer replacement absent measured necessity.

## Design

Retain Three.js/R3F/Remotion WebGL, deterministic frame evaluation and the current director. Extend via a validated locally cached asset registry, PBR/GLB/HDR components, seeded procedural primitives, and typed production-specific world/render hooks. Registry resources are optional; custom TypeScript remains allowed. No downloaded executable code or runtime network access is needed for rendering. Acquisition tooling records provenance and license decisions explicitly.

Rejected alternatives: a new WebGPU renderer risks pinned Chromium compatibility without demonstrated gains; hundreds of handmade environment recipes restrict creative freedom and consume effort without providing general tools. Chosen approach preserves existing movies and enables new story-specific worlds.

## Tasks

- [x] Baseline: inventory, existing tests/typecheck, representative V4/V5 stills, resource/performance evidence and dependency/audio limitations.
- [x] Asset acquisition/registry: documented legitimate source access, hash-addressed local files, licensing metadata, format/reference validation, duplicate detection and CLI tests.
- [x] Hybrid renderer: local GLB, PBR map channels with correct color space, HDR image lighting and owned resources; custom scene hook using existing cinematic adapter and preflight.
- [x] Procedural graphics: seed-derived terrain, scatter, vegetation/wind and water surface primitives with real tests and reusable parameters.
- [x] Quality/grade: Ultra, scene overrides, render scale options, expanded color controls while retaining old defaults.
- [x] Visual evidence: preliminary renders, six capability demonstrations, original 30–60-second short through shared production architecture; inspect encoded motion and fix issues.
- [x] Compact capability manifest, production workspace instructions, all requested guides, feature-status matrix and exact continuation instructions for genuinely unfinished areas.
- [x] Full verification, before/after evidence, reproducible updated package.

## Review requirements

Provenance is not a copyright guarantee. No undocumented scraping/authentication bypass. Imported glTF must not load uncached remote subresources. Animation must use frame-derived time, including wind/water/shaders/imported clips. Shared source textures/geometry must not be disposed by individual clones. Never call an atmospheric approximation volumetric simulation, cube/environment reflection SSR, or pose replay retargeting. A rendered frame alone cannot certify a natural sequence.


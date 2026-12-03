# Stick3D V5 architecture

## Environment refinement — 2026-12-02

The shared renderer/director/rig remain in place. ScenicDetails adds configurable windows, awnings, masonry arches, beveled props and botanical layers. Pure layout/leaf buffers live in scenicLayout; vegetation consumes explicit placements, including terrain-derived roots and a full rotation-safe leaf exclusion radius. Shadow projection math lives in shadowProjection. Pure sky settings live in skyModel, keeping the evaluator build independent of TSX.

CinemaPost owns its main color/depth target plus two quarter-resolution bloom targets, two bloom materials and its existing final quad/material. HDR highlight extraction filters the full source footprint before separable Gaussian blur; captions remain outside the rendered worlds. The procedural material cache shares at most 48 CPU channel arrays, while GPU Texture lifetime stays per consumer. See V5_GRAPHICS_UPGRADE.md for public interfaces, evidence and limits. These changes do not add temporal motion blur or alter character APIs.

## Ultimate Hybrid extension

The current system adds a provenance/hash-backed local registry, PBR map roles, embedded GLB cloning, HDR PMREM image lighting, seeded terrain/scatter, explicit-time water/vegetation/shaft components and production-owned world/lighting/grade hooks. The existing rig, motion library, director and CinematicScene remain shared. Per-scene quality/grade and Ultra are additive. See V5_HYBRID_GRAPHICS_GUIDE and V5_CAPABILITY_MANIFEST before older phase history. Actual status is per feature in V5_KNOWN_LIMITATIONS; the broad brief is not claimed completely satisfied by these modules alone.

Phase 6 retains this architecture and adds ProductionMedia outside scene transitions. Media timings use production seconds and actual output fps; the export wrapper muxes one premixed soundtrack once. Quality aliases preserve earlier budgets, and preflight caches static local bounds for one invocation only. See V5_RELEASE.md.

## Phase 5 production layer

ProductionInput is strict serializable data, validated by the already installed Zod dependency and compiled into pure global-time evaluators. Persistent actor appearance, staged environments, actions and attachment tracks live outside shots. DirectedFilm consumes any valid specification using the existing CinematicScene, Character, Environment, Asset and effects APIs. Intents supply camera defaults; opt-in whole-shot correction records a fixed distance/heading choice. Local lens keys can hold while global targets continue through edit overlaps.

Preflight evaluates every output frame; the media verifier decodes all frames and produces numeric heuristics plus ordered review strips. Their contracts are separate from subjective visual judgments. No rendering or animation foundation was replaced. See [V5_DIRECTOR.md](V5_DIRECTOR.md) for schema, public interfaces and limitations.

## Phase 4 cinematic extension

The opt-in `CinematicScene` uses ThreeCanvas and the shared `FrameCamera`. Camera projection, shot paths, focus, weather and edit cues are pure evaluators driven by seconds derived from frames. The optional screen pass uses an R3F render callback to submit GPU work. All animation parameters come from the timeline. On-demand rendering invalidates the canvas at sampled times.

The layered world keeps its existing character, set, materials and motion contracts. The cinematics adapter owns lighting, fog and render targets. Use one fog owner per scene and explicit shadow participation on relevant opaque meshes. The post pass uses bounded taps with optional depth and MSAA and disposes its render target, quad geometry and material. Editorial transitions sit above whole shot trees and may briefly mount both worlds. See [V5_CINEMATICS.md](V5_CINEMATICS.md) for inputs and authoring guidance.

## Phase 3 animation extension

The existing skeleton, FK, arm IK, renderer and legacy animation module remain the foundation. Pure motion evaluators produce a `MotionSample`: bounded local pose, instance root transform, world-space sole contacts and optional wrist supports. All time enters as frame/fps; fixed-count IK refinement is independent of render order. No realtime simulation or dependencies were added.

`motionCore.ts` owns quaternion interpolation, Hermite curves and explicit masked layer ownership. `motionTimeline.ts` owns state windows, speed and eased transitions. `locomotion.ts`, `motions.ts` and `stairs.ts` author targets; `legIK.ts` solves them through the existing hierarchy. `acting.ts` supplies sparse gestures and facial animation. `interactions.ts` solves world-space reaches and captures attachment transforms at ownership changes. `motionDiagnostics.ts` reports anomalies without silently moving geometry. See [V5_ANIMATION.md](V5_ANIMATION.md) for every public API and its limitations.

Contact metadata and rendered geometry must share the same coordinate space. Root travel belongs in the instance transform; pelvis balance belongs in pose.rootOffset. Contact solving follows conflicting upper-body layers. Same-priority overlapping override masks are rejected; independent head, gaze, expression and additive breathing remain composable. A transition between unrelated paths requires authored footstep matching; interpolation cannot guarantee stance when its endpoints disagree.

## Phase 1 architecture reference

## Scope and decisions

The supplied Phase 1 brief authorizes implementation. Preserve every V4 production and its 720×1280/30 fps timing; add opt-in V5 compositions at 1080×1920/30 and 60 fps. The original ZIP is the immutable source baseline. This delivery has no Git metadata.

Investigation covered MASTER-PROMPT.md in full, CLAUDE.md, START-HERE.md, all rules, the production ledger, voice README, setup/render tools, all source modules and the V3 reference. V4 already integrates Remotion 4.0.250, R3F 8.17.10 and Three 0.170.0. It uses procedural toon geometry, canvas textures, yaw-only character billboards, target-driven curved arms, distance-driven gait, Catmull-Rom cameras, frame-derived effects and reset-from-origin 240 Hz crown simulation. Its arm targets are not a fixed-length articulated skeleton. Its independent held-object helpers do not inherit all character deformations.

Preserve: `Main`, `NvidiaV4`, V3 example, all `style/*` exports, caption timing, transitions, sound/voice pipeline, props, camera splines, seeded scenery and existing physics. No V4 scene/character rewrite.

Alternatives considered: replacing the renderer would discard working tooling; adding only billboard joints would still lack side silhouettes and depth; adding a pure rig/evaluation layer and a true-3D adapter retains the useful engine. The latter is the engineering choice for this phase. No new graphics runtime dependencies.

## Contracts

- Right-handed world: +Y up, +X right, +Z character forward. Existing world units retained (default V5 standing height 3.6). All distances are world units, all rotations radians, all time seconds derived from frame/fps.
- Skeleton: ordered parent-before-child joints with rest offsets and local XYZ Euler constraints. Root placement uses translation, XYZ rotation composed to a quaternion, and positive uniform scale. Treat rig definitions as immutable after construction. FK computes local and world matrices. Segment lengths cannot change with pose.
- IK: analytic two-bone solution, reachable-distance clamping, deterministic pole fallback. An arm adapter solves in the shoulder parent frame and reports achieved target/error after constraints. No unconstrained teleport of wrist endpoints.
- Sockets: named joints plus local offset/rotation. Their transforms multiply the evaluated joint matrix. Hand props, shoes, headwear and clothing follow the same hierarchy.
- Animation: pure `evaluateDemo(frame, fps)` and pose blending. Seeking backward, chunked renders and 30/60 equivalent timestamps must agree. No elapsed-time accumulation, useFrame, Date.now or unseeded randomness.
- Rendering: existing ThreeCanvas + declarative R3F; V5 scene wrapper reads composition dimensions/fps. Typed camera/light settings; background/world/foreground groups and DOM overlay slot. 2D overlays and existing 2.5D components remain composable.
- Resources: V5 declarative geometries/materials owned by R3F; explicit ownership for procedural textures. Local static assets only in demo. External texture hook must use Suspense/useLoader and propagate load errors; never replace failures with invisible geometry.
- Runtime: software WebGL (`swangle`) default for repeatable verification; `angle` opt-in. CPU fallback still requires WebGL-capable Chromium. Cloud portability is an architecture property until a real cloud run is performed.

## Validation strategy

Node built-in tests compiled with existing TypeScript (no test framework dependency). Tests cover hierarchy, constraints, FK, coordinate round trips, scaling, sockets, IK edge cases, arbitrary frame order and fps equivalence. Hash original production source and render representative V4 stills before/after. Render a complete V5 demo, inspect its contact sheet, probe actual stream dimensions/rate, and compare repeated rendered frames. Record errors and limitations in the handover/status files.

## References

Remotion requires frame-declarative animation inside [ThreeCanvas](https://www.remotion.dev/docs/three-canvas). [GL options](https://www.remotion.dev/docs/gl-options) distinguish software and GPU backends. R3F documents [resource ownership and primitive disposal](https://r3f.docs.pmnd.rs/api/objects). Installed 4.0.250 APIs, not newer online examples, govern this implementation.

# V5 handover

## Topic-driven Shorts

Use the repository skill at `.agents/skills/stick3d-video` from the workspace root. `SHORTS_WORKFLOW.md` is the compact runbook. `examples/shorts/circuit` contains the production JSON, narration, audio settings and effects cues. The Shorts command queries the catalogue, prepares local speech and aligned captions from adjacent narration, checks assets, captures a preview, caches absolute-frame picture segments and muxes the mastered soundtrack. Read `SHORTS_AUDIO.md` for voice setup, word anchors, music rights records and AAC measurements.

Preserve the existing director, cinematics, rig and render wrappers. Extend the JSON schema and reuse its corresponding graphics or motion components when future productions need a capability beyond the current JSON vocabulary.

## Graphics refinement — 2026-12-02

Read V5_GRAPHICS_UPGRADE.md and docs/evidence/graphics-upgrade-delivery.json (when present) for the current look-development pass. Reuse ScenicDetails, the individual-leaf vegetation and the stabilized key shadow projection. CinemaPost now uses filtered quarter-resolution Gaussian bloom; this is not temporal motion blur. Windows component paths are BuiltWorld.tsx and ParametricModels.tsx, with unchanged public component names. Preserve the initial uncommitted source checkpoint and all previous films.

Fresh TypeScript and 81 Node tests pass; 27 Python tests and the 7-asset/17-file integrity check passed. Initial build failures and review-driven corrections remain in graphics-upgrade logs. The final silent 36s 1080x1920/30 film decoded all 1,080 frames; all 12 temporal strips and selected full-size encoded images were inspected. Six same-backend seek/FPS comparisons passed at 50% scale. The delivery JSON records actual timings/hashes and limitations. Do not call every pre-existing world-builder biome visually verified. Character source and choreography were not changed in this pass.

## Ultimate Hybrid continuation

Start with V5_CAPABILITY_MANIFEST, V5_HYBRID_GRAPHICS_GUIDE, V5_PRODUCTION_WORKFLOW, V5_BENCHMARKS and V5_KNOWN_LIMITATIONS. New source examples live in engine/src/productions/last-light and videos/HybridMotion.tsx. Use DirectedFilm/ProductionExtensions for custom worlds; don't regenerate the rig/render infrastructure. Always validate the local registry before importing. Asset files are hash-addressed under public/hybrid and shipped with provenance.

Exact commands: from project root `python tools/hybrid_assets.py validate` and `python -m unittest discover -s tools -p 'test_*.py' -v`; from engine `npm test`, `npm run typecheck`, then explicit-backend `node scripts/render-demo.mjs HybridShort ../99-exports/v5/hybrid/HybridShort.mp4`. Registered hybrid preflight validates assets and the complete scene timeline. HybridMotion reuses the established52-second motion library. Use the existing video verifiers and inspect actual strips/contact frames. The known-limits guide lists precise next work rather than pretending every high-end feature exists.

Final outputs are verified in hybrid-delivery.json and hybrid-review.md:36-second short plus52-second motion reel,25reviewedshots,76Node/27Python tests and software repeat/fps parity. Remaining work is explicit in V5_HYBRID_CONTINUATION.md; the complete user brief is preserved in ULTIMATE_HYBRID_BRIEF.md. The earlier Stick3D-V5-release.zip remains the immutable baseline; the new package is Stick3D-V5-hybrid.zip.

## Phase 6 release entry point

Read [V5_RELEASE.md](V5_RELEASE.md) first. The release adds actual director media/captions, compatible preview/standard/cinematic profile names, static preflight bounds reuse, material-slot validation, structured auto-frame failures, encoded sync verification and verified ZIP tooling. Reuse all existing V5 layers. New V5 narration is a premixed local soundtrack plus real aligned words, rendered through the wrapper. The synthetic ReleaseV5 clips test integration and are not narration examples. Current evidence is in docs/evidence/phase6-*; the distributable is ../Stick3D-V5-release.zip. Earlier phase records below retain historical scope and counts.

## Phase 5 director entry point

Read [V5_DIRECTOR.md](V5_DIRECTOR.md) and [V5 production rules](../rules/V5-PRODUCTION.md). New story work should use ProductionInput and DirectedFilm, preserving cast, props and global-time actions across camera changes. The three original reference specifications are ScienceV5, HistoryV5 and MysteryV5 in engine/src/v5/productions.ts. Their video outputs and preflight/spec manifests are under 99-exports/v5/phase5.

From engine: run npm test, npm run typecheck, then node scripts/preflight-director.cjs ScienceV5. Render via scripts/render-demo.mjs with an explicit backend. The wrapper enforces preflight for registered Phase 5 IDs. Repeat for the other films. From the project root run tools/verify_v5_production.py with video, normalized specification and QA directory. Inspect every chronological strip and full-size interaction frames, and record judgments separately from the generated report.

Next-session implementation instructions and genuine limits are at the end of V5_DIRECTOR.md. Do not replace the character rig or port legacy productions. Add new action types through a typed evaluator/renderer adapter with an injected-failure regression, not freeform executable text in extensions.

Phase 5 delivery is locally verified: three complete 30-second, silent 1080 × 1920/30 films, 60 passing Node tests, three passing Python media tests and a clean strict TypeScript check. All 18 shot strips and full-size contact spot checks were inspected. Software repeat seeks and equivalent 30/60 fps timestamps match exactly at 35% scale. Start with `docs/evidence/phase5-delivery.json`, `phase5-review.md` and `phase5-determinism.json` for evidence. Cloud execution, complete Phase 5 software/60 fps films and external vision review are not verified.

## Phase 4 cinematics

The current entry points are `CinematicScene`, `CinematicTransition`, `evaluateShot`, `planShotVisibility`, `LIGHT_RIGS` and `EnvironmentalParticles`. Their parameters, shot authoring examples, resource policy and extension steps are in [V5_CINEMATICS.md](V5_CINEMATICS.md).

From `engine`, run the tests, stage selected frames, and render the supplied silent reference:

```powershell
npm test
npm run typecheck
$env:STICK3D_GL = 'angle'
$env:STICK3D_CONCURRENCY = '2'
node scripts/stills.mjs . CinematicV5Showcase ../99-exports/v5/phase4/staging 0.45 0,64,120,209,210,272,321,385,411,448,479
node scripts/render-demo.mjs CinematicV5Showcase ../99-exports/v5/phase4/CinematicV5Showcase.mp4
node scripts/render-demo.mjs CinematicV5Showcase60 ../99-exports/v5/phase4/CinematicV5-60fps-sample.mp4 800-847
```

Use `swangle` for software WebGL. Decode the 16-second 30 fps reel from the project root with `python tools/verify_v5_cinematic.py 99-exports/v5/phase4/CinematicV5Showcase.mp4`. Review all four ordered strips and use full-size frames for shadow edges, facial silhouettes, the lightning and the arc. The range assembly helper reproduces this delivery's edit from the retained base and patch files. A clean render command builds directly from the final source.

For the next production, define the shot subject, eye, prop and environment volume proxies together. Preflight the whole take at output fps. Reserve `hero` for depth blur or camera smear and keep transition overlap short. Profile a representative full-resolution sequence before choosing concurrency for a long video. See results, limits and the changed-file inventory in [V5_IMPLEMENTATION_STATUS.md](V5_IMPLEMENTATION_STATUS.md).

## Phase 3 animation engine reference

Read [V5_ANIMATION.md](V5_ANIMATION.md) for module interfaces, contact coordinates, staging contracts, constraints and exact next-session instructions. The established rig and legacy animation files were preserved. New motion is opt-in; `Expression.mouthOpen` is optional. No dependencies were added. The current evidence and changed-file inventory are in [V5_IMPLEMENTATION_STATUS.md](V5_IMPLEMENTATION_STATUS.md).

From `engine`:

```powershell
npm test
npm run typecheck
node scripts/measure-motion.cjs
$env:STICK3D_GL = 'angle'
$env:STICK3D_CONCURRENCY = '1'
node scripts/render-demo.mjs AnimationV5Showcase ../99-exports/v5/phase3/AnimationV5Showcase.mp4
node scripts/render-demo.mjs AnimationV5Library ../99-exports/v5/phase3/AnimationV5Library.mp4
node scripts/render-demo.mjs AnimationV5Showcase60 ../99-exports/v5/phase3/60fps-smoke.mp4 0-119
```

Use `swangle` for software WebGL. Run GPU exports sequentially: an overlapping library export failed with Chromium `Session closed`/33000ms timeout. The failure log is retained; resource contention is a possibility, not an established diagnosis. Range rendering in fresh browser sessions is the tested recovery path. No failure was treated as a successful export.

From the project root, decode each finished video for ordered sequence review:

```powershell
python tools/verify_v5_animation.py 99-exports/v5/phase3/AnimationV5Showcase.mp4
python tools/verify_v5_animation.py 99-exports/v5/phase3/AnimationV5Library.mp4 library
```

Before extending motion, retain foot-lock regression tests, compare 30/60 timestamps, and author support geometry with its contacts. Use `orientationError` when selecting a grip; an exact wrist position does not guarantee an anatomically reachable orientation. Next work is collision envelopes, support normals, stance-matched transitions across unrelated paths, production speech timing, and long-session/cloud profiling. Bear crawl, ladder and low stairs are authored demonstrations. Whole-body collision, finger articulation and cloth simulation remain outside this implementation.

Earlier phase records below are historical; use the Phase 3 documentation for current motion capabilities.

## Phase 2 graphics and asset system

See [V5_ASSETS.md](V5_ASSETS.md) for the catalog, socket examples, material inputs, cast presets and environment staging. The Phase 2 showcase is `PremiumV5Showcase`. It uses the existing rig, torso deformation and socket API through `Character` with the new `premium` appearance option. Both Phase 1 demo compositions remain available.

From `engine` on Windows, render the showcase or a selected range with the existing tools:

```powershell
npm run typecheck
npm test
$env:STICK3D_GL = 'angle'
node scripts/stills.mjs . PremiumV5Showcase ../99-exports/v5/phase2/stills 0.5 30,90,150,210,270,330,390,450,510,570
node scripts/render-demo.mjs PremiumV5Showcase ../99-exports/v5/phase2/PremiumV5Showcase.mp4
```

Use `swangle` for software WebGL. The showcase uses hard cuts at 60-frame intervals at 30 fps, two actors in each set, and frame-derived camera and facial animation. For a new set, add an environment recipe, set the cast's floor height to its actual walkable surface, and check the authored camera and props as a group before rendering. For a new asset, author it around a ground origin, use semantic material slots, and declare the intended attachment transforms in the catalog. Verify scale and prop grip in a rendered frame.

Geometry supplied as an R3F primitive is explicitly owned by the component. Allow the geometry object to retain its `dispose` method and call it in effect cleanup. R3F v8 skips automatic disposal of primitives. The Phase 2 video render exposed that the old `dispose={null}` prop overwrote that method and broke animated replacement and scene teardown, so that prop was removed from owned geometry, including the shared torso.

The Phase 1 reference follows for legacy render commands, rig details and its original evidence.

## Start here

Project root: `C:/Dimalka/yt/Stick3D/Stick3D-Pack`. The parent directory contains the untouched `Stick3D-Pack-v4.zip`. There was no Git repository or branch in the delivery; no commits, merges or remote writes were performed. Read `MASTER-PROMPT.md`, `docs/V5_ARCHITECTURE.md`, `docs/V5_VISUAL_STANDARDS.md` and `docs/V5_IMPLEMENTATION_STATUS.md`. The Phase 1 brief supersedes the older locked resolution for NEW V5 compositions only. Do not replace the V4 API.

## Commands

From `engine`:

```powershell
npm ci --no-audit --no-fund
npm run typecheck
npm test
npm run stills:v5
npm run render:v5
node scripts/render-demo.mjs CharacterV5Demo60 ../99-exports/v5/CharacterV5Demo60.mp4
```

Full demo: 8 seconds, 240 frames at 30 fps or 480 frames at 60 fps. Partial render example:

```powershell
node scripts/render-demo.mjs CharacterV5Demo60 ../99-exports/v5/60fps-smoke.mp4 0-59
node scripts/stills.mjs . NvidiaV4 ../99-exports/compatibility/v4 0.4 45,210,330,480,630
```

`STICK3D_GL=swangle` is the batch-tools default. Set `STICK3D_GL=angle` to request acceleration explicitly. `STICK3D_CONCURRENCY` defaults to 2. `REMOTION_BROWSER` selects a Chromium executable in scripts and the CLI config. Failures propagate. An existing `.gl-flag` is respected unless the environment overrides it. CLI commands still require explicit `--gl=swangle`; no legacy CLI default was changed.

Windows bootstrap: `./00-setup/setup-v5.ps1`. It installs the locked graphics dependencies, validates/repairs the cached Windows Chrome archive extraction when necessary, typechecks, tests and renders Main. It does not install Python audio dependencies or create a fake audio mix. On Linux/cloud use npm commands and install the browser's system dependencies; no actual remote cloud deployment has been tested.

## Public interfaces

| Module | Interface | Contract |
|---|---|---|
| `rig.ts` | `createRig(options?: Partial<Proportions>): Rig` | Positive length ratios normalized to requested total height. Default 3.6; custom shoulders/hips/arms/legs/head/neck/torso. |
| `rig.ts` | `evaluateRig(rig, pose?, transform?): Evaluation` | Ordered hierarchy, bounded XYZ radians, positive uniform instance scale; independent local/world matrices and positions each call. |
| `rig.ts` | `transformMatrix`, `localToWorld`, `worldToLocal` | Right-handed +Y-up transforms using Three Matrix4. |
| `rig.ts` | `socketMatrix(rig, evaluation, nameOrSocket)` | Inherits joint translation, rotation and scale exactly once. Named handL/R, footL/R, hat, chest, back; custom `{joint, offset?, rotation?}`. |
| `ik.ts` | `solveTwoBone(start,target,pole,upper,lower)` | Pure positional solver; no stretching; returns joint/end/clamped. |
| `ik.ts` | `solveArm(rig,pose,side,target,pole)` | Character-space target before instance world transform. Returns pose, achieved position, error and geometric clamp status. FK constraints may add residual. |
| `animation.ts` | `POSES`, `blendPoses`, `evaluateDemo(frame,fps)` | Rest/wave/reach/crouch, local Euler interpolation, frame-derived acting/camera yaw. |
| `animation.ts` | `evaluateCharacterDemo(rig,frame,fps)` | Demo-specific blended reach IK and flat-ground correction. Not a generic motion controller. |
| `torso.ts` | `createTorso`, `deformTorso` | Procedural closed bean surface with CPU linear skinning to pelvis/spine/chest. Reset from stored bind vertices every evaluation. Caller owns geometry disposal. |
| `Character.tsx` | `Character`, `CharacterProps` | Rig, pose, transform, palette, expression, clothing, accessory list. 3D geometry, not a camera billboard. |
| `Character.tsx` | `Expression`, `Clothing`, `Accessory` | happy/focused/surprised, blink/look; shirt/hoodie/suit styling; React content mounted at sockets. These are extension interfaces, not complete V4 costume parity. |
| `Character.tsx` | `SocketAttachment`, `ToonOrb` | Place content using an Evaluation/socket; reusable outlined primitive. |
| `materials.tsx` | `MaterialPalette`, `usePalette`, `useLocalTexture` | Typed colors, local texture loading through Suspense; clones owned/disposed by hook, loader source stays in R3F cache. |
| `scene.tsx` | `WorldScene`, `FrameCamera`, `StudioLights`, `SceneLayer` | Composition dimensions, typed perspective camera and warm/cool lights, depth-tested groups, DOM overlay slot. |

Example authoring:

```tsx
const rig = createRig({height: 3.6, shoulderWidth: 0.92});
const state = evaluateCharacterDemo(rig, frame, fps);
<Character rig={rig} pose={state.pose}
  transform={{position: [2, 0, -1], rotation: [0, 0.4, 0], scale: 1}}
  expression={{mood: 'happy', look: [0.2, 0]}}
  clothing={{style: 'hoodie'}}
  accessories={[{id: 'prop', socket: 'handL', content: <MyProp />}]} />
```

Create the rig outside the component or memoize it. Do not recreate its rest geometry every frame. New props use the same world units. When converting a world-space reach target, invert the instance transform before passing it to `solveArm`. Foot sockets are soles; hand sockets are wrist centers. For a release, sample the socket world matrix at the release frame and evaluate the object's projectile analytically from that fixed initial condition.

## Resource ownership

V5 JSX meshes, geometries and materials are R3F-owned. The torso and its outline hull are memoized geometries. R3F skips automatic disposal of these primitive attachments and an effect disposes both. The torso recomputes vertices from bind data. Texture clones are explicitly disposed and shared source textures remain in the loader cache. Animation uses timeline frames. The render scripts use elapsed time only for reporting speed.

Legacy `style/*` has module caches and unmanaged primitives/textures; these were deliberately not rewritten because preserving prior output is part of the brief. Long-running Studio memory profiling and a separately regression-tested legacy disposal migration remain necessary. Do not report global leak-free behavior.

## Setup investigation and observed limitations

- Original `npm ci` succeeded: 204 packages. All original dependency versions preserved and changed from caret ranges to exact pins. No runtime graphics/test framework dependency added.
- npm 11.17.0 reports esbuild's postinstall as unapproved; the supplied platform binary successfully bundled all tested scenes. No `--force` or `--legacy-peer-deps` was used.
- Original batch-still tool unconditionally read `/opt/pw-browsers` and `.gl-flag`; it was replaced with portable detection, validation and render manifests.
- Remotion's browser download initially exited with truncated `chrome-headless-shell.exe` (162247370 bytes versus 162287616 in ZIP) and only ABOUT alongside it. Actual launch failed with `spawn EFTYPE`. Expanding the intact 89317051-byte ZIP restored all 12 files and headless rendering worked. Root cause beyond the incomplete extraction is not proven; Node 26 compatibility is a possible factor, not an established diagnosis.
- The archive lacks `engine/public/mix.wav`, though NvidiaV4 references it. Stills can be evaluated without it; do not claim the original narrated production has been restored. Supplied original MP3, words and SFX instructions remain available for a later real mix rebuild.
- Independent reviewer dispatch failed at its service usage limit. Final review was performed locally; no independent-review approval is claimed.
- Windows bootstrap was actually rerun from a fresh npm install. The incomplete browser extraction reproduced and the explicit repair branch completed; typecheck, all 15 tests and the Main still passed. `windows-setup.log` contains the result.
- Backend inspection confirmed `swangle` uses SwiftShader and `angle` uses Intel Graphics via D3D11 on this machine (HeadlessChrome 123.0.6312.86). The renderer packages remain pinned to Remotion 4.0.250.
- `render-assets.json` declares required media for compositions. `scripts/assets.mjs` validates them before video rendering; the missing V4 mix causes an immediate explicit error. Batch stills intentionally do not require unused soundtrack files.

## Exact next-session implementation instructions

1. Run typecheck/tests and inspect the exported video and encoded-video contact sheet. Read evidence manifests before changing anything.
2. For locomotion, add a pure `motion.ts` evaluator consuming frame/fps, path distance and rig. Implement stance/swing phases and world-space foot targets. Use `solveTwoBone` for each leg, convert targets through pelvis/hip parent frames, and constrain joint rotations. Test planted-foot drift, turning, stairs and transitions at 30/60 fps. Do not repurpose the demo's ground correction as a walk solver.
3. Add quaternion pose blending or require explicit angle-unwrapped channels before introducing full rotations. Test +179° to -179° and spine/shoulder limits. Keep current authored demo visually stable unless deliberately reapproved.
4. Extend facial definitions and costume geometry behind the existing interfaces. Add silhouette tests/stills for at least front, ±90° profile, ±45° and back; author wrist stabilization for liquid-filled/hanging props.
5. Add deterministic attachment/release tracks using sampled socket matrices and analytic trajectories. Test hand-to-object continuity at grasp/release frames under root yaw and scale.
6. Profile V5 mount/unmount and seek memory before adding postprocessing. For legacy cleanup, use explicit cache ownership/ref-counting and compare all V4 stills again. Never dispose a shared texture while another mounted scene owns it.
7. Validate optional GPU and actual Linux/cloud jobs, recording exact driver/Chromium/runtime versions and decoded pixel tolerances. For GPU failure, surface the error and explicitly rerun software mode; never silently change backends mid-job.
8. Restore the V4 audio from supplied originals using the existing tools only when a narrated export is required. Verify duration/timing, do not synthesize silence to hide the missing file.

See implementation status for exact delivered artifacts, measured results and changed-file inventory.


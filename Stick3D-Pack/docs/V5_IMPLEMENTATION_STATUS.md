# V5 implementation status

## Graphics refinement — 2026-12-02

Implemented: reusable beveled set details, framed windows, fabric awnings, masonry arches, instanced broadleaf canopies/botanical margins, terrain-derived plant anchoring, light-space shadow stabilization, filtered Gaussian bloom, bounded CPU procedural-channel reuse, and production-specific environment/light/color refinements. Windows naming and pure-type build integration failures in the pre-existing work were corrected.

Validated source: TypeScript, 81 Node tests, 27 Python tests, asset cache and all 1,080 preflight frames. Visual iteration uses actual matched ANGLE captures; the complete silent 36s film decoded all 1,080 frames, with 216 sampled frames, zero exposure/change warnings and all 12 shot strips inspected. Final timing/hash and six successful seek/FPS comparisons are in graphics-upgrade-delivery.json. The reference-inspired job lock, overwrite-safe export and four-sample temporal blur remain proposed, not implemented. The source folder contained other unfinished work before this pass; this entry does not certify all of it. See V5_GRAPHICS_UPGRADE.md.

## Ultimate Hybrid upgrade — current

The additive hybrid implementation is in place: external registry/acquisition and offline validation, actual CC0 PBR/HDR/GLB cache, PBR multi-map and model/image-light components, deterministic procedural terrain/scatter/vegetation/water/shafts, custom production world/light/grade hooks, scene-specific quality/grading and Ultra budgets. The Windows voice-alignment dependency/temp defects were corrected and a real English example aligned. No runtime dependencies were upgraded and the old V4 source guard passes.

Final source checks:76 Node tests,27 Python tests and strict TypeScript pass. Final1080p30 outputs contain1080and1560decodedframes; their25totalshots were reviewed in ordered samples. Software repeat/fps comparisons pass. See hybrid-delivery.json for final artifact/source hashes and V5_BENCHMARKS for measured timings. Cold assets originally produced blank frames; an explicit world-loading submission barrier corrected repeat-seek checks. Full rendering exposed InstancedMesh.dispose overwritten by a null prop; removing that override and letting R3F own the instance while components own shared buffers corrected a31-frame transition regression. These failures are retained honestly. Final artifact review/status belongs in V5_BENCHMARKS and docs/evidence/hybrid-review.md; do not treat this paragraph as evidence of a finished encode.

Primary new sources: hybridRegistry.ts, HybridAssets.tsx, procedural.ts, ProceduralWorld.tsx, hybridProduction.ts, productions/last-light/*, videos/HybridMotion.tsx; additive changes to DirectedProduction, CinematicScene, CinemaPost, sceneSpec, cinematicTimeline, sceneValidation, Root, render/preflight scripts and AnimationV5Showcase's optional scene adapter. Tools: hybrid_assets.py/tests, portable voice changes/tests, package selection. Existing rig, gaits, interaction evaluators and V4 components remain shared.

Use V5_CAPABILITY_MANIFEST, V5_HYBRID_GRAPHICS_GUIDE, V5_PRODUCTION_WORKFLOW and V5_KNOWN_LIMITATIONS. The latter classifies unsupported/unimplemented/partial areas. Broad goals such as photoreal world generation, arbitrary retargeting, mesh physics, live reflections and remote cloud certification are not declared complete by this upgrade.

## Phase 6 final integration

Implemented 2026-11-28. See V5_RELEASE.md for the completed/partial/unverified matrix, public APIs, performance measurements, platform instructions and release packaging. Director audio/captions are now wired into real output. The encoded synthetic fixture initially exposed a 40 ms audio offset; single-source FFmpeg muxing corrected decoded pulses to 1.000/3.000 seconds. Captions are checked at exact entry/exit frames. Auto-frame exceptions and misspelled material slots now fail usefully. Cached local asset bounds preserve previous full-frame validation results.

Changed/new files: engine/src/v5/{media.ts,ProductionMedia.tsx,releaseProduction.ts,sceneSpec.ts,DirectedProduction.tsx,director.ts,sceneValidation.ts,cinematicTimeline.ts}; engine/src/videos/{ReleaseV5.tsx,ComparisonV5.tsx}; engine/src/Root.tsx; engine/scripts/{assets.mjs,finalize-audio.mjs,preflight-director.cjs,render-demo.mjs,benchmark-release.cjs}; engine/tests/release.test.cjs; engine/public/v5-release-sync.wav (explicit synthetic diagnostic signal); tools/{verify_v5_sync.py,package_v5.py,test_package_v5.py}; master/rules/start/handover/release documents and generated evidence. No dependencies or original V4 components changed.

Known partial work: broader geometry/material sharing, long-session GPU profiling, full mesh collision, remaining support/pair-motion adapters and real narration alignment validation. Linux/cloud and complete Phase 6 software/60 fps films are unverified. V4's original mix.wav remains absent. These are explicit limits, not silently substituted functionality.

## Phase 5 director and visual quality control

Implemented and locally validated, with delivery finalized 2026-11-28 (Asia/Colombo). The production contract, exact interfaces and extension steps are in V5_DIRECTOR.md. The new modules are sceneSpec.ts, director.ts, sceneValidation.ts, DirectedProduction.tsx, concepts.ts, ConceptVisuals.tsx and productions.ts. They add strict input validation, global-time cast/action/object evaluation, intent-based cameras with reported fixed-shot correction, explicit ownership/supports, the shared renderer and three original story specifications. Existing Phase 1–4 modules and legacy production sources were preserved.

Other changed files: engine/src/Root.tsx (four opt-in compositions), engine/scripts/render-demo.mjs (enforced preflight and explicit silent-test handling), new engine/scripts/preflight-director.cjs, engine/tests/director.test.cjs, tools/verify_v5_production.py, tools/test_verify_v5_production.py; MASTER-PROMPT.md, CLAUDE.md, all six relevant production-rule files, new rules/V5-PRODUCTION.md, docs/V5_DIRECTOR_PLAN.md, docs/V5_DIRECTOR.md, all current V5 handover/architecture/visual/assets/animation/cinematic documents, and 02-videos/v5-director/_ledger.md. Generated artifacts live under docs/evidence/phase5* and 99-exports/v5/phase5.

The independent Phase 5 review found ingestion, ownership and outgoing-transition defects; the fixes and regressions are recorded in docs/evidence/phase5-review.md. Actual staging prompted board/arm separation, wider circuit framing and a more readable archive light balance. Machine checks and reviewer judgments remain explicitly separate.

### Verified delivery

All three films are silent H.264/yuv420p at 1080 × 1920, 30 fps and 30.000 seconds. Each has six shots and 900 decoded frames. Paths are under `99-exports/v5/phase5`.

| Film | Story | Measured render time | Full-frame preflight | Media heuristics |
| --- | --- | --- | --- | --- |
| ScienceV5.mp4 | Complete/interrupted circuit and observable lamp response | 162.86 s | 900 frames, zero issues | 180 samples, zero warnings |
| HistoryV5.mp4 | Fictional ancient beacon relay from sunset into night | 531.18 s | 900 frames, zero issues | 180 samples, zero warnings |
| MysteryV5.mp4 | Archive light, concerned reaction, lantern carrier and greeting | 478.36 s | 900 frames, zero issues | 180 samples, zero warnings |

Headless Chromium used ANGLE and two render workers. These elapsed measurements exclude preflight and are not isolated comparative benchmarks; other CPU work ran during some exports. FFprobe counted all 2,700 frames and FFmpeg decoded every frame with failure-on-error. All 18 chronological six-fps strips (540 unique samples) and one full-resolution contact frame per film were visually inspected. This is sampled temporal review, not real-time playback or pixel inspection of every frame. Numeric heuristics do not certify storytelling quality.

Strict TypeScript and all 60 Node tests passed, including the legacy source guard. All three Python media tests passed, including a real one-second 1080p encode/decode and safe output paths for untrusted IDs. The software backend (`swangle`) rendered ScienceV5 at 35% scale at 6 and 17 seconds. Both timestamps match SHA-256 exactly between 30 and 60 fps, and the 6-second image matches after seeking to 17 seconds and back at both rates. No cross-driver pixel equivalence is claimed.

Evidence: `docs/evidence/phase5-delivery.json` records final video hashes, metadata, preflight and inspection paths; `phase5-determinism.json` records the software comparison; `phase5-review.md` records actual visual judgments and review fixes. Each film retains its normalized specification, full-frame preflight report, render manifest, complete decoded-frame MD5s, overview, per-shot strips and inspection report. The generated inspection reports intentionally retain a pending subjective-review field; the separate review ledger supplies the actual review. `phase5-source-hashes.json` fingerprints the seven delivered runtime modules. The bounded actor cache reproduced earlier mystery staging pixels exactly; this does not claim byte-identical full-video rerenders across source revisions.

Known boundaries: no external AI/vision service, no freeform prose-to-film model, no complete mesh collision/navigation solver, no quantified circuit physics, no audio in the test films. The schema currently exposes locomotion, acting and reaches; other Phase 3 recipes remain reusable through future typed adapters. Cloud/Linux, full 60 fps and full software films remain unverified. Original V4 mix.wav remains missing and is never replaced by silence.

## Phase 4 cinematic graphics, cameras and effects

Phase 4 adds a production scene adapter, typed shot evaluator, portrait composition measurements, lighting rigs, timed environmental emitters, quality-dependent post-processing and shot transitions. The 16-second showcase reuses Phase 2 scenery and the Phase 3 walk, reach, gait and acting evaluators. Its shot sequence follows a lantern through a rainy forest, a warm palace courtyard and a cool laboratory.

| File | Delivered behavior |
| --- | --- |
| `engine/src/v5/camera.ts` | Five shot sizes, eye and shoulder modes, camera motion and focus channels, portrait projection and authored clearance preflight |
| `engine/src/v5/composition.ts` | Subject bounds, overlap, visual weight, caption clearance, leading-line error and per-frame motion rates |
| `engine/src/v5/cinematicLight.ts`, `CinematicLights.tsx` | Eight lighting presets, blends, target-relative key/fill/rim, hemisphere ambient, filtered key shadow, ground contact and practical lights |
| `engine/src/v5/cinematicEffects.ts`, `EnvironmentalEffects.tsx` | Seeded precipitation, mist/motes, plumes, directional wind, ballistic bursts and branched arcs |
| `engine/src/v5/CinemaPost.tsx` | Owned half-float/8-bit buffer, MSAA, filmic grade, exposure, bloom, depth-aware blur, motion smear, vignette and grain |
| `engine/src/v5/cinematicTimeline.ts`, `CinematicScene.tsx` | Quality tiers, transition sampling and layering, on-demand canvas, fog, grade and DOM overlay mount |
| `engine/src/v5/Environment.tsx` | Optional fog ownership switch |
| `engine/src/videos/CinematicV5Showcase.tsx`, `Root.tsx`, `engine/scripts/render-demo.mjs` | Cinematic reel, 30 and 60 fps entries and silent export configuration |
| `engine/tests/cinematic.test.cjs` | Eight tests for aspect-safe anchoring, POV position, fixed heading selection, timing, seeded effects, lighting and edit endpoints |
| `tools/verify_v5_cinematic.py`, `tools/assemble_v5_cinematic.py` | Full stream verification, ordered review strips and exact range replacement |
| `docs/V5_CINEMATICS.md`, V5 architecture, handover, visual standards, assets and animation documents, `rules/ACTION-LIBRARY.md` | Public controls, production checklist and compatibility notes |

### Verification

- Strict TypeScript and all 47 tests passed. The baseline V4 production and reusable source guard passed. Evidence is in `docs/evidence/phase4-typecheck.log` and `phase4-tests.log`.
- `99-exports/v5/phase4/CinematicV5Showcase.mp4` is silent H.264/yuv420p at 1080 × 1920, 30 fps and 16.000 seconds. FFprobe decoded all 480 frames. `CinematicV5-60fps-sample.mp4` is 1080 × 1920 at 60 fps and 0.800 seconds with 48 decoded frames.
- The final 40%-scale software frames matched on repeat seeks and at corresponding 4.8s and 13.7s timestamps at 30 and 60 fps. The matching values are in the final software manifests and `phase4-determinism.json`.
- Reviewed the encoded timeline at 6 fps in four ordered strips, then rechecked the lightning and lab after their replacement. The initial stills exposed a torso hotspot and cropped face. The encoded review caught the late lightning placement and early surprised expression. Lower practical intensity, wider framing, lighter foreground rain, revised bolt placement and cue-timed facial acting addressed those issues. The shadows grounded the actor, the lantern stayed centered at the match cut, and the dissolve preserved the focal handoff.
- The initial GPU reel took 684.90 seconds with one worker and continuous canvas submission. On-demand invalidation matched the unchanged frame 0 pixel-for-pixel. Two-worker on-demand jobs rendered the 13-frame lightning patch in 7.24s and the 168-frame lab patch in 37.98s. The 48-frame 60 fps sample took 16.93s. These are historical job measurements with differing scenes and worker counts. The final master replaces frames 60–72 and 312–479 and has an additional CRF18 encode. The base, ranges and checksums are retained.

### Validation boundaries

The reel exercises a tracking establishing shot, a dolly to a hand-prop insert, a match cut, an orbiting pullback reveal, rack focus, dissolve and final fade. Other shot sizes, perspectives, operational presets and transition types are available through the documented APIs. Their pure evaluators have representative coverage. Several effects, including snow and plumes, were checked numerically and were not part of the reel. The preview path, the 8-bit capability fallback, a full 60 fps reel and remote cloud rendering were not profiled in this phase. Independent review was unavailable after the reviewer hit its service usage limit. Local code review, render evidence and automated checks define the verification scope.

Camera clearance uses authored AABBs. The visibility planner can report that no fixed sightline works. Depth blur is limited by opaque depth and motion blur uses a supplied screen direction. Ground occlusion is a soft approximation. Whole-scene collision, volumetric simulation, per-object motion vectors and cross-driver byte equality remain outside the validated behavior.

## Phase 3 animation engine

Implemented 2026-11-27 (Asia/Colombo), on the existing Phase 1/2 architecture. New frame-derived APIs support constrained pose evaluation, quaternion interpolation, curves, masked override/additive layering, ownership conflict detection, state transitions, root travel, speed adjustment and proportion-aware contact schedules. The existing FK, skeleton and arm IK were retained.

Motion coverage: idle, walk, fast walk, run, sprint, starts/stops, stepping turn, jump/landing, crouch, bear crawl, authored ladder, low stairs both directions, sit/stand, 17 acting gestures, breathing/blink/gaze/mouth motion, pickup/replace, carry, door open/close, phone, book, push/pull, equipment, handshake and handoff. Attachment tracks preserve world transforms at grasp, release and ownership transfer. Recipes expose positional and wrist-orientation residuals. Coverage means reusable authored motion, not automatic navigation or general collision avoidance.

### Changed files and modules

Paths in the first rows are relative to `engine/src/v5`.

| File | Completed role |
| --- | --- |
| `motionCore.ts` | Time validation, bounded easing, quaternion pose interpolation, Hermite curves, explicit masks and additive/override ownership |
| `legIK.ts` | Constrained leg targets and fixed-iteration sole-offset correction without stretching |
| `locomotion.ts` | Four speed-aware gaits, eased travel, curved paths, stance/swing contacts, torso and arm secondary action |
| `motions.ts` | Static/support motions, turn, jump, sit/stand, bear crawl and ladder |
| `stairs.ts` | Low-riser ascent/descent and corresponding ground query |
| `acting.ts` | Sparse gesture layers, emotion, breathing, blink, gaze and speaking mouth amplitude |
| `interactions.ts` | World hand IK, attachment ownership tracks and single/pair contact recipes |
| `motionTimeline.ts` | State windows, speed, transitions and contact-aware leg re-solving |
| `motionDiagnostics.ts` | Limit, length, velocity, continuity, ground, foot/support slip, arm swing, root and attachment diagnostics |
| `Character.tsx`, `PremiumCharacter.tsx` | Optional mouthOpen expression; prior appearance retained when absent |
| `engine/src/videos/AnimationV5Showcase.tsx` | 13 four-second motion/contact shots with front, side and three-quarter views |
| `engine/src/videos/AnimationV5Library.tsx` | Seven support/interaction shots and nine paired acting shots |
| `engine/src/Root.tsx`, `engine/scripts/render-demo.mjs` | Three composition registrations and silent-demo export allowlist |
| `engine/tests/motion.test.cjs` | 20 additional motion regressions; existing 19 tests preserved |
| `engine/scripts/measure-motion.cjs` | Reproducible quantitative motion sweep after test compilation |
| `tools/verify_v5_animation.py` | Decoded-frame metadata and ordered 10fps sequence strips |
| `tools/assemble_v5_phase3.py` | Verified range assembly retaining source clips and provenance manifests |
| `docs/V5_ANIMATION_PLAN.md`, `docs/V5_ANIMATION.md` | Design/evidence ledger and complete public motion API/authoring guide |
| `docs/V5_ARCHITECTURE.md`, `V5_HANDOVER.md`, `V5_IMPLEMENTATION_STATUS.md`, `V5_VISUAL_STANDARDS.md`, `V5_ASSETS.md`, `rules/ACTION-LIBRARY.md` | Architecture, handover, status, visual acceptance, prop contacts and action catalog |

### Automated evidence

39 tests pass, including the original 19 compatibility/foundation/asset tests. Strict TypeScript passes. Logs: `docs/evidence/phase3-tests.log`, `phase3-typecheck.log`. No dependencies or legacy renderer files changed. Tests cover quaternion wrap, joint ownership, FK lengths, cast/gait contacts, frame seeking and fps equivalence, support motion continuity, attachment transitions under yaw/scale, all interaction recipes, pair sequences through release, intentional anomaly injection, stairs and timeline boundaries.

`phase3-motion-validation.json` records 6,384 samples at 60 fps over 26 sequences: four cast proportions × four gaits, eight support motions and two stair directions. No configured anomalies were reported. Maximum sole-target residual was 0.010944802 world units, maximum planted sole speed 2.24e-13 units/second, and maximum sole-center penetration 5.42e-16 units. Shoe-corner penetration is separately checked by diagnostics at the documented .012-unit tolerance; the center metric is not a complete mesh collision measurement.

Review and rendering exposed defects that were corrected: sparse acting masks resetting gait arms; floating-point easing outside 0–1 at handshake release; unbounded requested wrist rotations without orientation residual reporting; pair contact metadata left in local coordinates; stair descent toe penetration; sprint support height incorporating swing lift; crawl framing; foreground foliage hiding side-view feet; and a door target inside the leaf. The door regression was observed failing before its fix (`phase3-tests-before-door-fix.log`).

### Final contact and staging corrections

The door reach required a second correction after full-resolution review: local pose interpolation could arc the wrist through the leaf despite clear endpoint targets. The recipe now interpolates a world-space approach target, keeps the wrist at door-local z <= -.19 in the tested sequence, and stages the hinge at z=.8 with its grip at local z=-.24 (scaled by character height). `phase3-door-arc-before-fix.log` retains the failing regression. Celebration staging also received wider actor spacing and wider camera framing to avoid hand/head overlap while keeping raised hands in frame.

### Rendering and visual evidence

Final exports are in `99-exports/v5/phase3`. Both are silent H.264/yuv420p at 1080 × 1920. FFprobe decoded every frame, and all 29 shots were inspected in ordered 10fps sequence strips. Corrected shots were inspected again after assembly; a full-resolution door detail confirmed the partial-reach fix. The review ledger is `docs/evidence/phase3-visual-review.md`.

| Validation | Verified result |
| --- | --- |
| `AnimationV5Showcase.mp4` | 52.000 seconds, 1,560 decoded frames, 30 fps; front/side/three-quarter locomotion and coordinated interactions |
| `AnimationV5Library.mp4` | 55.000 seconds, 1,650 decoded frames, 30 fps; support motions, props and all 17 gestures |
| `60fps-smoke.mp4` | 2.000 seconds, 120 decoded frames, 60 fps; full vertical resolution; 26.29s measured GPU render |
| Software fallback | SwiftShader (`swangle`) rendered at half-resolution; frame 30→1554→30 and 60→3108→60 returned identical repeat hashes |
| 30/60 fps equivalence | Software PNG hashes identical at 1.0 and 51.8 seconds; exact comparisons in `phase3-render-determinism.json` |
| Backward appearance | `CharacterV5Demo` software frame 30 still matches archived SHA-256 `fc3563c7a7f8b327f68873c0dcd16be4352337e1b35de66b68e4662169e32267` |

The main GPU render initially failed near handshake release because of an easing weight just outside 0–1. The bounded easing fix and regression resolved it. A subsequent complete base render took 559.43s with two workers while another render was running. The overlapping library job failed with Chromium `Page.bringToFront Session closed` and a 33000ms timeout; the exact failure is retained in `phase3-library-failed.log`. Resource contention was suspected but not proven. Sequential fresh-browser library ranges 0–839 and 840–1649 with one worker completed in 184.83s and 239.19s. Do not interpret these overlapping-load measurements as an isolated performance benchmark.

Only changed shots were rendered again: side walk 120–239, sprint 360–479, sit/stand 600–719, door 1080–1199, and library celebration 1380–1469. The four main patches took about 21–26s each; the final library patch took 20.55s. `tools/assemble_v5_phase3.py` trims exact decoded frame ranges and re-encodes at CRF18. The library's original two parts were first concatenated losslessly. Original exports, patch manifests, logs and final provenance manifests are retained. Final assembled videos have one additional lossy encode; they are not byte-identical to a fresh single-pass Remotion export.

No full Phase 3 60fps reel, full software-rendered reel, remote/cloud render or real-time playback inspection is claimed. Ordered decoded sequence review and the documented smoke tests define the rendering validation scope.

### Remaining limits

There is no full-body or prop mesh collision solver, articulated finger grip, arbitrary terrain/ladder/chair recognition, cloth simulation, imported mocap, speech phoneme synchronization or ballistic release. Crawl is a bear crawl; stairs and ladder require matching authored support geometry. Generic state blends cannot preserve a planted foot between unrelated paths. Wrist orientation may remain constrained even when position is reached; callers must inspect orientationError. Existing authored cast/gait samples passed, not every possible custom proportion or speed. GPU long-session behavior and actual cloud execution remain unverified. The original V4 audio mix is still missing; the new engine demonstrations intentionally contain no audio.

The earlier phase records below retain their original test counts and measured evidence.

## Phase 2 graphics and assets

- Extended `Character` with an opt-in premium appearance backed by the existing rig, skinned torso, joint limits, FK and sockets. Curved limb surfaces share the evaluated joints. Hands have palms and thumbs, feet have flat-bottom shoes, and modeled features follow the head through turns. Added four hair styles, five expression moods, configurable gaze and blink, and historical, modern and futuristic costume details.
- Added four authorable character profiles with individual palettes and proportions. Scenes include a younger student, an older curator and two distinct adult builds.
- Added 20 procedural assets in 12 categories, with uniform instance transforms, semantic material overrides and named socket anchors. Added 11 surface families, deterministic grain, and external texture support.
- Added ten authored sets and six coordinated themes. `PremiumV5Showcase` uses all ten sets with two cast members per shot, wrist-held objects, contact shadows and deterministic camera and pose changes.
- Visual review led to wider framing, smaller lateral gestures, roof gables and ridge caps, a flatter costume sash, simpler shoe silhouettes and clearer equipment placement. Sequential rendering then exposed an R3F primitive disposal bug. The fix keeps manually owned geometry disposable throughout scene changes.

| Phase 2 files | Role |
| --- | --- |
| `Character.tsx`, `PremiumCharacter.tsx`, `characterPresets.ts` | Existing character integration, premium anatomy and cast presets |
| `surfaceDefs.ts`, `surfaces.tsx` | Typed material definitions and owned procedural maps |
| `assetCatalog.ts`, `Assets.tsx` | Recipes, part geometry, material slots and anchors |
| `environments.ts`, `Environment.tsx`, `themes.ts`, `scene.tsx` | Authored staging, layered sets, theme presets and rim lighting |
| `PremiumV5Showcase.tsx`, `Root.tsx`, `render-demo.mjs` | Scene reel, composition and silent video export |
| `premium.test.cjs` | Socket transforms, surface options, grounded presets and catalog references |
| `V5_ASSETS.md`, `V5_HANDOVER.md`, `rules/ACTION-LIBRARY.md` | Authoring and maintenance guidance |

TypeScript passes and all 19 automated tests pass. The legacy-source guard still succeeds. The Phase 1 reference frame 30 matched its archived PNG hash under software WebGL. A separate review reproduced stale R3F transform state when a part switched recipes and identified a gable centering error under yaw. Both were fixed. Post-review lab and factory stills matched their pre-review hashes. Phase 2 frame and video evidence is in `99-exports/v5/phase2`.

The delivered `PremiumV5Showcase.mp4` is a silent 20-second H.264 video at 1080 × 1920 and 30 fps. FFprobe decoded 600 frames. The Intel GPU ANGLE render with concurrency 2 took 145.89 seconds, including time spent rendering parallel software test stills. The ten midpoint frames decoded from the MP4 were inspected for framing, geometry, prop placement, texture placement and visual continuity. The resulting `showcase-contact.png` shows every set. SwiftShader loaded the premium scenes and reproduced lab frame 30 exactly after seeking to frame 570 and back. The full export exercised repeated scene teardown and geometry replacement.

Phase 2 authored limits include fixed set layouts, static mechanisms, alpha-blended glass, direct lighting, and authored contact shadows. The library has no general collision system, full finger rig or cloth simulation. Hosted rendering and long-session GPU memory behavior remain unverified. The original V4 audio file remains absent.

## Phase 1 reference

Updated 2026-11-27 (Asia/Colombo). Phase 1 foundation implemented; evidence and limitations below define validation scope.

## Completed

- Extracted the delivery ZIP without changing it; inspected all supplied rules/docs, repository files, reusable graphics components, V3 example and V4 benchmark source.
- Retained existing Three.js/R3F/Remotion architecture. Added V5 alongside V4 without migrating existing productions.
- Added pure typed 18-joint skeleton, configurable normalized proportions, parent transforms, bounded joints, fixed bone lengths, FK, analytic two-bone IK, arm IK and residual reporting.
- Added named and custom hand/foot/headwear/clothing sockets, full world-transform inheritance, pose definitions and frame-rate-independent random-access evaluation.
- Added real 3D character geometry, a single linearly skinned bean torso, outline hull, expressive face, outfit/palette customization and accessory slots. Lantern and satchel remain attached in the showcase.
- Added composition-sized scene canvas, camera/light interfaces, world layers and DOM overlays. Existing canvas puppet and 2.5D components remain available.
- Added portable still/video tooling, exact version pins, asset manifest/preflight, Windows bootstrap/Chromium extraction repair, output manifests and reproducible verification tooling.
- Created all four required documents plus plan, evidence and action-library entry.

## Measured validation

| Check | Result |
|---|---|
| Original install | `npm ci`: 204 packages installed; no peer-dependency bypass. |
| Windows bootstrap | Fresh install, reproduced/repaired incomplete Chromium extraction, typecheck, all 15 tests and Main still passed. |
| Original and final TypeScript | Pass (strict source configuration). |
| Core automated tests | 15 passing: skeleton, transforms, constraints, proportions, sockets, IK, frame order/fps, demo continuity/contact, torso skinning, legacy hashes, renderer validation, missing assets. |
| Baseline | Main still plus NvidiaV4 frames 45/210/330/480/630 rendered in headless Chromium. |
| Legacy source | All original production/components/example/Main/index files byte-identical; only Root registration extended. |
| V4 render comparison | Four exact images; frame 45 differs by 1 channel value in 1 of 147456 pixels. Tolerance asserted by verification tool. |
| Full V5 video | H.264 yuv420p, 1080×1920, 30 fps, 240 decoded frames, 8.000 s video. Software `swangle`, concurrency 2, 442.64 s measured including bundle/encoding. |
| Full 60 fps encode | H.264 yuv420p, 1080×1920, 60 fps, 480 decoded frames, 8.000 s, Intel GPU `angle`, concurrency 2; 50.55 s measured. Also retained 12-frame software 60 fps smoke clip (15.44 s measured). |
| 30/60 visual equivalence | PNGs at 1, 3 and 5 s are SHA-256-identical between 30 and 60 fps. |
| Repeat/seek | V5 frame 30 rendered before and after frames 150/90: exact same PNG hash. Unit tests cover all 480 demo samples for contact/continuity and corresponding 30 fps states. |
| GPU option | `angle` V5 frame 30 rendered successfully; backend inspection confirms Intel Graphics/D3D11. Software backend confirmed SwiftShader. HeadlessChrome 123.0.6312.86. Software and GPU pixels need not match bitwise. |
| Encoded visual QA | Exact frames 0/30/60/90/120/150/180/210 extracted from final MP4; full 1 fps contact sheet inspected. Front/profile/three-quarter, pose changes, feet and attachments visible. |
| Missing V4 audio | Original asset absent. Audio-enabled probe stalled at 0 rendered frames and was stopped; new preflight exits immediately with a clear missing `public/mix.wav` error. No narrated V4 export claimed. |
| Independent review | Could not execute: reviewer service usage limit. Local code review performed instead. |

The full demo originally received a silent AAC track from Remotion. It was removed by video stream copy (no video re-encode); the delivered demo is intentionally silent and exactly 8 s. The script now explicitly mutes only the two demonstration compositions. V4 audio is never silently replaced or muted.

## Delivered artifacts

- `99-exports/v5/CharacterV5Demo.mp4` — full software-rendered 30 fps demonstration.
- `99-exports/v5/CharacterV5Demo60.mp4` — full GPU-rendered 60 fps demonstration.
- `99-exports/v5/contact-sheet.png`, `contact-sheet-60fps.png` — exact-frame QA sheets of both encoded videos.
- `99-exports/v5/60fps-smoke.mp4` — 12-frame format smoke test.
- `99-exports/v5/stills/` — reviewed source stills; `repeat/`, `fps60-stills/` — determinism evidence.
- `99-exports/baseline/` and `99-exports/compatibility/v4/` — before/after V4 evidence.
- `docs/evidence/verification.json` — checked stream data, hashes, repeat/fps comparisons and V4 pixel differences. `*.probe.json` — full ffprobe output.
- `docs/evidence/v4-source-hashes.json` — original source inventory hashes. Render directories contain manifests with actual frame time/hash/backend settings.
- `docs/evidence/v4-audio-probe.log`, `v4-missing-audio.log` — stalled original probe and explicit preflight error. `windows-setup.log` records bootstrap validation.

Early `99-exports/v5/checks/` stills contain the superseded two-piece torso. They are iteration evidence, not the delivered look. The older `contact-sheet/sheet_00.jpg` came from the existing interval-sampling utility; use `contact-sheet.png` for exact frame labels.

## Changed-file inventory

| Path | Change |
|---|---|
| `engine/src/v5/rig.ts` | New rig types, dimensions, constraints, FK, transforms and sockets. |
| `engine/src/v5/ik.ts` | New analytic solver and constrained arm adapter. |
| `engine/src/v5/animation.ts` | New poses, blending, pure demo/character evaluation. |
| `engine/src/v5/torso.ts` | New procedural bean mesh and deterministic CPU skinning. |
| `engine/src/v5/Character.tsx` | New character, facial geometry, clothing, attachments and resource lifecycle. |
| `engine/src/v5/materials.tsx` | New palette and local texture hook. |
| `engine/src/v5/scene.tsx` | New scene/layer/camera/light interfaces. |
| `engine/src/videos/CharacterV5Demo.tsx` | New 8-second studio demonstration. |
| `engine/src/Root.tsx` | Added V5 30/60 compositions; old metadata unchanged. |
| `engine/package.json`, `engine/package-lock.json` | Exact existing version pins and test/render scripts; no runtime upgrades. |
| `engine/tsconfig.test.json` | Compile pure TypeScript modules for Node tests. |
| `engine/tests/rig.test.cjs` | Hierarchy, kinematics, sockets, deterministic timelines, skinning tests. |
| `engine/tests/compatibility.test.cjs` | Legacy-source and portable-renderer checks. |
| `engine/tests/assets.test.cjs` | Missing/available required asset behavior. |
| `engine/scripts/stills.mjs` | Replaced Linux-only assumptions; browser reuse, validation, timing/hash manifest. |
| `engine/scripts/render-options.mjs` | Backend selection, browser override/cloud lookup. |
| `engine/scripts/render-demo.mjs` | Full/partial H.264 export, honest progress, manifests, demo-only mute. |
| `engine/scripts/assets.mjs`, `engine/render-assets.json` | Required production-media validation before video render. |
| `engine/scripts/graphics-report.mjs` | Runtime/CPU/WebGL renderer evidence. |
| `engine/remotion.config.ts` | Explicit browser override with missing-path error. |
| `00-setup/setup-v5.ps1` | Portable Windows graphics bootstrap and extraction repair. |
| `tools/verify_v5.py` | ffprobe/pixel/hash verification and exact-frame contact sheet. |
| `rules/ACTION-LIBRARY.md` | Registered V5 components/poses alongside existing entries. |
| `.gitignore` | Excluded dependency/build/log directories for future Git initialization. |
| `docs/V5_ARCHITECTURE.md`, `V5_PLAN.md`, `V5_HANDOVER.md`, `V5_IMPLEMENTATION_STATUS.md`, `V5_VISUAL_STANDARDS.md` | Architecture, plan, public contracts, decisions, validation scope and exact next-session instructions. |
| `docs/evidence/*`, `99-exports/*` | Generated audit records and render artifacts described above. |

## Remaining work and limits

This is a validated character/graphics foundation, not the entire cinematic engine upgrade. Remaining: production walk/run/terrain contact, leg IK adapter, quaternion blend/retargeting, collision-aware reach and props, fingers, larger facial/outfit library, hair/cloth secondary simulation, richer shading/contact shadows/DOF, audio reconstruction, memory soak testing and actual cloud execution. `solveTwoBone` supports leg geometry, but no production leg controller is claimed. `useLocalTexture` is an extension hook; the showcase uses procedural geometry and bundled fonts rather than external image textures.

Cross-driver bit-identical images are not promised. Demonstrated exact repeatability is within this pinned software backend. Legacy resource leaks/caches were not silently fixed. Arbitrary extreme proportions and extreme joint combinations can still cause self-intersection; authored poses and review remain required. V5 APIs do not automatically convert old billboard poses.

## Execution rulings

- The workspace was an archive, not a checkout: extracted in place, preserved archive, no worktree/commit ceremony.
- The user's detailed implementation mandate and master prompt's no-technical-questions rule supplied authority to execute the additive architecture; no extra design approval was required.
- Windows had no Bash executable: inspected the Linux setup scripts and implemented/tested Windows graphics setup. Voice tool installation was outside this foundation task.
- Kept the existing renderer and legacy sources; new V5 modules own new behavior. No upgrade to newer Remotion/Three APIs.
- Reviewer usage failure did not stop implementation; local review and executable evidence are recorded without pretending independent approval.


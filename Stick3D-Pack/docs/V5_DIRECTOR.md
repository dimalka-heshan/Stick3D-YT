# V5 director and production contract

Phase 5 adds a versioned production specification and a shared renderer over Phases 1–4. It does not replace the rig, motion engine, asset library or cinematic scene adapter. No dependencies were added.

Phase 6 extension: optional media.audio/media.words now drive ProductionMedia. Captions require aligned words and use actual output fps/dimensions. The render wrapper validates/muxes the premixed soundtrack; use it for exported audio. Quality accepts preview/standard/cinematic as well as legacy cinema/hero. Material keys must belong to the selected asset. See V5_RELEASE.md for exact contracts and measured evidence.

## Entry points

| File | Public interface and purpose |
| --- | --- |
| engine/src/v5/sceneSpec.ts | ProductionSchema, ProductionInput, Production, StoryScene, StoryShot, TargetRef, SpecIssue, parseProduction(unknown) |
| engine/src/v5/director.ts | compileProduction(unknown), DirectedProduction type, vectorTrack(keys,time) |
| engine/src/v5/sceneValidation.ts | preflightProduction(compiled), assetBounds(asset,transform,anchor), QualityIssue |
| engine/src/v5/DirectedProduction.tsx | DirectedFilm({spec}), DirectedProduction({id}), DirectedScene; three example composition wrappers |
| engine/src/v5/concepts.ts | circuitState(keys,time): switch angle, physical handle position and powered state |
| engine/src/v5/ConceptVisuals.tsx | CircuitVisual: freestanding low-voltage circuit model, charge markers and bulb |
| engine/src/v5/productions.ts | PRODUCTIONS and ProductionId; three original stories as data |
| engine/scripts/preflight-director.cjs | run(id,reportPath), compile fresh source, evaluate full timeline, write normalized spec and report, throw on errors |
| tools/verify_v5_production.py | image_metrics, validate_metadata, inspect_video; complete decode and chronological visual inspection artifacts |

The compiled director exposes spec, rigs, actorAt(id,seconds), objectAt(id,seconds), targetAt(ref,seconds), shotAt(scene,shot,seconds,aspect), lightingAt(scene,seconds), allShots, cameraAdjustments and evaluate(frame,fps,aspect). Returned state is for reading/rendering; author changes in the specification and recompile. Spec objects are parsed/copied, and author input is not mutated.

Actor evaluation retains only the most recent sample per actor. This bounded cache avoids repeated IK work when several camera, prop and validation queries address the same timestamp; it never accumulates a film's frames. Public actor samples are copied, while shared rigs remain read-only. Random-access and mutation-isolation regressions cover the contract. Corrected mystery frames 225 and 540 remained pixel-identical after this optimization, including a repeated seek.

## Creative-director workflow

An AI creative director is the author of structured story data. There is no external AI API, prompt-to-film neural model or invented vision service hidden in this runtime. Read the story, write a beat sheet, choose a visible cause/action/reaction for each objective, and author ProductionInput. The deterministic runtime translates these choices into existing motion and graphics APIs. Intent-driven shot defaults and whole-take camera planning assist staging. They do not understand prose or certify that an audience understands a story.

Before authoring, consider three visual approaches per beat and record the chosen composition in the production ledger. A concept demonstration should show the manipulated cause and its observable consequence in the same spatial context. A mystery needs an initial clue, a reaction and an intelligible reveal. Historical examples may be fictional; do not invent factual provenance.

For narrated work, retain prep_voice.py, real word timing, captions and the existing sound pipeline. These three tests deliberately use no narration, captions or audio. This isolates visual storytelling and does not imply that the missing legacy mix.wav has been repaired.

## Schema version 1

All coordinates use the established +Y-up, +Z-forward world; all time is absolute production seconds except camera keys, which are shot-local seconds. Dimensions remain 1080 × 1920; fps is 30 or 60. Boundary times must land on output frames. Scene and shot windows are contiguous half-open [start,end) intervals.

- Production: version=1, id, title, context, duration, fps, quality, captions, actors, objects, scenes, continuity, optional extensions.
- Actor: persistent id/profile, initial position/yaw, positive uniform scale, optional period/body-color appearance overrides, travel, gestures and reaches. Effective proportions scale the rig itself, avoiding double scaling of contact distances. Appearance never belongs to a shot.
- Travel: start/end, gait (walk/fastWalk/run/sprint), speed, optional turn. Plans chain from the previous final root and heading. Before travel starts and after it ends, its endpoint pose holds with breathing/acting. This schema does not wrap every older motion recipe; sit/stand/jump/climb and pair interactions remain available in the Phase 3 API and require an explicit future typed action adapter.
- Gesture: named existing gesture, window, intensity and optional gaze. Gesture windows cannot overlap for one actor; head/breathing and contact resolution remain layered. A contact owns its arm after the gesture. Body acting does not own leg contacts.
- Reach: side, start/end, ramp; either vector keys and actor/world space, or a concept ID. Concepts supply exact moving handle coordinates. Pose interpolation enters/exits the contact to avoid straight-arm IK pole flips. Full-contact residuals are checked; entry/exit is deliberately a reach, not a claimed locked grip. The director uses neutral local wrist orientation, not a forced potentially unreachable world orientation.
- Object: persistent id/asset, position/rotation/scale, named asset anchor, materials, optional heldBy, ownership events, supportY/supportObject, solid flag and practical light. Initial held position is a local socket offset; otherwise it is world space. Ownership events capture the world transform before switching owner. Release holds the last world transform and requires an authored support. It is not a ballistic drop.
- Object orientation defaults to socket. Explicit upright uses the same evaluated grip position with authored world rotation and scale, suitable for a freely hanging lantern. It is a positional contact convention, not finger or wrist biomechanics. There is no ownership double binding; an implicit heldBy at time zero cannot be combined with another event at zero.
- Scene: id/window/objective, environment, actor and object IDs, lighting/lightingTo, optional lightAdjustment, obstacles, effects, concepts, shots and continuityReason. Set/cast/object-list/light changes need a written visible reason. The runtime never resets global actor state at the scene boundary.
- Lighting adjustments: keyOffset, fillIntensity, ambient, exposure. lightingTo smoothly blends over the scene window; shot changes preserve the lighting timeline.
- Shot: id/window/intent/motivation, subject, protected action points, optional focus/camera/transition/axisBreakReason. Intent is establish/action/detail/reaction/suspense/reveal; it supplies defaults, not story templates.
- Target: actor + root/body/head/handL/handR, object + optional local offset, or explicit world position. The head target is the head top for crop protection. Add several points around the important object, not just its center.
- Camera: existing V5 size, angle, eye, anchor, heading, bounded handheld, easing and local keys; optional autoFrame. Authored keys are preserved unless autoFrame is explicitly enabled. Absent camera uses intent defaults and deterministic coverage search. It tries fixed distance factors and headings across every output frame, records the chosen correction, and never changes heading midway through a shot. Failed search leaves the shot for preflight to reject.
- Transitions: all Phase 4 kinds. Non-cut transitions occupy the start of the incoming shot. Their outgoing lens/path holds its endpoint while subject/eye/focus continue following production time. Every visible outgoing view is validated, including its authored obstructions.
- Effects: existing bounded particle kinds, absolute start/duration, seed, count, extent, wind, origin and strength. Density ramps in over .4 seconds. No accumulated simulation.
- Continuity: maximum root/prop speed and optional story-axis endpoints. A camera crossing needs axisBreakReason. Match cuts require focal-point screen positions within .12 normalized units.
- Extensions: preserved opaque metadata only; no executable plugin behavior is implied. Add a typed discriminated union and renderer/evaluator/tests for new runtime capabilities.

Strict unknown-field rejection catches typos. Catalog IDs are actual enums. Socket validation uses own properties, not inherited JavaScript names. IDs for shots/concepts are unique across the production. Missing references, invalid timing, conflicting reach/gesture windows and ambiguous ownership produce path-based errors, not fabricated assets.

## Runtime validation and correction

Run preflight before rendering, even for a partial range: it checks the complete production at its actual output fps. The render wrapper enforces this for all four registered Phase 5 compositions. It writes the normalized specification beside the report so the evidence identifies the reviewed data.

Errors include invalid schema/reference/time/transition, limb length/constraint/contact/velocity/root defects, out-of-frame protected points, authored view obstruction, actor body overlap, torso intersection with a solid prop, invalid support, distant hand ownership and excessive prop speed. Declared floor height follows the actor's initial y; author a matching set surface. Do not misrepresent an uneven floor as flat.

Collision checks use conservative envelopes. Authored scene AABBs are treated as solids. Catalog asset bounds use rotated part corners. Environment asset envelopes warn on torso overlap; arches are excluded because a single bounding box fills the opening. Set part walls, all limbs and complex self-collision are not automatically certified. Add precise obstacle proxies for walls/door openings and inspect interactions. This is a preflight, not collision-response/navigation physics.

Camera auto-framing is the only automatic visual correction. It is explicit in cameraAdjustments and does not change source data. No asset, identity, speed, object placement, clothing, material, action or storyline is silently substituted. Report warnings for review; errors stop video export.

## Adding a production

1. Read MASTER-PROMPT and rules/V5-PRODUCTION.md, then the current V5 handovers.
2. Author a module exporting a constant satisfying ProductionInput, or validate incoming JSON with parseProduction. Reuse catalog IDs, persistent identities and absolute times. Keep a visible cause for changes.
3. Export a React composition returning <DirectedFilm spec={myStory}/>. Register dimensions/fps/duration in Root. The component compiles at the actual composition fps, including 60 fps.
4. Compile the same specification at that fps and run preflightProduction before the export command. For a new registered ID, extend the explicit preflight manifest in preflight-director.cjs and render-demo.mjs. Do not bypass this step by treating it as a legacy composition.
5. Render representative stills, including action contact, darkest light, strongest glow and the frame before/after each cut. Correct authoring data.
6. Render full video, run verify_v5_production.py with the normalized spec, inspect all ordered strips and full-resolution spot checks. A changed scene requires a partial render and verified range assembly.
7. Record machine evidence separately from visual judgments. For narration, additionally validate real audio and captions.

Example commands from engine:

~~~powershell
npm test
npm run typecheck
node scripts/preflight-director.cjs ScienceV5
$env:STICK3D_GL='angle'
$env:STICK3D_CONCURRENCY='2'
node scripts/render-demo.mjs ScienceV5 ../99-exports/v5/phase5/ScienceV5.mp4
node scripts/render-demo.mjs HistoryV5 ../99-exports/v5/phase5/HistoryV5.mp4
node scripts/render-demo.mjs MysteryV5 ../99-exports/v5/phase5/MysteryV5.mp4
~~~

From project root:

~~~powershell
python tools/verify_v5_production.py 99-exports/v5/phase5/ScienceV5.mp4 99-exports/v5/phase5/ScienceV5.mp4.preflight.spec.json 99-exports/v5/phase5/science-qa
python -m unittest discover -s tools -p test_verify_v5_production.py -v
~~~

Use swangle explicitly for software rendering. Do not silently switch backends after failure. Full local headless rendering is validated separately in the status/evidence files; cloud execution is not.

## Inspection contract

FFprobe counts all decoded frames and checks dimensions, codec, pixel format, average fps and duration. FFmpeg then decodes every frame with failure-on-error and writes frame MD5s. Six-per-second samples generate one chronological strip per shot, including neighbors at boundaries, and a one-per-second overview. Numeric sheet filenames cannot escape the output directory through AI-authored scene IDs.

Measurements include luma, contrast, near-black/near-white fractions and successive sampled-frame difference. Excessive exposure or large unmotivated changes generate warnings. These thresholds are heuristics; a correctly exposed frame can still hide a face, and a meaningful hard cut can create a large difference. The pipeline records visual_review as pending until an actual reviewer records observations separately. It does not claim semantic understanding, full mesh collision coverage, real-time playback inspection or audio listening.

## Next work

Add typed adapters for the remaining Phase 3 motion recipes without resetting production time; add explicit prop-motion/support tracks for release/handoff beyond the current captured-transform model; add limb/mesh collision and scene-part visibility proxies; test a changing set through a dissolve; test a complete 60 fps and full software export; validate cloud/Linux. A narrated production additionally needs real voice/caption synchronization. Vision review remains optional and unavailable as an automated external service here.


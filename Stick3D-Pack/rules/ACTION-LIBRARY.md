Hybrid routing: prioritize the current MASTER-PROMPT, docs/V5_CAPABILITY_MANIFEST.md and docs/V5_PRODUCTION_WORKFLOW.md. Use optional licensed assets, procedural graphics and custom production TSX through the shared engine; no fixed templates or reuse quota. Validate and visually refine actual output.

Release routing: use [V5_RELEASE.md](../docs/V5_RELEASE.md) for quality profiles, media integration and final export validation.

V5 routing: For new V5 productions, read [V5-PRODUCTION.md](V5-PRODUCTION.md) and [V5_DIRECTOR.md](../docs/V5_DIRECTOR.md). The current director uses persistent story data, full-frame preflight, 1080x1920 at 30/60 fps and encoded-sequence review. The legacy rules below remain for V4 and for audio/captions where applicable.

# ACTION LIBRARY (what exists; extend and log new entries)

## V5 Phase 5

- `ProductionInput`, `parseProduction` and `compileProduction` express and evaluate persistent cast, props, global-time motion, contact targets, lighting, shots and continuity. `DirectedFilm` renders an authored specification through the existing V5 components.
- `preflightProduction` checks every output frame. `preflight-director.cjs` enforces it for registered director exports; `verify_v5_production.py` decodes media and creates inspection strips. Human/assistant visual review remains a separate recorded step.
- `CircuitVisual` and `circuitState` share switch contact coordinates and a stylized closed-path lamp response. First uses: the three 30-second `ScienceV5`, `HistoryV5` and `MysteryV5` productions. See [V5_DIRECTOR.md](../docs/V5_DIRECTOR.md) for interfaces and extension steps.

## V5 Phase 4

- `camera.ts` and `composition.ts` supply shot presets, tracking, lens and focus keys, fixed sightline planning, portrait-safe projection and composition measurement.
- `CinematicScene`, `CinematicLights`, `EnvironmentalParticles`, `ElectricArc` and `CinematicTransition` add optional lighting, focus, atmosphere and edit cues. First use is `CinematicV5Showcase`, which follows a carried lantern through a storm, a sunset courtyard and a laboratory. See [V5_CINEMATICS.md](../docs/V5_CINEMATICS.md).

## V5 Phase 3

- `locomotion.ts`: proportion-aware idle-to-walk/fast-walk/run/sprint travel, eased starts/stops, curved paths and world stance locks. `motions.ts`: idle, crouch, sit/stand, anticipation/jump/landing, stepping turns, bear crawl and authored ladder. `stairs.ts`: low-riser ascent/descent with matching ground queries.
- `acting.ts`: talking, pointing, waving, looking, thinking, surprise, fear, anger, happiness, sadness, confusion, exhaustion, celebrating, explaining, listening, reaction and idle; sparse joint masks, breathing, blink, gaze and mouth opening.
- `interactions.ts`: pickup/replace, carrying, phone, book, door handle, push/pull, equipment, handshake and handoff. Explicit world contacts and constrained wrist residuals; general attachment ownership tracks capture offsets at grasp/release.
- `motionCore.ts` and `motionTimeline.ts`: curves, quaternion pose blending, additive layers, ownership checks, root motion and timed state transitions. `motionDiagnostics.ts`: contact, velocity, ground and continuity checks.
- First uses: `AnimationV5Showcase` (52 seconds, 30/60 fps), `AnimationV5Library` (55 seconds, 30 fps). Contracts and extension instructions: [V5_ANIMATION.md](../docs/V5_ANIMATION.md). These are authored contact recipes, not automatic scene navigation or mesh collision.

## V5 Phase 2

- `Character` accepts premium hair and historical, modern or futuristic costume details through the existing articulated rig. `characterPresets.ts` supplies four cast profiles and the showcase uses frame-driven gaze, blinks and arm gestures.
- The procedural asset catalog, surfaces, ten environments and six themes are documented in [V5_ASSETS.md](../docs/V5_ASSETS.md). `PremiumV5Showcase` first uses the catalog, including wrist-mounted lanterns in the forest and archive, and folios in the other sets.

## V5 Phase 1 (opt-in; legacy exports unchanged)
- `engine/src/v5/rig.ts`: articulated 18-joint hierarchy, configurable proportions, bounded rotations, FK, named hand/foot/hat/chest/back sockets and coordinate transforms.
- `engine/src/v5/ik.ts`: non-stretching two-bone analytic IK and constrained arm adapter with residual reporting.
- `engine/src/v5/animation.ts`: rest, wave, reach, crouch; frame-derived blending and grounded demonstration evaluator. Not a production locomotion/contact solver.
- `engine/src/v5/Character.tsx`: true 3D Stick3D character, single skinned bean torso, expressions, clothing and socket accessories. `CharacterV5Demo` showcases a lantern, satchel, profile and three-quarter views at 30/60 fps.
- `engine/src/v5/scene.tsx`: composition-sized canvas, camera/light interfaces, depth-tested world layers and DOM overlays. Legacy Person/FaceGroup/hand are still available.
## Implemented in engine/src/style/puppet.ts
- Pose params: mood (smile, grin, laugh, shock, worry, gulp, angry, deadpan), arms (down, up, hold, point, head, chest, box, shrug) + armK blend, nerv (tremble > 0.5, blush, brow twitch), sweat (sliding + flung drops), squash (+stretch/-squash), tilt, lookX, flip, hunch, air, walk phase + speed.
- Outfits: suit(+tie), blazer, leather, hoodie, shirt; hair: short, swept, bob, grey; glasses, badge, hat, shoe colour.
## Implemented patterns in examples/NvidiaDemo.tsx (copy, then adapt)
- Jump-back shock (anticipation squash -> stretch air -> landing squash), analytic stair hops + tumble + slide, walk-to-door-reach-open-walk-through, carrying a box (box follows hand with bob), crowd cheering behind a door with camera flashes, quake (throne shake with decay), counters, calendar circle draw, chart line draw.
## To build the first time they are needed (recipe)
- Throw: wind-up (arm back, squash) -> release at hand position -> projectile parabola p = p0 + v t + g t^2/2, spin, impact reaction.
- Pick up / put down: reach (arms: point to object height), grasp frame, object parented to hand with offset, release with settle.
- Eat / drink: object to mouth along arc, mouth opens (laugh/gulp mouth), chew bob 6 Hz small, swallow = throat dip + eyes close.
- Fight: stance, wind-up, strike with extended arm + stretch, hit-stop 3 frames, target knock-back with squash and tilt, cartoon-safe.
- Farm work: dig (arm arc + tool prop), sow (hand scatter + seed sprites), water (can tilt + droplet particles), growth (scale spring on sprout meshes timed to words), harvest (pull + carry basket).
- Fear / cry / celebrate: cower (hunch + tremble + arms head), tears particles, jump with arms up + confetti.
- Sit / stand: pose with chair contact, hips lower, legs bent (add `sit` leg mode to puppet.ts).
- Day->night: sun/moon on arc meshes + sky gradient plane + directional light colour + window glow; stars as small additive Glow sprites with twinkle; lamp glow turns on at dusk.
Add every new pose/prop here with its pose-param names and the scene where first used.
## Added in nvidia-v4 (engine/src/style/extra.tsx + puppet.ts)
- puppet.ts: `armR` / `armL` IK hand targets ([x, y] in puppet-height units, x from body centre, y from feet) + `armRK` / `armLK` blend. Used for: sipping a mug, lifting a crown off the head, carrying it, pushing a domino, holding press cameras / phones.
- extra.tsx helpers: `Cam` (Catmull-Rom camera path, micro handheld <=0.004, impact shake decaying < 0.5 s, FOV kicks), `camAt`, `FaceGroup` + `hand()` (props that stay glued to a puppet's hand).
- extra.tsx props: Arrow3D, Extrude (any outlined polygon), Domino (pivots on its leading edge; chain rule: next starts when angle = asin(gap/h), rest angle = acos(th/spacing)), Globe, Crown, Throne, SpotCone, Curtain, Lectern, Building (lit windows), StreetLamp, StreetSign, Taxi, Hydrant, Bench, Bin, Barrier, PressCam, ChipStack, Card, Dice, HangLamp, Mug, Stars.
- Patterns in videos/NvidiaV4.tsx: cable snap + falling arrow spearing the floor (parabolic drop + rotation + crack decal + debris arcs); mug released into a ballistic arc then a puddle; crown lift -> carry -> place with settle bounce; domino chain + winding small chain + hinged sign flipping up; 240 Hz crown physics sliding off a shaking throne and bouncing on a sphere; whip transition (translateX + blur).




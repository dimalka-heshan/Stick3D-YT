# V5 visual standards

## Environment look-development refinements — 2026-12-02

- Use actual leaf silhouettes and branching in hero foliage; retain coarser/conifer shapes only where the intended species/distance supports them. Reserve the complete windy leaf envelope outside the action corridor and sample the actual terrain for roots.
- Use architectural scale, proud window jambs/sills, cornices, fabric awnings, segmented arches and foreground/middle/background variation. Detail must be visible through the intended lens and support the story.
- Keep material texture size consistent with world proportions. Reduce bark/metal normal strength when it reads as rippled plastic; wet stone is dielectric and should not acquire arbitrary metalness.
- Select lighting and color per setting. Warm stone can separate against cooler atmospheric distance; interiors need deliberate warm practicals and restrained material highlights; neon needs readable neutral surfaces as well as colored emitters; storm backgrounds must retain useful shadow detail.
- Bloom must preserve thin lights without repeated sampling-ring copies. Inspect moving encoded shots, not just static emitter frames. Gaussian bloom does not replace physical glare or motion blur.
- Compare identical composition, frame, backend, scale and camera for art-direction changes. Numerical brightness/change scores are diagnostics; record subjective judgments separately. Current examples/evidence: V5_GRAPHICS_UPGRADE.md.

## Hybrid artistic direction

Use the strongest feasible environment/hero-object fidelity for the actual story. Existing stick identity may contrast with realistically stylized surroundings. Select material-specific PBR maps and coherent image/key lighting, avoid giant texture repeats and primitive hero substitutes, and inspect at the intended close-up resolution. Custom worlds and assets are welcome; no fixed environment/asset count or reuse quota applies. Prefer original compositions, meaningful environmental motion and per-production color. Professional realism is an artistic target, not an automatic property of a PBR shader. Correct weak pictures as well as invalid geometry. See V5_PRODUCTION_WORKFLOW and the evidence/limitations matrix.

Release acceptance also requires the encoded audio/caption checks when sound is present. Check actual onset/boundary frames, not just stream presence. Diagnostic synthetic pulses establish synchronization only; real narration still requires alignment and intelligibility review. Choose an appropriate release quality profile, then inspect the final encoded picture at that profile. See V5_RELEASE.md.

## Phase 5 production acceptance

Every shot needs a stated motivation and protected action points. Preserve the same identities and world timeline across coverage angles. Show cause before reaction: a hand closes a switch, current moves, then the bulb lights; a lantern reaches a beacon before ignition; a reveal explains the previously isolated clue. Avoid relying on captions to explain an invisible action.

Check the actual limb approach and the prop silhouette, not only grip coordinates. Protect head/body/object bounds appropriate to the shot; an intentional insert may crop the actor, but a stray half-face can distract. Inspect dark skin under the final light rig and reduce practical-light hotspots. Luma averages alone cannot identify an unreadable face.

Require full-frame preflight, complete encoded-frame decode, metadata checks, boundary comparisons, chronological six-fps strips and full-resolution contact checks. Record numeric results separately from reviewer observations. No heuristic score is a certificate of cinematic or semantic quality. See V5_DIRECTOR.md.

## Phase 4 cinematography

Choose a camera move for a story action, then protect the performer, contact hand or prop throughout the take. Check a portrait crop with reserved caption and platform overlay regions. Use a single point of attention per shot and depth, negative space or foreground edges to support it. Use projected bounds and authored obstacle proxies to check angles before rendering. Review pans and dolly speeds at the intended fps.

Use key, fill and rim to separate the face and silhouette. Check both dark and bright conditions with the actual post grade. Readable ink, color and material detail take priority over bloom and practical brightness. Anchor characters and furniture with contact occlusion or a filtered cast shadow suited to the shot. Use fog and dust behind the subject where they clarify distance.

Match cuts should preserve a shared focal point, silhouette or gesture across the boundary. Inspect overlap frames of dissolves and frames before and after a reveal. A camera-facing particle or depth smear should never conceal the important action. Keep hero focus blur and grain subtle. Use ordered samples from the encoded file and full-resolution spot checks for highlights, shadow edges and contacts. See [V5_CINEMATICS.md](V5_CINEMATICS.md).

## Phase 3 motion acceptance

Review encoded sequences in temporal order, including reach/release and stance/swing boundaries. A midpoint still cannot prove foot locking, continuity, follow-through or clean disposal between shots. The supplied verification tool decodes 10 samples/second into ordered strips; full-frame count and codec validation come from FFprobe decoding. This is sampled sequence inspection, not a claim of real-time playback or exhaustive pixel collision checking.

Feet should establish contact before supporting weight. Root speed determines stride travel; never independently slide the actor over a fixed walk cycle. Keep bones at constant lengths and joint limits active. Preserve a readable preparation, action and recovery for jumps and gestures. Use small pelvis, torso, head and gaze offsets rather than synchronized whole-body oscillation.

Clear foreground plants and furniture from validation views of the feet. Front, side and three-quarter views should expose contact and silhouettes. Door hands must target the projecting handle, not the leaf interior. Grip origins, supports and the rendered prop must share transforms. Inspect fingers/thumbs and report wrist orientation residuals; positional IK alone does not certify a complete grip.

Diagnostics scale to the character: .02-unit contact residual, .012-unit shoe penetration, .04-unit/second planted slip, 18rad/second joint speed and .30-unit per-sample position jump at default height. Check actual output fps and support heights. These are engineering tolerances, not universal perceptual or biomechanical guarantees. See current measured results and known limits in V5_IMPLEMENTATION_STATUS.md.

The Phase 1/2 visual guidance below continues to apply. Their descriptions of missing motion capabilities describe the earlier implementation; the Phase 3 API reference supersedes those motion limitations.

## Identity and proportions

Keep a large round head, readable eyes and mouth, one broad bean torso, narrow dark limbs, round dark hands and shoes, and saturated clothing. Use geometric depth and warm/cool lighting to model the same character identity. Default standing height is 3.6 world units. `createRig({height, ...lengthRatios})` normalizes all length ratios together; never scale a limb separately to reach a target. Anatomical left is +X in the neutral character (viewer right in a front shot).

Skin and costume geometry must follow the evaluated skeleton. A joint is the shared endpoint of both adjacent segments. The single torso surface blends pelvis, spine and chest transforms. Avoid intersecting separate torso lobes. The head has a real profile; eyes are geometry attached to its front, not a camera-facing decal. Cartoon silhouettes and joint constraints are intentionally stylized, not a medical human model.

## Coordinates and contact

+Y up, +Z forward, +X right; radians; one common world-unit scale. Place the character root at the floor. A neutral ankle is `footHeight` above its sole. The demo analytically offsets its root so both flat soles stay on y=0 while crouching. This is a flat-ground pose demonstration, not automatic foot planting on arbitrary terrain. Shoes have a tiny outline allowance. Supply a visible contact shadow. Limb tubes and joint spheres share the exact FK coordinates, and accessories use socket matrices.

Keep wrist-held props attached through all pose changes and world rotations. Socket offsets use the joint's local axes. Prop orientation inherits the wrist; a hanging or liquid-filled object needs authored wrist stabilization or a future gravity-aware attachment, not an unadvertised world-axis lock. Avoid prop/body interpenetration through authored poses and inspection. Phase 1 has no general collision solver.

## Animation and camera

Every quantity must be computed from frame/fps or supplied data. Do not use `useFrame`, elapsed-time accumulation, `Date.now`, `Math.random`, independent CSS transitions or simulated real-time state. Fixed-step simulations must reset from their initial condition for each requested time. For new V5 timelines read fps from composition config. Do not reinterpret old V4 frame constants at 60 fps.

Author anticipation, settled holds and smooth transitions. Keep Euler pose keys within a consistent angle branch; current `blendPoses` interpolates local XYZ angles, not quaternion shortest paths. Check at 60 fps and at random frame order. IK clamps unreachable targets and reports the remaining error; never conceal this by moving a socket independently of the wrist.

Demonstration coverage: front/wave, exact side camera/reach, three-quarter/crouch, return to front. Moving cameras must change actual view direction, not billboard character orientation. Camera changes are deterministic and use no shake in this demo. Head yaw may differ from body yaw for acting.

## Composition and appearance

V5 production target: 1080×1920, 30 or 60 fps. V4 remains 720×1280/30 fps. Preserve camera framing in world units across output resolution. Use a dominant blue/teal environment, orange clothing, cream face and mint/gold accents for the foundation showcase. Lighting is inexpensive Three.js toon shading, not physically accurate path tracing. Avoid claiming photorealism or production-quality cloth simulation.

The foundation showcase is a deliberately clean character test stage. Its descriptive titles are demo labels, not a replacement caption standard. Story productions retain the master prompt's word-synced captions and purposeful set dressing. The test stage contains ground, platform, calibration marks, segmented wall, ring, display plinth and side props; front/side views must keep the entire character, feet and carried object inside the frame. Check titles, silhouette and lower labels at phone size.

## Required visual checks

1. Inspect a neutral front frame, raised-arm frame, profile reach, crouched three-quarter view and transitions in/out of IK.
2. Check no torso seam, disconnected limb, stretching, unintentional hand pop, floating sole, missing attachment or clipped character.
3. Render actual final output; probe dimensions, frame count, fps and duration. Inspect a 1 fps contact sheet from the encoded MP4, not only the source stills.
4. Re-render identical frames and equivalent 30/60 timestamps. Report image differences numerically; do not promise byte-identical GPU output across drivers.
5. Compare representative original V4 frames. Any intentional legacy visual change needs a separate migration decision.

Known Phase 1 limits: stylized hinge constraints, no finger rig, no cloth/hair simulation, no self-collision, no general ground/terrain contact solver, no production gait retargeting, no shadow map/ambient occlusion/depth-of-field pass. Resources and camera APIs provide a place to extend these without replacing V4.

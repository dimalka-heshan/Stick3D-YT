# V5 Phase 3 animation library

Phase 5 adds a production-time adapter for chained locomotion, gesture windows, hand targets and ownership tracks. Shot changes do not restart these motions. The adapter currently exposes walking gaits, acting and reaches; the remaining Phase 3 support and pair recipes stay available here for future typed adapters. Position-only contacts use neutral local wrists to avoid constrained Euler branch flips, and hanging props explicitly request upright orientation. Full-contact residuals and temporal motion diagnostics run before rendering. See V5_DIRECTOR.md.

Phase 4 cameras can follow any frame-derived animation root, joint or socket. Pass a callback to `evaluateShot`, and use a different callback for focus if the shot needs a rack. Sample the same world coordinates for framing, camera obstruction and prop light placement. See [V5_CINEMATICS.md](V5_CINEMATICS.md).

All animation times are seconds derived from frame/fps. No realtime clock, accumulated simulation, random input, imported animation runtime or new dependency is used. Existing rig.ts, ik.ts and animation.ts remain unchanged. These motions use the Phase 1 hierarchy and Phase 2 character geometry.

## Coordinate and ownership contracts

+Y is up, +Z is forward; lengths use the rig's normalized proportions. Pose rotations are local XYZ radians. MotionSample contains a constrained pose, an instance transform and **world-space** foot contacts. A contact has a persistent ID, sole position, yaw, planted flag and optional surface height. A support contact identifies a wrist target for crawling/climbing. Moving an entire scene with a parent transform requires applying that same transform to contact metadata if diagnostics consume world coordinates.

Use createRig once and build locomotion plans outside render components. Evaluate with the composition's fps. Root displacement is carried in sample.transform; local pelvis lowering/weight shift is in pose.rootOffset. Do not apply either translation a second time.

## Modules and public interfaces

| Module | Interfaces | Behavior |
| --- | --- | --- |
| motionCore.ts | MotionSample, Contact, SupportContact, Side; seconds(frame,fps); ease(u) | Typed samples, finite time validation, bounded quintic easing. |
| motionCore.ts | interpolatePose(a,b,weight); curve(keys,time); transitionPose(a,b,time,start,duration) | Shortest quaternion orientation interpolation, Hermite scalar curves with value/second tangents, eased transitions. Old blendPoses remains unchanged. |
| motionCore.ts | PoseLayer, MASKS, mixLayers(rig,base,layers) | Explicit joint masks, priorities, override/additive modes, reference-pose deltas and separate opt-in root translation. Same-priority overlapping override ownership throws. Additives compose in priority/ID order. |
| motionTimeline.ts | MotionState; evaluateMotionTrack(rig,states,frame,fps) | Named nonoverlapping windows, per-state speed and blendIn. Outgoing state holds its endpoint while incoming pose/root/contacts blend; lower body is re-solved. Clips must share world staging. |
| legIK.ts | solveLeg(rig,pose,side,sole,yaw?,orientation?) | Analytic constrained leg IK plus fixed five-pass sole-offset refinement. Flat orientation when reachable; ankle limits remain enforced. Reports achieved sole position and residual. Optional full orientation supports a pitched crawling root. |
| locomotion.ts | GAITS; createLocomotion(rig,options); evaluateLocomotion(rig,plan,frame,fps); pathAt; footAt | walk, fastWalk, run, sprint; start/stop speed ramps, distance-based stride planning, alternating stance/swing, curved travel, opposing arm swing, pelvis twist and weight shift. |
| motions.ts | MotionId; evaluateMotion(rig,id,frame,fps); restContacts; plantFeet | idle, crouch, sit, stand, jump, turn, crawl and climb. Crawl is a slow bear crawl on hands/feet. Climb is an authored vertical ladder cycle. |
| stairs.ts | createStairPlan(rig,options); evaluateStairs(rig,plan,frame,fps) | Low-riser upstairs/downstairs contact schedules and a matching ground query. Foot clearance rises before horizontal travel and lowers after clearing the tread. |
| acting.ts | GESTURES, GestureId; evaluateActing(id,frame,fps,options?) | 17 gestures/emotions with sparse joint ownership, smooth entrance/exit, breathing, overlapping hand/head movement, gaze, blink and speaking-mouth amplitude. |
| interactions.ts | reachHand(rig,pose,transform,side,worldTarget,weight?,worldRotation?) | World-space contact under yaw/scale; bounded pose, achieved position, position error and orientationError in radians. No invisible stretching or pretending constrained wrist rotation succeeded. |
| interactions.ts | createAttachmentTrack(initialMatrix,events,actors); evaluateAttachment(track,time) | Captures local offsets from exact world transforms at ownership switches. Supports pickup, carry, release and handoff without React reparenting or previous-frame state. Free release holds its transform; ballistic throwing is outside this phase. |
| interactions.ts | INTERACTIONS; evaluateInteraction; evaluatePairInteraction | Four-second pickup/replace, carry, phone, book, open/close door, push/pull and equipment recipes; coordinated handshake/handoff pair staging. |
| motionDiagnostics.ts | inspectMotion(rig,sample,options?) | Limit, length, velocity, discontinuity, contact residual, planted-foot/support drift, shoe-corner penetration, root-speed and attachment checks. |
| Character.tsx / PremiumCharacter.tsx | Expression.mouthOpen? | Optional 0–1 speaking-mouth opening. Undefined/zero retains previous appearance. |

## Locomotion and layering

```tsx
const rig = createRig({height: 3.6});
const plan = createLocomotion(rig, {
  gait: 'walk', duration: 4, speed: 1.1, turn: 0.35,
  origin: [0, 0, 0], yaw: 0,
});
// Inside a Remotion component:
const state = evaluateLocomotion(rig, plan, frame, fps);
const acting = evaluateActing('looking', frame, fps);
const pose = mixLayers(rig, state.pose, acting.layers);
return <Character rig={rig} pose={pose} transform={state.transform}
  premium={{hair: 'sweep', period: 'modern'}} expression={acting.expression} />;
```

Speed is world units/second at cruise. Duration must be >=1s; speed must be positive. Plans derive stride distance from leg length and use as many steps as needed. Ground functions must be deterministic; caller supplies matching geometry. Plan turning is an arc of at most pi radians; split larger turns. The separate turn motion takes four small repositioning steps through 90 degrees. No foot pivot teleport or unlimited full-spin retargeting is implied.

Overrides only claim their masks. A head-only gesture leaves gait arm swing intact. To combine a gesture with an interaction, omit claimed arm joints from the gesture mask, or give the contact solve explicit final priority after the upper-body blend. Do not layer two conflicting contact solvers on the same arm. Additive root translation is disabled unless rootMotion is explicitly true.

## Authored supports and interaction staging

- Sit lowers pelvis over a seat while soles remain planted; stand is the reverse. Default chair seat top is about .70 units, centered near z=-.68. Seat dimensions must be adapted for other rigs. There is no chair recognition or automatic navigation.
- Jump lasts roughly 2.45s including recovery: preparation .25–.8, flight .8–1.7, landing/recovery 1.7–2.45. Flight root height is parabolic; limbs tuck separately. No rescaling of bones.
- Bear crawl uses a pitched root and true wrist targets near the ground. The ladder provides alternating locked hand/foot contacts. Both are authored flat/support examples, not obstacle traversal or climbing arbitrary buildings.
- Stair defaults: rise=.10×leg length, tread=.55×leg length, count explicit; >=.55s per step. Accepted rises <=.16×leg length, treads .45–.65×leg length. Use plan.ground and build tread centers at z=index×tread. Uneven terrain beyond authored ranges must be checked, not assumed supported.
- Pickup/phone props use a grip origin. Their initial grip is [-.48,1.48,.68] at default height; scale the staging by height/3.6. The showcase places a pedestal under the prop, reaches first, lifts, replaces, then retracts.
- Carry/book use two contact targets, and start already held. Door object matrices represent the hinge; the leaf and handle must use the same matrix. At default height the hinge is [-1.1,0,.8], the leaf spans local x=0–.9 and the grip is local [.7,1.6,-.24]. The reach uses a world-space approach path so partial joint-angle blending does not arc the wrist through the leaf. Door demo opens/closes without walking through a wall.
- Pair handoff keeps one owner while the other reaches the same object, then releases the giver. Use attachment tracks when extending to moving, scaled actors or gravity-dependent object orientations. Positional hand contact does not imply a fully solved finger grip.
- Wrist orientation can be unreachable within existing limits even with exact positional contact. Read orientationError; author a different grip orientation or prop socket rather than loosening anatomical constraints globally.

## Diagnostics and validation

Default tolerances scale with character height and instance scale: sole/attachment residual .02 units, shoe penetration .012, planted contact speed .04 units/s, discontinuity .30 units/sample, angular velocity 18rad/s and root speed 8units/s. These are anomaly detectors, not biomechanics certification. Evaluate at the actual output fps and pass previous sample/dt. Deliberately corrupted samples are tested to ensure detectors fire.

Default grounding checks four conservative shoe corners. Supply ground(x,z) for stairs; do not use a flat-floor diagnostic against a raised set. Callers must inspect reported residuals for unusual proportions, excessive speeds, tight arcs or extreme pose combinations. There is no whole-body/prop mesh collision solver, automatic finger articulation, mocap retargeting, cloth simulation, speech phoneme alignment or footstep sound generation.

See V5_IMPLEMENTATION_STATUS.md for the final measured tests, exports and visual sequence inspection. Reference compositions: AnimationV5Showcase (52s, 30fps), AnimationV5Showcase60 (same seconds at 60fps), AnimationV5Library (55s, 30fps). They are intentionally silent engine demonstrations.

## Exact next-session work

1. Run npm test and npm run typecheck from engine; review docs/evidence/phase3* and both delivered videos/sequence strips before changing timing.
2. For a production scene, author actor root paths/support geometry and prop grip coordinates together. Check positional and orientation residuals before adding camera polish.
3. Add collision envelopes and support-normal alignment as separate modules. Keep deterministic target evaluation and current APIs; do not replace the rig.
4. Extend stance-aware transitions with authored footstep matching for unrelated trajectories. Current blended contacts cannot promise a planted foot when two clips request different world targets.
5. For speech, drive mouthOpen from real phoneme/word timing rather than the showcase's deterministic syllable-like oscillator.
6. Profile long Studio seek/mount cycles and actual cloud execution. Existing Windows headless/GPU evidence does not certify Linux/cloud resource behavior.

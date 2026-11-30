# Phase 3 animation implementation plan

Spec: the Phase 3 user brief; existing V5 architecture and visual standards remain binding.

Goal: reusable deterministic motion above the existing constrained skeleton, with demonstrable contact and continuity.

Engineering choice: use authored contact schedules plus procedural pose synthesis. Raw joint sine cycles cannot lock feet; a physics simulation adds state and render-order risk. Contact schedules can be evaluated at any frame and permit intentional staging. Keep existing animation.ts and old compositions unchanged. No new dependencies, Git initialization, publishing or audio work.

## Tasks

- [x] Core: motionCore.ts provides quaternion interpolation, scalar Hermite curves, masked override/additive layers, explicit priorities and conflict rejection, and timed state transitions. Tests: angle wrap, additive reference, conflict, invalid timeline and seek/fps equivalence.
- [x] Contact: legIK.ts adds constrained leg solving with world sole orientation; locomotion.ts builds proportion-aware timed footstep plans, root trajectories with starts/stops/curves, walk/fastWalk/run/sprint, foot locks and terrain sampling. Tests: fixed lengths, stance drift, penetration, speed, short/tall rigs, yaw/scale and 30/60 fps.
- [x] Library: motions.ts supplies idle, jump/land, crouch, sit/stand, crawl, authored ladder and stair contacts. acting.ts supplies gestures, emotions, breathing/blinking/gaze with independent masks. Test continuity, contacts and all named motions with anomaly checks.
- [x] Interactions: interactions.ts coordinates reach/grasp/carry/release and handoffs using sampled socket transforms, door handle targets, two-hand contacts, chair/phone/book/push/pull/equipment recipes. Tests: grasp/release transform continuity, handshake target coincidence and unreachable-target reporting.
- [x] Validation: motionDiagnostics.ts detects requested limit violations, disconnected bones, angular velocity/discontinuity, stance drift, sole penetration, root displacement and attachment residual. Exercise real sequences plus deliberately corrupted samples.
- [x] Showcase: AnimationV5Showcase with front/side/three-quarter locomotion, jump, seated transition, acting and interactions; 30/60 compositions. Render encoded sequences, inspect ordered decoded sequence strips, correct defects, retain measured evidence.
- [x] Handover: V5_ANIMATION.md, architecture/status/visual standards/action library updates with interfaces, thresholds, measured test/render outcomes, limitations and exact next steps.

Tests precede new implementation per module, followed by full npm test and typecheck. Review focus: stance-to-swing endpoints, root-yaw wrap, invalid/short timings, props on scaled characters, sparse masks that accidentally reset unrelated joints. Existing 19 tests and archived-source guard form the baseline (passed 2026-11-27).

Execution rulings: the user requests direct implementation and the master prompt delegates technical decisions without questions; execute inline with existing installed/pinned dependencies. This extracted archive is not a Git checkout, so work directly in the delivery directory and retain an evidence ledger here rather than create a worktree. A fresh final reviewer will examine new APIs and tests.

## Evidence ledger

- Baseline: 19 tests passed; strict TypeScript passed.
- Final: 39 tests passed; strict TypeScript passed. All baseline tests retained.
- Quantitative sweep: 26 sequences, 6,384 samples at 60fps, no configured anomalies. See `evidence/phase3-motion-validation.json`.
- Reviewer findings corrected: easing endpoint overshoot, sparse layer ownership, world-space pair contacts and constrained wrist residuals.
- Encoded deliverables verified: 52s/1,560 frames and 55s/1,650 frames at 1080×1920/30fps. All 29 shots reviewed as ordered 10fps strips; five visually corrected shots reviewed again. A 2s/120-frame 60fps smoke clip also decoded successfully.
- Software seek repeat and 30/60 timestamp PNG hashes match. Original Phase 1 frame 30 remains byte-identical.
- Rendering failures were investigated and retained/documented. Sequential single-worker range renders recovered the library after a Chromium timeout.
- Final scope and remaining work: V5_IMPLEMENTATION_STATUS.md and V5_ANIMATION.md. No arbitrary scene collision, finger rig, speech sync or cloud validation claimed.

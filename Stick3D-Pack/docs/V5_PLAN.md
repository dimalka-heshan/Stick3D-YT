# Phase 1 execution plan

1. Inventory archive/source/docs, install with original lock, typecheck, render Main and five NvidiaV4 scene stills. Preserve source hashes and errors. Investigate Windows setup incompatibility and absent audio.
2. Add failing tests for hierarchy, fixed bone lengths, parent rotation, uniform world transforms, sockets, constrained IK, random-access timeline and original-source preservation.
3. Implement `src/v5/rig.ts` (types, skeleton, FK, constraints, sockets), `ik.ts` (two-bone/arm solver), `animation.ts` (poses and frame evaluator). Compile and pass tests.
4. Implement `scene.tsx`, `materials.tsx`, `Character.tsx`, and character demonstration. Preserve bean torso, ink limbs/shoes, large expressive head. Register new 30/60 fps compositions without changing old metadata.
5. Make batch still rendering portable; add render/verification commands with visible failure and backend selection. Pin existing dependency versions without upgrading them.
6. Render front, side, three-quarter views and poses/attached objects. Inspect images, correct contact/framing failures, render full 1080×1920 demo and 60 fps smoke test, compare repeat frames and V4 baseline.
7. Review implementation and tests, write exact status, interface/file manifest, limits, measured results and next-session steps in four mandatory documents. Deliver actual artifacts.

Review focus: zero-distance/parallel-pole IK, transformed/scaled parent sockets, malformed proportions/timing, joint limits after IK, V4 source/visual preservation. No automatic full-body collision, retargeting, finger rig or production walk solver is implied by Phase 1.

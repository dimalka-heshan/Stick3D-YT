# Reference-informed rendering and production upgrades

The user redirected the next implementation on 2026-12-02 toward environment, lighting, texture and color improvements. That work is documented in docs/V5_GRAPHICS_UPGRADE.md. Job locks, overwrite-safe export and temporal motion blur below remain separate proposed work; this proposal does not describe completed features.

Status: proposed design for review; implementation has not started.

## Intent and boundaries

Use the non-character techniques found in the supplied blocky-shorts-v1.1.2 ZIP to improve Stick3D production reliability and rendered clarity. Keep the existing Remotion/Three/R3F renderer, director, world extensions, narration contracts and character system. No character changes, dependency upgrades, imported reference characters, fixed editing cadence or automatic claim of visual improvement.

The reference archive was inspected as source material, not executed or installed as a skill. No rendered reference film is included. The comparison therefore establishes implementation differences, not a visual ranking.

## Approach

Recommended: add focused modules around the current renderer and validate each with existing productions. Current APIs already provide frame-derived world time, quality profiles, preflight, audio mux and custom worlds. Replacing them would discard working integration without evidence of benefit.

Tooling-only improvements would address lost versions and render contention but leave the visual opportunities untouched. Replacing the post-processing pipeline with the reference pipeline would introduce a larger compatibility/performance change, including version-specific shader assumptions. Neither is the proposed scope.

These are proposed engineering choices, not previously approved user decisions. Implementation follows design approval.

## 1. Render job and output protection

Add one shared job wrapper for video and still rendering. Serialize participating local jobs with an OS-owned lock that is released if the owning process exits. A second job waits with a bounded, reported timeout. A lock coordinates only tools using it; it does not prove hardware acceleration or prevent unrelated applications from using the GPU. Retain explicit backend selection and configurable worker concurrency within one job.

Preserve positional composition/output/range arguments. Before writing any video, still batch or associated preflight/manifest, reserve a unique output version or fail clearly if the requested destination already exists. Never silently replace previous evidence. Use a private staging directory and promote a completed output only after rendering and audio mux succeed. Retain a failure record and recoverable diagnostics; do not present partial video as a completed delivery.

Tests cover competing processes, normal release, owner crash, timeout, existing output/sidecars, render failure and successful promotion. Windows is the first validation target; Linux support remains unverified until actually exercised.

## 2. Visual diagnostics and comparison

Extend inspection with sampled CIE Lab lightness/chroma, highlight/shadow coverage and consecutive-frame near-static runs. Preserve per-shot timing and distinguish intended cuts/holds from anomalies. Record the actual analysis resolution and rate. These are diagnostics, not a certificate of storytelling quality or a universal brightness requirement.

Provide a before/after contact sheet using matching composition, frame, backend, scale and quality. Return a nonzero status for deterministic integrity failures. Artistic warnings remain warnings unless a production explicitly configures thresholds. Existing metadata, complete decode, asset integrity and audio checks remain authoritative.

Tests use known color patches, deliberate static/moving sequences, cut boundaries and malformed media. Run the diagnostics on retained existing films to establish an honest baseline without relabeling old evidence as a new render.

## 3. Optional stable shadow projection

Implement light-space texel snapping for a fixed authored shadow extent. Keep key-light orientation and the lighting relationship coherent; the shadow projection is the part being stabilized. Support vertical light directions and validate finite values. Do not port the reference's Three r186 ShaderChunk patch into Stick3D's pinned r170 renderer.

Initially expose stabilization as an explicit option with the legacy path preserved. Compare static geometry under a slowly moving light target/camera using matching before/after clips. Verify that the shadow volume still covers the action, corners do not clip, repeat seeks match, and moving shadows remain correct. Enable by default for new productions only if the rendered comparison demonstrates a benefit.

## 4. Optional temporal motion blur

Provide a delivery mode that samples four deterministic shutter times per output frame, accumulates picture samples, and retains the exact requested output FPS/frame count. Sample within the active shot window so a hard cut never blends two shots. Keep captions/overlays evaluated once at the output frame and mux the soundtrack once after accumulation. Preserve global story time and partial-range offsets. Use 30 and 60 FPS from composition metadata, rather than assuming 30.

Integrate through the current DirectedFilm/world extension contract; do not create unrelated story renderers or change the character rig. If a composition cannot supply independent fractional scene sampling and sharp overlays, reject this mode explicitly while its ordinary render remains available. Avoid compressed intermediate sampling when practical. The default remains ordinary rendering; four samples increase work and need a measured budget.

Validate sample times, boundary clamping, random seeking, caption sharpness, partial ranges, audio onset/tail and metadata. Render short matched samples containing camera movement, moving props and a hard cut at 30/60 FPS. Measure actual render duration and inspect the encoded sequences before claiming smoother output.

## Deferred creative features

A fast Shorts directing preset may later offer word-anchored cut suggestions and measured push-ins. It must not enforce constant camera movement or a fixed 1.4-second cadence across educational, historical and suspense productions. A wholesale bloom/DOF replacement is outside this initial upgrade; compare it separately if current bloom/defocus demonstrates a concrete defect.

## Delivery and acceptance

Implement and validate in this order: job/output protection; diagnostics; shadow comparison; temporal-blur integration. Preserve original V4 sources and existing character modules. Run the existing Node/Python suites and strict typecheck alongside new focused tests. Keep sample artifacts under a new export directory, preserve all previous releases, and record tests, backend/settings, actual timings and inspected defects separately from subjective judgments.

Update rendering/workflow/QA guides, V5 handover and implementation status after implementation. Update master routing only for capabilities actually validated. Package and push changes only when requested by the user for this upgrade. Current status: design only, no rendering or test-success claim.

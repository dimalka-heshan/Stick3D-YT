# Stick3D V5 release report and operations

Release date: 2026-11-28, Asia/Colombo. This is a local production release with explicit unverified platform limits. The source archive preserves V4 and all V5 phases; no runtime dependency upgrades were required.

## Integration disposition

| System | Status and evidence |
| --- | --- |
| Rendering, characters, skeleton, locomotion, gestures, contacts | Implemented; current Node suite plus Phase 1–5 motion/render evidence. Fixed length FK/IK, world contacts and deterministic random access retained. |
| Environments, assets, materials | Implemented catalog and reusable scenes. Material overrides now validate against actual asset slots. Geometry is memoized where authored; resource ownership remains explicit. |
| Cameras, lighting, effects, continuity, direction | Implemented shared director and cinematic adapter. Three 30-second multishot films have full-frame preflight and sampled encoded review. Invalid auto-frame candidates now defer to frame-indexed diagnostics. |
| Audio and captions | New V5 media adapter and verified synthetic encoded sync test. Actual supplied narration still uses prep_voice.py and mix_sfx.py; forced alignment was not rerun in this phase. |
| Quality validation | Deterministic scene checks, all-frame media decode, ordered review strips, numeric exposure/change heuristics. Semantic storytelling approval remains subjective. |
| Windows/headless/ANGLE/software | Actual local renders, pinned browser and software seek samples. Previous phase 30/60 output evidence retained. |
| Linux/cloud | Portable paths and documented setup; no Linux host or remote render executed. Unverified, not certified. |
| Legacy V4 audio | Original mix.wav remains absent; required-asset preflight fails explicitly. Original source hashes remain guarded. |

## Corrections and interfaces

`ProductionInput.media` optionally contains `audio` (relative public path) and `words` (`{text,start,end}` in absolute seconds). `captions:true` requires nonempty word data. Word windows must be ordered, nonoverlapping and within production duration. Existing aligner output can be mapped with `words.map((w,i)=>({text:SCRIPT[i],start:w.start,end:w.end}))`; use actual alignment, never guessed narration timings. Two-word caption groups respect punctuation, large gaps and the last word end. `captionAt(words,frame,fps)` is pure; `ProductionMedia` uses actual composition dimensions/fps and stays outside camera transitions.

Audio previews use Remotion Audio. Registered director exports validate the local soundtrack and use `finalizeAudio` for a single AAC/MP4 mux after rendering. This preserves video pixels and avoids the observed 40 ms delay in the pinned Remotion audio path. Partial export trims the absolute soundtrack by its first frame and duration. Missing/short audio fails explicitly. FFmpeg and FFprobe must be on PATH. This adapter currently supports one premixed absolute soundtrack, not a sound-event mixer; reuse mix_sfx.py upstream.

Preview/standard/cinematic are the public quality names. Older cinema/hero remain aliases with unchanged budgets. Preview disables post and shadows, uses native AA and 45% particles; standard uses 1024 shadows, 2 MSAA samples, bloom and 75% particles; cinematic uses 1536 shadows, 4 samples, optional depth/motion effects and full particle count. Lighting, particle density and quality remain authored controls. These are renderer budgets, not resolution changes.

Static object bounds are computed once per preflight and cloned before world transforms. Environment bounds already live for one validation call. Actor sampling retains one timestamp per actor. Rounded geometry/torso memoization, instanced environmental particles, owned texture/geometry disposal and on-demand canvas rendering remain established optimizations. No global GPU cache or broad material-sharing change was introduced without lifecycle evidence. Grain maps remain small owned 64×64 textures; full geometry/material deduplication and long-session GPU memory profiling are partial work.

## Validation and benchmarks

See `docs/evidence/phase6-*` for executable logs. The source test suite covers movement, cameras, effects, lighting, attachments, multiple characters, transition continuity, legacy source hashes, caption frame rates and invalid ingestion. Media tests decode a real synthetic video and test ZIP exclusions/hashes. The four-second ReleaseV5 fixture contains two characters, environment, prop attachment, particles, camera motion, circuit state, captions and two explicit synthetic audio pulses. It is a diagnostic frame layout, not a fourth cinematic story or fake narration.

The first standard render took 40.21 s, preview 29.70 s, cinematic 42.97 s for 120 frames at 1080×1920/30, ANGLE/two workers. A final standard render with the corrected mux took 70.99 s under concurrent CPU checks; these runs are not isolated GPU comparisons. All three final clips are decoded again after audio mux. Final video hashes are recorded separately from the pre-mux render manifests for preview/cinematic.

The CPU preflight benchmark alternates uncached and cached bounds for three complete 900-frame validations and asserts identical reports. Median observed times were 11.45 s versus 7.00 s, about 39% lower elapsed time in this run. Other work was active; this is local evidence, not a universal speed guarantee. Across 2,700 random seeks, post-GC JS heap snapshots were 9.81 MB before and 9.62 MB after. This bounded sample is not GPU leak certification. Raw timings/memory are in phase6-benchmark.json.

Final workspace checks: 65/65 Node tests, 4/4 Python tests and strict TypeScript pass. All three profile clips decode 120 frames with one AAC stream and zero luma/change heuristic warnings. All three ordered strips were inspected; the fixture deliberately leaves a caption region beneath the subjects and is not the premium composition benchmark. The standard clip's decoded audio pulses occur at 1.000 and 3.000 seconds; caption pixel checks cover frames 29/30/40/41 and 89/90/100/101. The software frame 30→90→30 seek reproduces its SHA-256 exactly at 35% scale. Independent final code review found no blocking defect and verified partial soundtrack offset with a separate temporary clip; a missing-manifest required-asset edge case was subsequently regression-tested and fixed.

Release review ledger: before the comparison delivery, the side-camera distance was corrected from 5 to 8.9 units to match the frontal distance and eliminate the initial crop. The resulting paired views were inspected again. The V5 side face has limited readable expression at an exact profile; retain three-quarter coverage for emotional acting. True geometry is not a guarantee that every angle is expressive.

The V4/V5 comparison uses the same camera, light stage, configured height and skin/body palette. V4 retains its original camera-facing canvas shading; V5 has articulated depth and a true side silhouette. Their displayed height differs despite the same height argument. This is evidence of geometry/appearance differences, not a controlled claim that all artistic choices improved. Movement smoothness is supported by contact/continuity tests and Phase 3 review, not a numerical perceptual score. No matched environment/shadow superiority claim is made.

## Local commands

From engine, Windows PowerShell:

```powershell
npm ci --no-audit --no-fund
npm run typecheck
npm test
$env:STICK3D_GL='angle' # or swangle, explicitly
$env:STICK3D_CONCURRENCY='2'
node scripts/render-demo.mjs ScienceV5 ../99-exports/v5/ScienceV5.mp4
node scripts/render-demo.mjs ReleaseV5Standard ../99-exports/v5/ReleaseV5Standard.mp4
```

For the known incomplete Windows Chromium extraction, run `00-setup/setup-v5.ps1`; it checks and repairs the cached ZIP extraction. Do not use peer-dependency bypasses. The release includes the labeled synthetic WAV needed for ReleaseV5. Normal stories use real supplied audio.

Linux/cloud instructions (not executed here): install Node/npm compatible with the pinned dependencies, Python/Pillow, FFmpeg and Chromium system libraries for the chosen distribution. Run npm ci, npx remotion browser ensure, tests and typecheck. Set `STICK3D_GL=swangle STICK3D_CONCURRENCY=2 node scripts/render-demo.mjs ScienceV5 ../99-exports/v5/ScienceV5.mp4`. If using a system browser, set REMOTION_BROWSER to its actual executable. Provision fonts/libraries and writable temporary storage; verify a still before a full job. Run preflight and the media verifier in the same container. No cloud account/deployment or GPU availability is implied.

## Packaging and next session

`python tools/package_v5.py . ../Stick3D-V5-release.zip` creates a fixed-timestamp source/example archive. RELEASE-MANIFEST.json contains every included file's SHA-256 and byte count. The builder CRC-checks and rehashes all members. Dependencies, browser caches, compiled test output, private .env files, previous ZIPs and staging videos are excluded. Reinstall dependencies after extraction. Output ZIP hash is outside the archive to avoid a recursive self-hash.

Fresh extraction verification: npm ci installed 204 packages, strict TypeScript and all 65 Node tests passed, and the extracted source bundled and rendered ReleaseV5Standard frame 30 with SwiftShader at 25% scale. That smoke render explicitly reused the already validated Chromium executable through REMOTION_BROWSER; it does not certify a fresh browser download. npm reported esbuild's postinstall as not yet approved, but the installed platform binary successfully bundled the extracted source. No dependency bypass was used. The clean-install logs remain in docs/evidence.

Next session: read this report, V5_HANDOVER and V5_DIRECTOR; run tests/typecheck; use ProductionInput/DirectedFilm. Add typed adapters for remaining support/pair motions, precise limb/mesh visibility/collision, full software/60 fps director exports, cloud execution and long-session GPU resource profiling as separate measured work. Do not recreate the engine for each video. No placeholder physics, automatic natural-language film model or unavailable vision service is claimed.

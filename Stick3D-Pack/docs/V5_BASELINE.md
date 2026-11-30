# Ultimate Hybrid baseline audit

Audited 2026-11-28 in `C:/Dimalka/yt/Stick3D/Stick3D-Pack`. This describes the **released V5 baseline**, not the hybrid code being implemented concurrently. The prior `../Stick3D-V5-release.zip` supplies immutable source hashes. `docs/evidence/hybrid-baseline-inventory.json` records 99 released source/document files, exact dependencies, runtime probes, evidence paths and ranked gaps. New hybrid modules and Ultra/grade changes observed during this audit are deliberately excluded from pre-existing capabilities.

Read: MASTER-PROMPT, CLAUDE, START-HERE, every file in rules, every existing V5 document including the hybrid plan; renderer/material/camera/director/character/rig/motion/media implementations and voice/setup tooling; legacy NvidiaV4 and style/extra mechanics. No AGENTS.md was found in the project search. This archive workspace has no Git checkout. The audit ran no renders, to avoid contention with the parent's visual work.

## Existing usable foundation

| Area | Actual released capability | Boundary |
| --- | --- | --- |
| Renderer | Remotion 4.0.250, R3F 8.17.10, Three 0.170.0, React 18.3.1; composition-sized ThreeCanvas; deterministic frame evaluation | Active renderer is WebGL. No renderer replacement is necessary for GLB/PBR/HDR additions. |
| Characters | 18-joint constrained FK, nonstretching two-bone IK, socket transforms, normalized proportions, CPU-skinned single bean torso, true side geometry, premium face/hair/costume details | Four example profiles, four premium hair variants, three periods; no fingers, cloth/hair simulation or automatic retargeting. Exact profile expression is less readable than three-quarter coverage. |
| Motion | Distance-driven gait plans, planted contacts, world arm reaches, layer ownership, quaternion blends, idle/jump/crouch/sit/stand/turn/bear-crawl/ladder/stair recipes, 17 gestures, attachment capture/handoff | Authored support geometry and target ranges. General transition blending cannot lock inconsistent foot targets. Wrists report constrained orientation residuals. |
| Production | Strict Zod specification, persistent identities/objects, global-time travel/gestures/reaches, motivated shots, fixed whole-shot camera correction, full-output-frame preflight | Director exposes only a subset of support/pair recipes. Objects are catalog enums; release holds a captured transform, without ballistic motion. Extensions are opaque metadata. |
| Assets/world | 20 procedural asset recipes, 10 authored environments, 6 themes, 11 surface families, named anchors, semantic material overrides, borrowed color texture hook | Static mechanisms; fixed sets. Released archive has no imported model registry, HDR adapter or typed custom-world renderer hook. |
| Materials | MeshStandardMaterial scalar roughness/metalness, alpha glass, emissive surfaces, small deterministic grain maps, local sRGB texture clones | Released StudioSurface accepts only one borrowed color map, not an asset-backed normal/roughness/AO/displacement channel set. Direct-light metal has no HDR IBL. |
| Cinematics | Key/fill/rim, practical lights, filtered key shadow, authored contact occlusion, seeded bounded particles/arcs, filmic grade, bloom, limited depth blur and camera smear | Ground occlusion is an approximation; particles are not volumetric simulation. Smear is not object motion vectors. No SSAO/SSR/path tracing. |
| Quality | Preview/standard/cinematic, with cinema/hero compatibility aliases; native AA or 2/4 MSAA samples, 0/1024/1536 key-shadow map budgets | Released controls are budgets, not render-resolution profiles. No released Ultra, per-scene grade configuration, LUT or complete color-management workflow. |
| Audio/captions | ProductionMedia stays outside transitions; aligned absolute word windows; single premixed soundtrack; FFmpeg mux handles full/partial offset | No speech understanding or phoneme lip sync. Speaking-mouth oscillator is illustrative. Original V4 mix.wav is absent. |
| Verification | Strict parsing, contact/framing/continuity/proxy checks; complete encoded decode, metadata, chronological strips and exposure/change heuristics | Conservative envelopes do not certify limb/mesh collision or story readability. Actual visual observations remain separate. |

NvidiaV4 retains richer story-specific mechanics that must remain available: spline camera, yaw-only billboard props, analytic mug/debris arcs, pivoted domino chains, crown pickup/place, reset-from-origin 240 Hz crown bounce, and whip/flash/ghost/zoom edits. `style/extra.tsx` includes generic polygon extrusion, globe, crown/throne, buildings, street and casino props. These authored effects are reusable references; they are not a general V5 physics engine. The compatibility test checks original source hashes; existing V4 remains 720×1280/30 fps and V5 1080×1920/30 or 60 fps.

## Ranked baseline gaps

1. **Licensed imports and map channels:** missing local asset ingestion, source/license/provenance metadata, hash/dedup/reference validation, GLB cloning/clip sampling, HDR IBL, and PBR channel management. These are the highest-value additive hybrid work.
2. **Creative world extension:** the shared director is useful but its released catalog/environment enums and renderer have no typed production-specific world hook. Retain strict data and contacts while permitting authored TypeScript geometry/worlds.
3. **General procedural tools:** scenery is seeded in places, but released code has no reusable heightfield terrain, surface scatter, parameterized wind vegetation or water surface toolkit. Add deterministic primitives without claiming ecological/physical simulation.
4. **Narration portability:** installed PocketSphinx was hidden from prep_voice's isolated subprocess, and a fixed Linux temporary path was invalid on Windows. This audit's narrow correction is described below; language/quality limits remain.
5. **Advanced motion/physics:** full mesh collision, motion retargeting, fingers, ballistic director release, support/pair action adapters, cloth, fluids and true volumetric effects remain separate work.
6. **Operational evidence:** no full director software/60 fps film, Linux/cloud execution, long-session GPU memory soak or controlled hybrid performance comparison is established by the released evidence.

## Pinned WebGPU compatibility decision

Three 0.170.0 **does** export `three/webgpu`. Remotion 4.0.250's browser launcher already supplies `--enable-unsafe-webgpu`. It would be incorrect to claim WebGPU is absent or impossible solely because the browser is pinned. No WebGPU adapter/device test or comparative WebGPU render ran in this audit.

The actual application path is `@remotion/three` → R3F8 Canvas → synchronous `createRendererInstance` → `new THREE.WebGLRenderer`. A custom renderer callback is possible, but this pinned R3F path does not await asynchronous renderer initialization. Three's WebGPU backend requests an adapter/device asynchronously. Its WebGPURenderer can fall back to a WebGL2 backend, so a renderer class name would not prove GPU API use.

Current CinemaPost directly uses WebGLRenderTarget, GLSL ShaderMaterial, `gl.extensions`, `gl.capabilities`, synchronous renders and WebGL depth/MSAA assumptions. Three's pinned StandardNodeLibrary maps built-in materials including Toon/Standard to node variants, but has no ShaderMaterial mapping for that custom post shader. Legacy LineMaterial outline/effect paths also need review. Migration would require explicit readiness, material/post conversion, fallback reporting and preservation tests; no measured benefit currently justifies it. Retain WebGL for this hybrid extension.

Historical `graphics-environment.json` reports HeadlessChrome 123.0.6312.86, Intel Graphics/D3D11 under `angle`, and SwiftShader under `swangle`, both WebGL2. Those are earlier probes, not fresh GPU observations. Current local Node is v26.5.0 and npm 11.17.0. The Windows setup repairs known incomplete Chromium extraction; root cause beyond incomplete extraction remains unproven. No dependency version was upgraded by this audit.

## Baseline checks and historical performance

- `npm run typecheck`: passed; `docs/evidence/hybrid-baseline-typecheck.log`.
- Initial `npm test`: 65 passed, 4 failed in newly created concurrent procedural tests because compilation finished before their module existed. `hybrid-baseline-tests.log` retains that real failure. This was not counted as a clean baseline.
- Explicit eight released Node test files: **65/65 passed**, including V4 source hashes and full-frame reference preflight; `hybrid-baseline-released-tests.log`.
- After the voice correction, complete Python discovery: **19/19 passed**, including concurrently added asset tests and three new voice portability regressions; `hybrid-baseline-python-tests.log`.
- Current full `npm test` after the voice correction: **71/71 passed**, including hybrid tests present at that instant; `hybrid-baseline-current-tests.log`. This count is separate from the immutable 65-test release baseline.
- No new benchmark or render was performed by this audit. Fresh final hybrid tests/render evidence belong to the integration report.

Historical release measurements, **not isolated speed comparisons**: 120-frame 1080p/30 ReleaseV5 first renders took preview 29.70 s, standard 40.21 s and cinematic 42.97 s on ANGLE/two workers. A later standard export took 70.99 s under concurrent CPU work. Prior 900-frame Science/History/Mystery exports took 162.86/531.18/478.36 s. The scene content differs; none demonstrates a hybrid gain. Phase 6 bounds caching measured median CPU preflight 11.45→7.00 s in a mixed-load run, with equal reports. Historical bounded heap samples are not GPU leak certification.

## Narrow voice portability correction and real test

Parent-authorized additional ownership: `tools/voice/align.py`, `tools/prep_voice.py`, `tools/test_voice_portability.py`. Before changes, normal Python 3.14.6 found PocketSphinx 5.1.1, NumPy 2.5.5 and Pillow 13.0.0 in the user site. `python -I` found none. prep_voice explicitly used `-I` for alignment, causing dependency import failure despite installation. `/tmp` did not exist, and align.py used `/tmp/_al16.wav`, a shared nonportable path.

Three regressions failed first (`hybrid-voice-portability-red.log`), then passed after using a unique TemporaryDirectory, closing the converted WAV before cleanup, and launching alignment with the same Python dependency context as preparation. Aligner text/JSON handles now close explicitly with UTF-8. Conversion failures also clean temporary resources. Tests use a stub decoder only to exercise transport/error cleanup; those segments are never narration evidence.

The actual PocketSphinx model constructed successfully and exposed `set_align_text`. Real original `examples/nvidia-demo/voiceover-original.mp3` (23.600 s), the original 47-word script and existing spoken overrides aligned successfully: 47 display words, last end 23.38 s. Results are in `02-videos/hybrid-audio-check/words.json`; log `hybrid-audio-real-alignment.log`. This is existing fictional/reference narration, not a claim about the real events described in it.

Full prep_voice was then executed using a temporary copied tool root so its engine/public writes remained outside the production workspace. Existing trim produced 21.819 s and actual alignment produced 47 words ending at 21.82 s. Retained output is `02-videos/hybrid-audio-check/prepared`; evidence is `hybrid-audio-real-preparation.log`. Production `engine/public` was not overwritten, no V4 source/timing changed, and missing mix.wav was not synthesized. Rounded last-word time may exceed raw audio duration by milliseconds; author production duration in whole output frames and inspect the final boundary.

This is a US-English dictionary/acoustic model with an ASCII-oriented token regex and explicit pronunciation overrides. No Sinhala, Urdu or multilingual support, manual per-word timing accuracy, phoneme lip sync, listening review or intelligibility approval is claimed. Windows setup still installs graphics only; use an interpreter that can import the documented voice dependencies. FFmpeg and FFprobe are present on PATH in this environment.

# Hybrid benchmark evidence

## Environment graphics refinement — 2026-12-02

| Output/check | Actual result |
| --- | --- |
| HybridShort-graphics-final.mp4 | 36.000s, 1080x1920/30, H.264/yuv420p, silent; 55,600,535 bytes |
| Local render | 307.478s, ANGLE, two workers; includes bundle/encode |
| Preflight/decode | 1,080 timeline frames, zero preflight issues; all 1,080 encoded frames decoded |
| Inspection | 216 six-FPS samples, zero exposure/change warnings; 12 shot strips and selected full-size encoded frames reviewed |
| Fresh source checks | TypeScript; 81 Node and 27 Python tests; 7 assets/17 files validated |
| Seeking/FPS | ANGLE and software 30/60 timestamp pairs plus software reverse seeks: six matching comparisons at 50% scale |

SHA-256: `48bfbb343e5c4841e313eaf72b2ada962203c5443b73f6d81615d1f580fdff66`. Evidence: graphics-upgrade-delivery.json, graphics-upgrade-source-manifest.json, graphics-upgrade-determinism.json and graphics-upgrade-review.md under docs/evidence. Matched before/after images cover six world windows. The initial working tree already contained unfinished additions; this is not a controlled speed comparison against older releases. No photographic/AAA or complete cloud/software/60FPS-film claim follows.


The baseline is documented in V5_BASELINE.md and hybrid-baseline-inventory.json. The original source archive and prior release are preserved. New baseline stills rendered NvidiaV4 frames45/210/480 and MysteryV5 frames225/540 at40% scale in headless ANGLE. Stills measured about0.85–1.07s each after the initial frame; these are staging timings, not full-export throughput. Exact settings/hashes are in the baseline still manifests.

## Source and asset validation

At the hybrid core checkpoint:72 Node tests,24 Python tests, strict TypeScript passed. The seven-asset cache validates17 unique files totaling19,074,083bytes, with no duplicate references. Tests include determinism, proxy constraints, material/registry validation, safe GLB/local paths, upstream digest mismatch, offline cache reuse, Windows junction containment, portable real voice preparation and package exclusions/hashes. Logs retain initial failing tests before fixes.

Real English example audio: original23.6s aligned47 display words; full trimming/preparation produced21.819s with47 words. No synthetic timings or production-public replacement was used. Speech accuracy was not subjectively certified. See hybrid-audio-real-* logs and the one-frame mux tail-boundary regression added during integration.

## Observed render defects and fixes

Cold texture/model loads first produced background-only captures. Explicit world Suspense readiness corrected cold/repeated frame30/570 hashes. The initial full hybrid export then failed at the180-frame world change with mesh.dispose not a function. InstancedMesh had its native dispose method overwritten by dispose=null. R3F now owns instance disposal and shared buffers/materials retain explicit owners. A31-frame165–195 export passed with1080×1920H.264/30 metadata in24.62s. This boundary evidence is distinct from a complete movie.

## Final output ledger

HybridShort is a36-second original, silent,12-shot journey using the shared director and six world windows. Its first five windows exercise rainforest, historical city, neon city, interior and storm, with a forest renewal ending. HybridMotion is a52-second13-study natural-animation capability reel using unchanged motion logic on the new PBR/HDR stage. The verified results below follow complete-frame decode and ordered review; source or a growing MP4 alone was never treated as successful-render evidence.

### Verified outputs

| Artifact | Actual format/content | Measured source render |
| --- | --- | --- |
| HybridShort.mp4 |36.000s,1080×1920,30fps,H.264/yuv420p,silent,1080decodedframes |497.25s base +59.85s180-frame correction; finalCRF18assembly |
| HybridMotion.mp4 |52.000s,same format,1560decodedframes,13motion/contact studies |481.23s |
| HybridShort60-sample.mp4 |0.200s,1080×1920,60fps,12frames |11.96s |
| custom-json-smoke.mp4 |0.100s,1080×1920,30fps,3frames via STICK3D_SPEC |6.86s |

Local ANGLE/two workers; times include bundling/encoding and are not isolated cross-scene comparisons. The short was decoded completely after correction and has216six-fps samples/zero exposure-change warnings. All12shot strips were reviewed before correction; both changed strips were reviewed again afterward. The motion reel has520ten-fps samples in13reviewed strips and complete decode/checksum evidence. Review details and artistic weaknesses are in hybrid-review.md.

Five six-second environment clips in `99-exports/v5/hybrid/demos` are exact-time excerpts from the same final production, each180frames/full1080p30; their index records source ranges and extraCRF18encode. HybridMotion is the sixth capability demonstration. They are not separately hardcoded renderers or mandatory production templates.

Final source verification:76Node tests,27Python tests and TypeScript pass. The7-asset cache remains19,074,083bytes/17files with no duplicates. Actual software repeat and fps parity hashes are in hybrid-determinism.json. The final release manifest records video/source hashes; the ZIP tool verifies member CRCs/hashes and reproducibility.

Fresh extracted hybrid package: npm ci installed204pinned packages in17s; TypeScript,76Node tests,27Python tests and offline7-asset integrity checks passed. The extracted source rendered interior frame570 with static GLB/PBR/HDR through software at25% scale. That render explicitly borrowed the already validated Chromium executable through REMOTION_BROWSER; a fresh browser download is not claimed. npm again reported esbuild's postinstall as unapproved, but its installed platform binary bundled successfully. Logs are hybrid-clean-*.

No global photographic/AAA-quality claim follows from these examples. Observable additions are texture-specific surfaces, normal/roughness response, HDR image lighting, a real imported model, animated procedural scenery and story-specific code hooks. V4 and hybrid scenes differ in content/art direction, so side-by-side pictures are qualitative comparisons, not controlled perceptual scores. Actual environment realism and story clarity remain artistic refinement targets.

Current renderer uses WebGL and actual local ANGLE/Intel graphics. During an active hybrid export, five Chromium processes had summed working sets about1.34GB at one sampled moment. This sum can double-count shared pages; it is neither unique resident memory, peak VRAM nor a leak certification. Cloud/software/Ultra performance requires separate measurements.


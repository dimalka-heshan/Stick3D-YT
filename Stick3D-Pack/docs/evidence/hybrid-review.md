# Hybrid implementation and visual review

## Engineering review

Baseline and integration agents inspected the released architecture, source/rules and new runtime. Reported/fixed issues: wrong normal/displacement channel mapping, variable texture-plan dependencies, missing cloned-skeleton cleanup, render-phase PMREM allocation under abandoned Suspense, suppressed child material disposal, scale metadata omission and cold-frame readiness. Full export exposed native InstancedMesh.dispose overwritten by dispose=null; this was corrected and the exact transition range rendered successfully. Final lifecycle review found no remaining blocker for the demonstrated PBR/HDR/static-GLB/procedural path. It does not certify animated imports or a GPU memory soak.

The audio audit found hidden user-site dependencies under -I and a nonexistent Windows /tmp path. Same-interpreter execution and TemporaryDirectory fixed actual English preparation. A second real boundary check found non-frame-aligned audio cannot exactly fill a rounded composition; bounded one-frame tail padding now records its exact duration and preserves onset. Larger gaps and missing audio fail. A custom JSON spec also runs the actual preflight/export path without adding a core built-in ID.

## Actual encoded review

HybridShort: all twelve chronological six-fps strips reviewed, including approach/start/stop, thinking, carrying, storm reaction, lightning cue and return. Identity, geometry and carried lantern remain consistent across hard location cuts. PBR paving, wood, stone, soil and marble are visibly different. The imported avocado is on its desk rather than outside the initial portrait crop. Cold-frame blanks no longer appear. The first final-growth composition hid the planter; its last180frames were restaged, rendered, assembled and reviewed again. The growing plant/light is now readable at frame34s and remains grounded on the boardwalk.

Artistic limits observed: foliage crowns remain visibly stylized lobes and palm silhouettes; historical architecture still contains simple repeated forms; some takes have large foreground floor areas and held poses. The journey conveys travel, concern and renewal, but the intended seed/light causality is less explicit than a dedicated interaction shot would be. These pictures are capability evidence, not a claim of photorealism, AAA quality or final artistic acceptance of the broad Ultimate brief. Future refinement should improve these specific weaknesses rather than hide them with more effects.

HybridMotion: all thirteen ordered ten-fps strips reviewed: front/side walk, run, sprint, turning, sit/stand, jump/landing, gesture pair, pickup/replace, door, phone, handoff and handshake. Feet/contact shadows and supported chair/props remain coherent in the samples; the new stage does not obstruct the existing motion area. Full-resolution37.5s door frame confirms the hand meets the projecting handle with the leaf clear of the torso. No new blocking joint/attachment defect was observed. Static labels and diagnostic framing are intentional; it is not the narrative film.

Review method is sampled temporal strips plus full-size contact/model/growth frames. It is not real-time playback, every-pixel collision inspection, a vision-model review or subjective audio listening. The media verifier's visual_review field stays pending until supplemented by this separate ledger. Numeric luma/metadata success is not artistic approval.

## Reproducibility

Software swangle30% images at1s/19s match corresponding30/60fps hashes.1s→19s→1s repeat seeks match at both rates. Actual12-frame1080p60 export and3-frame custom-JSON export completed. Full hybrid60fps/software reels, Ultra profiling, Linux/cloud and animated/skinned GLB render remain unverified. Base/patch exports and failed logs are retained locally; shipped final hashes identify delivered files.

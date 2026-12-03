# Graphics refinement review — 2026-12-02

## Scope and review method

Actual ANGLE captures were compared at identical composition/frame/camera/scale before and after the environment changes. The starting working tree already contained unfinished graphics work, preserved in a checkpoint. This review makes no comparison against a rendered Blocky Shorts film: none was supplied. No vision-model service ran.

## Findings and corrections

1. Original canopies read as opaque faceted balls. They now use instanced individual leaf blades and visible branch structure. Early bark normals were too pronounced; contrast and normal scale were reduced after inspecting actual captures.
2. Historical facades had large raw-rock surfaces and simple flat windows, with almost empty distant scenery. They now use quieter plaster/stone, proud jambs/sills/mullions, striped fabric awnings, a segmented masonry arch and a subdued distant quarter. Distant architecture intentionally stays simpler than the foreground.
3. Night buildings acquired excessive rippled specularity in the first pass. Normal strength was reduced, wet paving returned to dielectric material treatment, and shop windows/awnings/curbs/lamps provide readable scale. The wet-surface effects remain approximations; no live-scene reflection or fluid simulation is claimed.
4. The interior gained warm wood, an architectural window, a rug, floor lamp and bookshelf. The scene retains the existing sofa, table and imported object. Some furniture remains visibly stylized/simple; geometry detail is not photoreal certification.
5. A storm preview had clipped black sky/canopy regions. Cool fill/hemisphere light and restrained contrast were adjusted and corrected storm frames inspected. Storm lighting remains intentionally darker than daylight.
6. Independent code review reproduced leaf tips entering the nominal action corridor. The root guard now reserves one complete scaled unit, with a regression proving that every actual scaled blade vertex lies inside that rotation-invariant envelope. New support-height coverage checks prevent the botanical layer from using a fixed floating root height; Last Light samples its terrain.
7. Independent review identified small-emitter loss from unfiltered quarter-resolution bloom extraction. The pass now samples the full 4x4 source footprint, thresholds each HDR sample and averages before Gaussian blur. No texture feedback or resource disposal problem was found in the reviewed pass.

The reviewer performed a focused recheck and the five graphics tests passed; no further serious issue was reported. Review was read-only and did not interrupt renders.

## Remaining artistic/technical limits

- This is a stylized environment refinement. Individual leaves/architecture still show procedural repetition, and current story choreography includes held poses.
- The hand-carried light/renewal story causality is inherited from the earlier production; this pass does not claim a new animated interaction.
- Conservative preflight proxies do not certify every decorative mesh/contact. New interactions need authored proxies and output inspection.
- Other pre-existing BuiltWorld biomes, complete software films, full 60 FPS films and cloud/Linux runs are not certified by these stills or the Node tests.
- Job serialization, overwrite-safe publishing and temporal motion blur remain separate proposed features.

## Encoded output review

Final output: `99-exports/v5/graphics-upgrade/HybridShort-graphics-final.mp4`, 36.000 seconds, 1080 x 1920, 30 FPS, H.264/yuv420p, silent. All 1,080 frames decoded successfully. The verifier produced 216 six-FPS samples and zero exposure/change heuristic warnings.

All 12 encoded shot strips were inspected in chronological order, including cut neighbors. Forest foliage/camera motion and rail silhouettes remained coherent; historical window/arch details stayed readable through the push-ins; neon light halos stayed localized through both camera angles; the interior retained warm material separation and stable furnishing positions; storm shadows remained readable through the rain/flash interval; renewal retained the authored growth cue and warm finish. Full-size encoded frames 210, 570 and 800 were inspected for window/arch edges, furnishing/foot contact and rain/canopy/shadow detail. No missing world or newly obstructed primary action was observed in that sampled review. This is an assistant visual judgment at the recorded sampling rate, not an automated semantic or every-pixel quality certificate.

ANGLE and software 30/60 FPS pairs match exactly at 1 and 19 seconds at 50% scale. Software reverse-seek captures match too. Six comparisons passed; these do not establish cross-backend byte identity or complete software/60 FPS-film performance. The final render took 307.478 seconds with two local ANGLE workers. Source hashes were unchanged during it. Full results and SHA-256 are in `graphics-upgrade-delivery.json`.

# V5 Phase 4 cinematics

Phase 5 wraps these APIs in persistent production data. Camera targets use global story time, lens/path keys use local shot time, and outgoing tracking continues while a transition displays the outgoing world. Intent defaults can use a fixed whole-shot framing correction; authored cameras are unchanged unless autoFrame is explicitly enabled. Preflight uses the same output fps as the renderer. See [V5_DIRECTOR.md](V5_DIRECTOR.md).

Use the installed Three.js and R3F renderer with opt-in V5 components. Pure camera, composition, grading, transition and effects evaluators take frame/fps. Lighting and reusable rendering components consume those values. Use a single optional screen shader with bounded taps and native anti-aliasing in the lightweight path. This keeps the cost explicit and avoids adding a second renderer or dependency.

Implementation sequence:

1. Add camera shot presets, relative motion keys, screen projection, subject framing and authorable camera clearance/visibility volumes. Verify screen projection, deterministic seeking and obstruction behavior.
2. Add deterministic effect trajectories, weather/lighting cues and transition sampling. Verify time windows, ballistic bounds and exact transition endpoints.
3. Connect a V5 scene adapter, shadow settings, 3D effects, and quality-dependent post-processing. Reuse the Phase 2 environments and Phase 3 animated actors.
4. Render stills at shot boundaries and effect peaks, fix the staging, render the encoded reel, and inspect ordered samples. Record pass costs, fallback results and limits here and in the current handover.

## Author a shot

`camera.ts` exports `Shot`, `ShotKey`, `SHOT_SIZES`, `THIRDS`, `VERTICAL_SAFE`, `evaluateShot`, `projectPoint`, `inspectShot` and `planShotVisibility`. Targets and eye coordinates are deterministic callbacks of seconds. The five size presets are starting points. Shoulder and POV modes require a world-space eye, with `heading` describing actor yaw. POV keeps the camera at the eye plus the authored offset and uses a centered aim. The other modes can offset the framing with a normalized screen anchor. Angles are radians except vertical lens FOV in degrees.

- Follow from a frame-derived subject callback, or hold a world-space target for a locked shot. Set `trackLag` in seconds to delay aim deterministically.
- Key distance for a dolly, yaw and pitch for an orbit, offset Y for a crane, FOV for lens zoom, and focus distance or a world focus callback for rack focus. Use progressive combinations for reveals. Keys carry prior channel values and use piecewise smooth or linear interpolation. Use consistent unwrapped yaw keys.
- Handheld is capped at 0.004 world units per axis. Use high/low angles, parallax and focus to direct attention. Review the start and end of every camera move.
- Add author-supplied world-space AABBs for solid scenery and test important world points, including hands or props. The direct evaluator can switch to an alternate sightline on an obstructed frame. For moving shots, preflight each intended output frame with `planShotVisibility` to pick a fixed alternate heading for the whole take. If it returns null, move the path, change the lens or restage the shot. Bounds are a conservative sightline estimate and require scene-specific proxies. Include walkable floors and ceilings if the path approaches them. Review near-plane clearance on the actual geometry.

Use `compositionBounds` and `composition.ts` for subject bounds, projected overlaps, position within action/caption safe areas, left/right visual weight, leading-line error and interframe travel/rotation/zoom rates. Use point sets that represent the silhouette of each performer and different weights for primary and secondary story elements. Screen space is normalized from the top left. Leave intentional negative space for a gaze or an entrance by keeping the corresponding side clear. Foreground framing objects should be checked against the protected sightlines; use `SceneLayer` for staged foreground, world and background. The supplied safe areas are conservative portrait guides, which productions may override per platform.

```tsx
const view = evaluateShot({
  size: 'wide',
  subject: t => [0, 1.7, t * .6],
  anchor: [.42, .40],
  keys: [{time: 0, yaw: -.5}, {time: 3, yaw: .1, distance: 7}],
}, frame, fps, width / height);

return <CinematicScene camera={view} time={frame / fps}
  lighting={LIGHT_RIGS.daylight} quality="cinema">
  <ShadowGroup><Environment id="city" fog={false}/></ShadowGroup>
  <ShadowGroup cast>{actor}</ShadowGroup>
  <EnvironmentalParticles effect={{kind: 'dust', seed: 91, count: 56}}
    frame={frame} fps={fps} quality="cinema"/>
</CinematicScene>;
```

## Lighting and effects

`LIGHT_RIGS` provides daylight, sunset, night, horror, interior, laboratory, historical and dramatic setups. `blendLightRigs` mixes colors in linear space and blends lamp positions, intensities and fog distances. `atmosphereAt` provides a smooth onset for lighting and weather. `CinematicScene` supplies range fog. Set `Environment fog={false}` inside it to avoid two owners of scene fog.

`CinematicLights` supplies a hemisphere ambient term and target-relative key, fill and rim directional lights. The key uses one filtered shadow map around the supplied light target. Fit `shadowRadius` to the occupied world volume. `ShadowGroup` opts selected opaque meshes into casting and receiving and excludes inverse hulls and transparency. Avoid nesting these groups. `GroundOcclusion` is a soft ground-plane ambient/contact occlusion approximation. Put it slightly above the receiving surface and size it to the contact footprint. `PracticalLight` uses three offset shadowless points with inverse-square falloff to approximate a broader practical. Pair it with an emissive `StudioSurface`. Watch near-field exposure.

`sampleParticles` and `EnvironmentalParticles` support rain, snow, mist, dust, fire, smoke, sparks, splash, debris, wind, impact and motes. Specify seed, origin, bounds, wind, strength, timing and count. Volume effects wrap within bounds. Plumes rise over their configured height. Burst positions are analytic and stop at the launch plane or the cue's end. Each emitter caps at 1,200 instances before sampling, and quality reduces density. Colors, positions and lifetimes are frame-derived. `sampleArc` and `ElectricArc` provide deterministic branched lightning and electricity between authored endpoints. Add a separate light/exposure cue for flash response. Effects use depth testing, soft billboards or compact geometry. Particle transparency is ordered by emitter, with no per-particle depth sort. The effects are stylized and use authored volumes and ground planes.

## Quality and transitions

| Quality | Rendering |
| --- | --- |
| `preview` | Native canvas anti-aliasing, ACES exposure, 45% emitter density when supplied, no shadow map or screen pass |
| `cinema` | Up to two MSAA samples, one 1024 shadow map, graded filmic output, threshold bloom, 75% emitter density when supplied |
| `hero` | Up to four MSAA samples, one 1536 shadow map, optional depth-aware blur and supplied screen-direction motion smear, full emitter density |

`Grade` sets exposure in stops, saturation, filmic contrast, warmth, bloom, aperture, vignette, grain and a small UV motion vector. The single fullscreen pass caps depth blur to 12 pixels and uses bounded taps. Motion smear is a screen-space approximation. Transparent effects generally write color only, so their defocus follows the depth of opaque geometry behind them. On hardware without a renderable half-float color buffer the pass uses an 8-bit buffer and loses high-range bloom detail. Preview is the lowest-cost path. There is no temporal accumulation, offline path tracing, volumetric simulation, SSAO or motion-vector reconstruction.

`CinematicTransition` and `transitionAt` support cut, match, dissolve, camera slide, occlusion curtain, zoom and fade through a color. Hard and match cuts use the same instantaneous switch. Match the framing and world gesture yourself with `projectPoint`. The occlusion curtain is an opaque screen layer, which can be colored to match a motivated foreground object. Zoom scales the rendered layer. The camera slide and dissolve use both canvases only when needed. For real in-world moves, animate the shot keys. Place stable captions outside the transition. Keep overlap short on software WebGL.

## Production extension

1. Build a frame-derived actor, prop and camera path together. Check all important action points at output fps with `inspectShot` and confirm camera rates around moving keys and cuts.
2. Start with preview for staging and use cinema by default for delivery. Reserve hero for a visible focus change, bloom or camera smear. Compare stills at bright and dark extremes. Use the supplied render options and repeat two nonadjacent timestamps at each target fps.
3. Render the actual segment, decode and inspect the first, middle and last samples in sequence. Look at the cue and transition boundaries at full resolution. Use chapter-sized ranges if memory or timing degrades.
4. For future improvements, isolate shadow-map throughput and post costs in same-worker benchmarks, collect longer seek/mount traces, and add true mesh visibility proxies and per-object motion vectors when scenes require them. Keep the effects and animation clocks frame-driven.

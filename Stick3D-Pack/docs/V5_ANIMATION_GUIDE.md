# Hybrid motion capability benchmark

`engine/src/videos/HybridMotion.tsx` exports `HybridMotion` and `HybridMotionStage`. This is a 52-second capability study, not a story template or a new animation renderer. It consumes the existing `AnimationV5Showcase` motion sequence. Register `HybridMotion` at 1080×1920, 30 or 60 fps and duration `52 * fps`; root integration owns composition registration and export policy.

All existing actor rigs, 13 motion windows, evaluator branches, interaction props, camera positions and labels remain in AnimationV5Showcase. The new benchmark selects only the stage and the shared CinematicScene adapter. No motion state was duplicated. Global Remotion frame/fps still determines the shot and local evaluation time; the original four-second study windows intentionally reset each independent capability exercise.

| Seconds | Existing capability reused |
| --- | --- |
| 0–4 | Front walk, eased start/stop |
| 4–8 | Side walk, stance contacts |
| 8–12 | Curved run |
| 12–16 | Sprint |
| 16–20 | Stepping turn |
| 20–24 | Sit down and stand up with existing support geometry |
| 24–28 | Anticipation, jump and landing |
| 28–32 | Explaining/listening gesture pair |
| 32–36 | Pickup, hold and replace |
| 36–40 | Door reach, open, close and release |
| 40–44 | Phone reach and gaze |
| 44–48 | Two-character handoff |
| 48–52 | Two-character handshake |

The stage uses the validated local registry: `ph_marble_01` for a flat PBR floor, `ph_cobblestone_01` for distant masonry and `ph_venice_sunset` for image lighting. It calls existing `PBRSurface`/`ImageLighting`, which retain their loading/resource ownership contracts. The y=0 plane has no displacement; actors, seat, door handle and pedestal targets retain their original coordinates. Architectural dressing is behind z=-12, outside the original travel and interaction area. The original actor contact-shadow approximation remains, with CinematicScene's filtered cast shadows added through ShadowGroup. HDR reflection is image-based lighting, not screen-space reflection or global illumination.

HybridMotion uses the cinematic quality profile, the existing cameras, a daylight key/fill/rim setup, modest bloom, zero grain and no added focus blur or motion smear. It leaves the existing labels outside the scene canvas. No runtime network fetches, external motion clips, retargeting, new support solver or new character renderer are introduced.

## Optional showcase adapter

`AnimationV5Showcase.tsx` adds only these exported types and optional inputs:

```tsx
type AnimationSceneContent = {
  camera: CameraSettings; // existing scene.tsx position/target/fov interface
  overlay: React.ReactNode;
  children: React.ReactNode;
};
type AnimationV5ShowcaseProps = {
  stage?: React.ReactNode;
  renderScene?: (content: AnimationSceneContent) => React.ReactNode;
};
```

Omit both props for the original WorldScene, stage, lights, overlay and motion behavior. `stage` replaces only the existing floor/set; passing null intentionally removes that stage. `renderScene` receives the existing camera, DOM overlay and the already assembled stage/props/actors. Mount `children` inside one established world adapter and place `overlay` in its DOM overlay slot. The callback must not evaluate or reset the motion again. `HybridMotion` demonstrates the adapter with CinematicScene.

The adapter's missing property/type errors were checked before implementation, then the adapter type contract and complete source typecheck passed after implementation. The current complete Node suite passed 72/72 (`docs/evidence/hybrid-motion-tests.log`). An exact comparison with the immutable released showcase confirmed its entire motion evaluation, camera and overlay body remained byte-identical; its default return differs only by the optional stage substitution. GPU/still/video review is owned by the integration task; this document does not claim those renders or visual approval. Existing motion diagnostics and final encoded temporal review remain required before delivery. This benchmark does not add crawling, stairs or ladders beyond the separate existing animation library and does not imply collision certification, fingers, cloth or speech synchronization.

# Stick3D V5 asset and environment library

## Environment detail components — 2026-12-02

`ScenicDetails.tsx` exports BeveledBlock, ArchitecturalWindow, StripedAwning, BotanicalBed, LeafCanopy, MasonryArch and ReadingNook. They reuse existing surfaces/scenes, accept world-unit positions/dimensions and explicit time where animated, and are exercised in Last Light. BotanicalBed accepts a support-height callback and reserves the complete leaf silhouette outside its corridor. Read V5_GRAPHICS_UPGRADE.md for interfaces, evidence and limits. Component modules for the pre-existing parametric/world work are now ParametricModels.tsx and BuiltWorld.tsx to avoid Windows case-resolution conflicts; public component names remain unchanged.


Phase 5 places the existing catalog through persistent object IDs with named anchors, materials, ownership and support metadata. Held transforms can explicitly use an upright hanging convention; all other props inherit socket orientation. Free props need a real support, and distant grabs fail preflight. The reusable CircuitVisual concept is a separate educational apparatus built from existing asset-part/material primitives; its switch supplies the exact hand contact target. It is not a new general asset catalog entry. See V5_DIRECTOR.md.

The Phase 4 scene adapter provides its own fog, lighting and post-process. Mount `Environment fog={false}` inside it and wrap selected assets in `ShadowGroup`. Use `GroundOcclusion` for furniture feet and author camera obstacle proxies for the large objects that bound the shot. For practicals, combine the glow material slot with a positioned `PracticalLight`. See [V5_CINEMATICS.md](V5_CINEMATICS.md).

Phase 3 adds motion recipes around these assets; it does not change catalog geometry or make every mechanism automatically articulated. See [V5_ANIMATION.md](V5_ANIMATION.md) for grip origins, door hinge/handle transforms, chair support dimensions and ownership tracks. The animation showcases use small staging adapters to align props with explicit contact targets. Custom prop shapes still require authored grip sockets and collision review.

Phase 2 uses procedural Three.js geometry and the existing V5 rig. Assets share +Y up, +Z forward and the V5 world scale. A standing adult is approximately 3.3–3.7 units tall. Asset dimensions are approximate authoring dimensions. Measure the model if you need a collision envelope.

## Assets

Import `Asset` and `AssetSocket` from `engine/src/v5/Assets.tsx` and the catalog metadata from `assetCatalog.ts`. All assets expose a `base` socket at their authored origin. `anchor` places the named asset socket at the supplied transform. Without an anchor, the transform places the base. Uniform `scale` applies to the entire asset, including local attachment offsets.

| Category | Catalog IDs | Additional sockets |
| --- | --- | --- |
| Furniture and household | `settee`, `mug` | `seat`, `grip` |
| Architecture | `townhouse`, `cottage` | Townhouse `sign` |
| Roads and infrastructure | `road`, `streetLamp` | Base |
| Nature | `cedar`, `boulder` | Base |
| Vehicle | `rover` | `cargo` |
| Historical | `arch`, `amphora` | Amphora `opening` |
| Scientific | `microscope` | `sample` |
| Medical | `patientBed` | `mattress` |
| Workplace | `desk`, `terminal` | `top`, `screen` |
| Industrial | `pump`, `crate` | `pipe`, `top` |
| Handheld | `lantern`, `folio` | `grip` for both |
| Decoration | `planter` | Base |

Material values are overrides keyed by semantic slot. For example, `wood` and `frame` differ on a desk. Inspect an asset's `parts` array to see the slots it accepts. For variations in geometry, build another recipe using the same typed part functions and the same socket contract. Set pieces can also render a single `AssetMesh` with these parts.

```tsx
<Asset id="desk" position={[0, 0, -2]} rotation={[0, 0.18, 0]}
  materials={{wood: {color: '#90624b', grain: true}, frame: {kind: 'metal'}}}>
  <AssetSocket id="desk" name="top">
    <Asset id="microscope" position={[0.54, 0, 0.12]} scale={0.85} />
  </AssetSocket>
</Asset>
```

The following lantern is registered as content on a character's `handL` socket. Its grip is positioned against the inside of the palm in wrist coordinates.

```tsx
const accessories = [{
  id: 'lantern',
  socket: 'handL',
  content: <Asset id="lantern" anchor="grip" position={[0, -0.095, 0.064]} scale={0.75} />,
}];
```

## Materials

`surfaceDefs.ts` defines skin, fabric, wood, metal, glass, plastic, stone, concrete, ground, foliage and emissive surfaces. `StudioSurface` renders these with MeshStandardMaterial and accepts color, roughness, metalness, opacity, emission, grain and UV repeat controls. Grain is seeded procedural color detail. Many materials use plain color and authored geometry for distant readability. Supply a Three texture through the `map` prop when custom UV detail is needed. `StudioSurface` borrows that texture and disposes its own procedural maps.

Glass uses alpha blending, with depth writing disabled while translucent. Keep large overlapping transparent panes simple. Metallic finishes use restrained reflectance because the default stage uses direct lights without an HDR environment. Emission colors brighten meshes and do not illuminate nearby objects. Asset materials and character palettes are independent.

## Characters

Use `Character` with `premium={{hair, period}}` to enable the Phase 2 appearance. The existing `rig`, `pose`, `transform`, `palette`, `expression`, `clothing` and `accessories` inputs still apply. Premium clothing uses the selected period for details and accepts clothing color and trim overrides. `CHARACTERS` supplies four example proportion and color profiles with a younger character, a silver-haired elder, and two adult builds. Each uses `createRig(profile.proportions)`. Hair options are sweep, bob, silver and cropped. Costume periods are historical, modern and futuristic. Gaze uses a pair of normalized coordinates and blink uses 0–1.

## Environments and themes

Import `Environment` and mount it inside `WorldScene`. Its metadata in `environments.ts` includes camera start, cast staging positions, fog distances and layered placements. Give `WorldScene` the same theme's background and lights when overriding the environment theme. Floor and set dimensions are in world units. Put contact shadows on the actual walkable surface.

| Set ID | Set | Showcase preset |
| --- | --- | --- |
| `laboratory` | Hospital research lab with patient bed and microscope | Premium educational |
| `village` | Medieval cottages, stone path and traded goods | Historical storytelling |
| `forest` | Layered cedars, trail and boulders | Dark cinematic horror |
| `residence` | Living room, cushions, plant and side table | Colorful comedy |
| `city` | Street, sidewalks, lit poles, townhouses and rover | Business and technology |
| `desert` | Desert mountain pass, arch and pottery | Historical storytelling |
| `office` | Workplace with workstation and seating | Business and technology |
| `palace` | Ancient courtyard, arcades and paving | Historical storytelling |
| `underground` | Underground archive with lanterns and masonry | Mystery and detective |
| `industrial` | Pump hall, pipes, crates and service equipment | Premium educational |

Theme presets supply a background, fog tint, key and fill lighting, rim color, surface overrides, cast defaults and a costume accent. Render near and far layers together so depth and occlusion remain visible.

The assets come with assembled geometry and socket recipes. Architectural door details, vehicle wheels, furniture drawers and equipment controls are posed static components. Articulate them in a story-specific wrapper as needed. The sets are authored camera-ready areas with stylized set dressing. They have no collision meshes, navigation, automatic prop shadows or off-camera interiors. Costumes are period references for a stylized cast.

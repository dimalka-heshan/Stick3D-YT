# Seeded procedural worlds

`engine/src/v5/procedural.ts` contains pure, reproducible sampling utilities. `engine/src/v5/ProceduralWorld.tsx` provides reusable R3F components that fit inside the existing `CinematicScene` or production custom-world hook. No network, new dependencies, real-time clocks, or fixed environment templates are involved.

## Terrain

`TerrainParams` requires `seed: string | number`, `width`, and `depth`. Optional controls are `segmentsX/segmentsZ` (64 each; 1–512), `amplitude` (2), `frequency` (.1), `octaves` (4; 1–12), and `baseHeight` (0). Units match the scene. Terrain is centered at X/Z = 0, with Y up. Seeded smooth value-noise octaves determine the height; this is a heightfield, so caves/overhangs need imported geometry or another custom mesh.

`terrainHeightAt(params,x,z)` evaluates the continuous surface. `generateTerrain(params)` returns indexed typed-array buffers: `positions`, upward unit `normals`, normalized `uvs`, and `indices`. Vertex normals come from central differences. The visible surface interpolates samples, so use sufficient segments for close-up actor contacts; the analytic height and a coarse triangle surface can differ between vertices.

`<Terrain params={terrain} color="#647455" />` creates/disposes its geometry and fallback rough material. `material?: ReactNode` accepts a material component such as the hybrid PBR material. Supplied JSX material elements retain normal R3F disposal; components that attach externally owned primitive materials manage their own cleanup. Texture components own configured texture clones; source loader cache resources must remain shared. UVs span 0–1; configure texture repetition through the material API.

## Scatter and vegetation

`scatterPoints(params)` requires `seed`, `count`, `width`, and `depth`. Optional controls:

- `minSpacing`: planar distance between accepted centers, default 0. A spatial grid accelerates neighbor checks.
- `density(x,z)`: acceptance probability from 0 to 1. Use noise, slope, soil masks, or story-specific regions to obtain nonuniform distributions. Callbacks must be pure.
- `exclusionPaths`: `{points: [x,z][], radius}` corridors, including circular exclusions represented by a single point. Units are world units. Corridors exclude centers; add canopy/prop clearance to their radii when needed.
- `heightAt(x,z)`: Y placement, default 0. Pass the terrain sampler for rooted vegetation.
- `scale: [minimum,maximum]`: uniform size range, default [.8,1.2].
- `maxAttempts`: finite rejection budget, default `max(100,count*50)`. Impossible/very dense requests return fewer points, never silently violate spacing or exclusions.

Each result contains `position`, Y `rotation` in radians, `scale`, and a seeded `variation` in [0,1). Seeds reproduce the same accepted points for the same parameters and callbacks. Changing density or exclusions changes subsequent seeded decisions. Use this utility directly to scatter rocks, buildings, or registered GLBs.

`VegetationScatter` accepts `params`, absolute timeline `time` in seconds, optional `kind` (`tree`, `plant`, `palm`), `wind`, `trunkColor`, and `leafColor`. Trees combine a tapered trunk, six radial branches, and thirteen irregular crown lobes. Palms and low plants use curved, tapered, notched fronds. These are stylized geometry, intended as a reusable base and mid-distance vegetation; imported botanical assets can supply hero close-ups. Three instanced meshes at most keep React mount counts bounded; each tree still adds multiple geometry instances, so tune scatter count to the shot.

Memoize `params` and callbacks in a parent component to keep scatter locations and geometry allocations stable across frames. Geometry/materials are shared across instances, owned by the component, and disposed on unmount. Instance matrices are recomputed from absolute `time`, so scrubbing or rendering frames out of order produces the same result.

```tsx
const terrain = useMemo(() => ({seed:'coast',width:40,depth:30,
  amplitude:2.1,frequency:.075,segmentsX:96,segmentsZ:72}), []);
const grove = useMemo(() => ({seed:'grove',count:80,width:38,depth:28,
  minSpacing:1.4,scale:[.7,1.3] as const,
  exclusionPaths:[{points:[[0,-14],[1,0],[4,14]] as [number,number][],radius:2}],
  heightAt:(x:number,z:number)=>terrainHeightAt(terrain,x,z),
  density:(x:number,z:number)=>z>4?.8:.35}), [terrain]);
return <>
  <Terrain params={terrain}/>
  <VegetationScatter params={grove} time={time} kind="tree"
    wind={{seed:'breeze',strength:.12,speed:.8,direction:[1,.3]}}/>
</>;
```

## Wind and water

`windAt([x,y,z],time,params?)` returns a horizontal displacement vector. Controls are `seed` (0), `strength` (.16), `speed` (1), `direction` ([1,.3], normalized), and `spatialFrequency` (.45). It combines coherent and faster sinusoidal gusts; there is no simulation history. Strength zero yields a static plant. Wind does not solve leaf aerodynamics or collisions.

`waveAt(x,z,time,params?)` returns an analytic Y displacement. `WaveParams` includes `amplitude` (.1), `wavelength` (3), `speed` (1), normalized `direction` ([1,.3]), and `phase` (0, radians). Two directional sinusoids form a bounded surface with absolute height no greater than amplitude.

`<FlowWater time={time} width={20} depth={12} position={[0,.3,0]} waves={{amplitude:.08,wavelength:2.5,speed:1}} />` builds an indexed surface with a custom shader. `segments` defaults to 64 per axis. `color`, `deepColor`, and `opacity` control the look. The shader uses the same local-coordinate displacement equation as `waveAt`; world Y is `position[1] + waveAt(localX,localZ,time,waves)`. Normals follow the analytic gradients; moving highlights and foam-like bands suggest flow. Set enough segments for the shortest wavelength in the shot.

This water is a stylized analytic surface, not fluid simulation, collision-aware flow, refraction, screen-space reflection, or a physically accurate ocean. Shader light direction is an artistic constant and does not sample scene shadow maps. Water is transparent without depth writes, so overlapping transparent surfaces may need scene-specific ordering.

## Light shafts

`<LightShafts beams={[{from:[-4,12,0],to:[2,0,1],radius:2,sourceRadius:.03,color:'#fff0bc',opacity:.08}]} />` draws faded transparent cones. Configure positions, endpoint radii, color, and opacity per beam. Existing depth-tested opaque geometry can hide portions of a beam, but the effect does not integrate scattering, inspect light visibility, or automatically stop behind occluders. It is an atmospheric approximation, not volumetric simulation. Use a small number of low-opacity beams and author endpoints for the shot.

## Verification

Run from `engine`:

```powershell
npx tsc -p tsconfig.test.json
node --test tests/procedural.test.cjs
npx tsc --noEmit
```

The pure tests cover repeatable terrain and seed differences, geometry winding and normal lengths, placement heights and density, path exclusions and spacing, seek-independent wind/water samples, and invalid parameters. Encoded-frame and motion inspection remain necessary to assess silhouettes, transparent sorting, and final shot quality.

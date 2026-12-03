import React, {useCallback,useMemo} from 'react';
import registryInput from '../../public/hybrid/registry.json';
import {hybridAsset, parseHybridRegistry} from './hybridRegistry';
import {ImageLighting, PBRSurface} from './HybridAssets';
import {FlowWater, LightShafts, Terrain, VegetationScatter} from './ProceduralWorld';
import {Asset} from './Assets';
import {ElectricArc} from './EnvironmentalEffects';
import {StudioSurface} from './surfaces';
import {
  CargoShip,
  DetailedBoardwalk,
  DetailedBoulder,
  DetailedStreetLamp,
  DetailedTree,
  ModernInteriorProps,
  UrbanBuilding,
} from './ParametricModels';
import {generateCityBlocks} from './parametricAssets';
import {resolveWorldAtmosphere} from './worldBuilder';
import type {WorldBlueprint} from './worldBuilder';
import type {Vec3} from './rig';
import {BotanicalBed} from './ScenicDetails';
import {terrainHeightAt} from './procedural';

const registry = parseHybridRegistry(registryInput);
const safeHybrid = (id: string, type: 'texture'|'hdri'|'model') => {
  try { return hybridAsset(registry, id, type); } catch { return null; }
};

function Block({p, s, color = '#7e8993', kind = 'concrete', wetness = 0, weathering = 0, scratches = 0, repeat = [2, 2], rotation}: {
  p: Vec3; s: Vec3; color?: string; kind?: 'concrete'|'stone'|'wood'|'metal'|'asphalt'|'marble'|'sand'|'snow'|'glass'|'fabric'|'brick'|'ground';
  wetness?: number; weathering?: number; scratches?:number; repeat?: [number, number]; rotation?: Vec3;
}) {
  return <mesh position={p} rotation={rotation} castShadow receiveShadow>
    <boxGeometry args={s}/>
    <StudioSurface spec={{kind, color, wetness, weathering, scratches, repeat}}/>
  </mesh>;
}

function UrbanWorld({bp, time, wetness}: {bp: WorldBlueprint; time: number; wetness: number}) {
  const isNight = bp.timeOfDay === 'night' || bp.timeOfDay === 'midnight' || bp.biome === 'futuristic-city';
  const style = bp.biome === 'futuristic-city' ? 'futuristic' : bp.biome === 'historical' ? 'historical' : isNight ? 'neon' : 'modern';
  const buildings = useMemo(() => generateCityBlocks(bp.seed ?? bp.biome, {style, rows: 5}), [bp.seed, bp.biome, style]);
  const paving = safeHybrid('ph_cobblestone_01', 'texture');

  return <>
    {/* Wet asphalt street or cobblestone plaza */}
    <mesh position={[0, -0.1, -12]} receiveShadow>
      <boxGeometry args={[28, 0.2, 54]}/>
      {bp.biome === 'historical' && paving
        ? <PBRSurface asset={paving} repeat={[9, 16]} color="#cbb89d" normalScale={0.55} wetness={wetness}/>
        : <StudioSurface spec={{kind: 'asphalt', color: isNight ? '#212933' : '#3a414a', wetness: Math.max(wetness, bp.biome === 'futuristic-city' ? 0.65 : 0), repeat: [8, 16]}}/>}
    </mesh>
    {/* Raised sidewalks & curbs */}
    {[-1, 1].map(side => (
      <Block key={side} p={[side * 5.8, 0.04, -12]} s={[4.2, 0.14, 52]} kind="concrete" color={isNight ? '#333d47' : '#8a8f94'} wetness={wetness * 0.85} repeat={[2, 16]}/>
    ))}
    {/* Crosswalk stripes */}
    {bp.biome !== 'historical' && [-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => (
      <mesh key={i} position={[x, 0.006, 2.2]} receiveShadow>
        <boxGeometry args={[0.55, 0.012, 2.4]}/>
        <StudioSurface spec={{kind: 'asphalt', color: '#cfd6de', wetness: wetness * 0.6}}/>
      </mesh>
    ))}
    {/* Wet road center sheen strips in rain/night */}
    {wetness > 0.35 && (
      <FlowWater time={time} position={[0, 0.008, -11]} width={6.8} depth={36}
        waves={{amplitude: 0.003, wavelength: 0.8, speed: 1.8}}
        color={isNight ? '#4ba2c9' : '#8ba2b2'} deepColor={isNight ? '#111d29' : '#2f3d47'} opacity={0.28}/>
    )}
    {buildings.map((b, i) => <UrbanBuilding key={i} spec={b} rainWetness={wetness}/>)}
    {[-3.9, 3.9].flatMap((x, side) => [0.5, -9, -18].map((z, idx) => (
      <DetailedStreetLamp key={`${side}-${idx}`} position={[x, 0.1, z]} yaw={side === 0 ? 0 : Math.PI}
        lightColor={bp.biome === 'futuristic-city' ? '#63f0ff' : isNight ? '#ffca82' : '#fff0d4'}
        lightIntensity={isNight ? 9 : 0} wetness={wetness}/>
    )))}
    {bp.biome === 'modern-city' && <>
      <Asset id="rover" position={[-2.6, 0.01, -7.5]} rotation={[0, 0.12, 0]} scale={0.95}/>
      <Asset id="planter" position={[4.5, 0.11, -3.5]} scale={0.85}/>
    </>}
    {bp.biome === 'historical' && <>
      <Asset id="arch" position={[0, 0, -18]} scale={1.5}/>
      <Asset id="amphora" position={[4.2, 0.11, -2.5]} scale={0.9}/>
      <Asset id="crate" position={[-4.2, 0.11, -4]} scale={0.85}/>
    </>}
  </>;
}

function OceanWorld({bp, time}: {bp: WorldBlueprint; time: number}) {
  const isStorm = bp.weather === 'storm' || bp.weather === 'rain';
  const amp = isStorm ? 0.38 : 0.18;
  return <>
    {/* Deep seabed floor so no void ever shows beneath semi-transparent waves */}
    <mesh position={[0, -2.5, -15]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[160, 160]}/>
      <meshStandardMaterial color="#071e2b" roughness={1}/>
    </mesh>
    <FlowWater time={time} position={[0, 0, -16]} width={120} depth={120} segments={96}
      waves={{amplitude: amp, wavelength: 6.5, speed: isStorm ? 2.2 : 1.3, direction: [0.85, 0.45]}}
      color={isStorm ? '#366575' : '#2d8fa8'} deepColor="#072838" opacity={0.94}/>
    <CargoShip position={[2.2, 0.1, -18]} rotation={[0, -0.48, 0]} time={time} swellAmplitude={amp} seed={bp.seed ?? 'ocean-cargo'}/>
    {/* Distant coastal headland silhouette */}
    <group position={[-28, -0.5, -62]}>
      <Terrain params={{seed: 'distant-coast', width: 90, depth: 36, amplitude: 9, baseHeight: 0.5, frequency: 0.05, segmentsX: 48, segmentsZ: 20}} color="#314e5c"/>
    </group>
    {/* Foreground harbor pier / deck when actor stands in foreground */}
    <group position={[0, 0.35, 1.5]}>
      <DetailedBoardwalk length={9} width={5.2} wetness={0.65} color="#6b503b"/>
    </group>
    {!isStorm && <LightShafts beams={[{from: [-8, 18, -22], to: [2, 0, -4], radius: 4.5, color: '#ffe8ba', opacity: 0.04}]}/>}
  </>;
}

function ForestOrIslandWorld({bp, time, wetness}: {bp: WorldBlueprint; time: number; wetness: number}) {
  const isTropical = bp.biome === 'tropical-island';
  const isSnow = bp.biome === 'snow-landscape';
  const terrainParams=useMemo(()=>({seed:`${bp.biome}-terrain`,width:56,depth:64,amplitude:isSnow?1.8:isTropical?.45:1.1,baseHeight:-.45,segmentsX:64,segmentsZ:64,frequency:.11}),[bp.biome,isSnow,isTropical]);
  const surfaceHeight=useCallback((x:number,z:number)=>terrainHeightAt(terrainParams,x,z)-.025,[terrainParams]);
  const soil = safeHybrid('ph_brown_mud_leaves_01', 'texture');
  const stone = safeHybrid('ph_aerial_rocks_04', 'texture');

  return <>
    {!isSnow&&<BotanicalBed seed={`${bp.biome}-botanical`} time={time} count={72} corridor={2.5} heightAt={surfaceHeight}/>}
    <Terrain
      params={terrainParams}
      material={
        isSnow
          ? <StudioSurface spec={{kind: 'snow', color: '#ebf3f8', repeat: [14, 14]}}/>
          : isTropical
            ? <StudioSurface spec={{kind: 'sand', color: '#dcc293', wetness: wetness * 0.4, repeat: [14, 14]}}/>
            : soil
              ? <PBRSurface asset={soil} repeat={[14, 16]} normalScale={0.7} wetness={wetness}/>
              : <StudioSurface spec={{kind: 'ground', color: '#586944', wetness, repeat: [14, 16]}}/>
      }
    />
    {/* Distant mountain / canopy ridge */}
    <group position={[0, 0, -44]}>
      <Terrain params={{seed: `${bp.biome}-ridge`, width: 120, depth: 42, amplitude: isTropical ? 4.5 : 11, baseHeight: 0.5, frequency: 0.06, segmentsX: 60, segmentsZ: 24}}
        color={isSnow ? '#bfd0de' : isTropical ? '#3a6e63' : '#355c54'}/>
    </group>

    {/* Water stream or tropical lagoon */}
    <FlowWater time={time} position={[isTropical ? -9 : -7.5, -0.22, -6]} width={isTropical ? 26 : 10} depth={44}
      waves={{amplitude: isTropical ? 0.09 : 0.04, speed: 1.4, wavelength: 3.4}}
      color={isTropical ? '#4bd4cf' : isSnow ? '#7da3b8' : '#6cbca8'} deepColor="#123d42" opacity={0.9}/>

    {/* Foreground boardwalk */}
    <DetailedBoardwalk length={16} width={4.2} wetness={wetness}/>

    {/* Detailed multi-branching trees flanking the corridor */}
    {[
      [-5.8, -0.2, -3.5, 1.05], [6.2, -0.2, -4.5, 1.15],
      [-7.2, -0.1, -10.5, 1.25], [6.8, -0.1, -11.5, 1.1],
      [-4.8, 0, -17.5, 1.3], [5.4, 0, -18.5, 1.35],
    ].map(([x, y, z, s], i) => (
      <DetailedTree key={i} position={[x, y, z]} scale={s} seed={`${bp.biome}-${i}`}
        style={isSnow ? 'snowPine' : bp.biome === 'mountain-forest' && i % 2 === 1 ? 'cedar' : 'tropical'}
        time={time} wind={{seed: 22 + i, strength: wetness > 0.5 ? 0.48 : 0.14}}
        leafColor={isTropical ? '#489649' : isSnow ? '#2d5949' : '#3b7345'}/>
    ))}

    {/* Palms & lush undergrowth for tropical scenes */}
    {!isSnow && <VegetationScatter
      params={{seed: `${bp.biome}-palms`, count: isTropical ? 42 : 24, width: 38, depth: 34, minSpacing: 3.2, scale: [0.95, 1.55], heightAt: () => -0.35, density: (x, z) => Math.abs(x) > 4.6 && z < 4 ? 1 : 0}}
      time={time} kind="palm" leafColor={isTropical ? '#54a644' : '#3d7d47'} wind={{strength: 0.18}}/>}
    {!isSnow && <VegetationScatter
      params={{seed: `${bp.biome}-ferns`, count: 130, width: 34, depth: 32, minSpacing: 0.9, scale: [0.85, 1.75], heightAt: () => -0.25, density: (x, z) => Math.abs(x) > 3.2 && z < 5 ? 1 : 0}}
      time={time} kind="plant" leafColor="#3e8246" wind={{strength: 0.08}}/>}

    {/* Sculpted mossy boulders */}
    {[[-4.8, -0.2, -1.8, 1.3], [4.6, -0.2, -6.5, 1.4], [-5.5, -0.1, -13, 1.8]].map(([x, y, z, s], i) => (
      stone
        ? <mesh key={i} position={[x, y + 0.5 * s, z]} scale={[1.4 * s, 0.95 * s, 1.3 * s]} rotation={[0.2, i, 0.1]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.85, 2]}/><PBRSurface asset={stone} repeat={[1.5, 1.5]} normalScale={0.8} wetness={wetness}/>
          </mesh>
        : <DetailedBoulder key={i} position={[x, y, z]} scale={[s, s * 0.85, s]} mossy={!isSnow} wetness={wetness}/>
    ))}

    {bp.weather !== 'storm' && <LightShafts beams={[
      {from: [-6, 14, -12], to: [1, 0, 1], radius: 2.6, color: '#fff1bf', opacity: 0.05},
      {from: [2, 15, -18], to: [6, 0, -2], radius: 1.9, color: '#fff1b2', opacity: 0.04},
    ]}/>}
    {bp.weather === 'storm' && <ElectricArc effect={{kind: 'lightning', start: 1, duration: 0.3, origin: [-7, 12, -14], end: [-4, 0, -9], seed: 44}} frame={time * 30} fps={30}/>}
  </>;
}

function InteriorWorld({bp}: {bp: WorldBlueprint}) {
  const walnut = safeHybrid('ph_american_walnut_veneer', 'texture');
  const marble = safeHybrid('ph_marble_01', 'texture');
  const isLuxury = bp.biome === 'luxury-interior';
  const isLab = bp.biome === 'hospital-lab';
  const isOffice = bp.biome === 'school-office';
  const isFactory = bp.biome === 'industrial-factory';
  const isAirport = bp.biome === 'airport-station';

  return <>
    {/* Floor */}
    <mesh position={[0, -0.1, -3]} receiveShadow>
      <boxGeometry args={[24, 0.2, 26]}/>
      {isLuxury && marble ? <PBRSurface asset={marble} repeat={[6, 6]} roughness={0.22} normalScale={0.3}/>
        : !isLab && !isFactory && walnut ? <PBRSurface asset={walnut} repeat={[6, 7]} roughness={0.48} normalScale={0.5}/>
        : <StudioSurface spec={{kind: isFactory ? 'concrete' : isLab || isAirport ? 'marble' : 'wood', color: isFactory ? '#586069' : isLab ? '#dbe6ea' : '#b89474', repeat: [6, 6]}}/>}
    </mesh>
    {/* Back architectural wall with baseboard & tall sunlit window */}
    <mesh position={[0, 3.8, -6.2]} receiveShadow>
      <boxGeometry args={[24, 7.6, 0.35]}/>
      {marble && isLuxury ? <PBRSurface asset={marble} repeat={[5, 2]} color="#f0e4d2" roughness={0.38} normalScale={0.25}/>
        : <StudioSurface spec={{kind: isFactory ? 'concrete' : 'concrete', color: isLab ? '#e5eff2' : isOffice ? '#dde5e8' : isFactory ? '#4d545c' : '#e8ded0', repeat: [5, 2]}}/>}
    </mesh>
    <Block p={[0, 0.14, -5.98]} s={[24, 0.28, 0.08]} kind="wood" color={isFactory ? '#2e3338' : '#4a3525'}/>
    {/* Ceiling & warm recessed beams so top of frame looks enclosed */}
    <Block p={[0, 7.5, -3]} s={[24, 0.25, 24]} kind="concrete" color={isFactory ? '#343b42' : '#ebe4d8'}/>
    {[-3.5, 0, 3.5].map((x, i) => (
      <Block key={i} p={[x, 7.25, -2.5]} s={[0.28, 0.32, 16]} kind="wood" color={isFactory ? '#2a3036' : '#573c28'}/>
    ))}

    {/* Tall architectural window bay with mullions & light shafts */}
    <group position={[0.4, 3.8, -5.96]}>
      <Block p={[0, 0, 0]} s={[6.2, 4.4, 0.12]} kind="metal" color="#2b333b"/>
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[5.8, 4.0, 0.05]}/>
        <meshStandardMaterial color="#cfeaf2" emissive="#ffe8c4" emissiveIntensity={0.45} roughness={0.15}/>
      </mesh>
      {[-1.4, 1.4].map((x, i) => <Block key={i} p={[x, 0, 0.08]} s={[0.1, 4.1, 0.1]} kind="metal" color="#2b333b"/>)}
      <Block p={[0, 0.3, 0.08]} s={[5.9, 0.1, 0.1]} kind="metal" color="#2b333b"/>
    </group>

    {!isLab && !isOffice && !isFactory && !isAirport && (
      <ModernInteriorProps accent={bp.accentColor ?? (isLuxury ? '#c49345' : '#3a7c82')}/>
    )}
    {isLab && <>
      <Asset id="desk" position={[-2.2, 0, -3.2]} scale={1.1}/>
      <Asset id="microscope" position={[-1.9, 1.36, -3.1]} scale={1.1}/>
      <Asset id="terminal" position={[-2.9, 1.36, -3.2]} scale={0.75}/>
      <Asset id="patientBed" position={[2.8, 0, -3.5]} rotation={[0, -0.4, 0]} scale={1.0}/>
    </>}
    {isOffice && <>
      <Asset id="desk" position={[-2.4, 0, -2.8]} scale={1.15}/>
      <Asset id="terminal" position={[-2.3, 1.42, -2.7]} scale={0.85}/>
      <Asset id="settee" position={[2.6, 0, -3.5]} rotation={[0, -0.35, 0]} scale={0.95}/>
      <Asset id="planter" position={[4.5, 0, -4.6]} scale={1.2}/>
    </>}
    {isFactory && <>
      <Asset id="pump" position={[-3.2, 0, -3.2]} scale={1.2}/>
      <Asset id="pump" position={[3.4, 0, -3.8]} rotation={[0, -0.5, 0]} scale={1.3}/>
      <Asset id="crate" position={[2.2, 0, -1.5]} scale={1.1}/>
      <Asset id="terminal" position={[2.2, 1.0, -1.5]} scale={0.65}/>
    </>}
    {isAirport && <>
      <Asset id="settee" position={[-3.1, 0, -2.5]} scale={1.1}/>
      <Asset id="settee" position={[3.1, 0, -2.5]} scale={1.1}/>
      <Asset id="desk" position={[0, 0, -4.4]} scale={1.2}/>
      <Asset id="terminal" position={[0.2, 1.48, -4.3]} scale={0.8}/>
    </>}
    <LightShafts beams={[{from: [-1.5, 6.2, -5.8], to: [1.5, 0, 1.2], radius: 2.4, color: '#fff0cc', opacity: 0.045}]}/>
  </>;
}

function SpecialtyWorld({bp, time, wetness}: {bp: WorldBlueprint; time: number; wetness: number}) {
  const stone = safeHybrid('ph_aerial_rocks_04', 'texture');
  if (bp.biome === 'underwater') {
    return <>
      <Terrain params={{seed: 'seabed', width: 52, depth: 52, amplitude: 0.9, baseHeight: -0.3, frequency: 0.12}}
        material={<StudioSurface spec={{kind: 'sand', color: '#7ea6a1', repeat: [12, 12]}}/>}/>
      <VegetationScatter params={{seed: 'kelp', count: 80, width: 32, depth: 32, minSpacing: 1.2, scale: [1.1, 2.4], heightAt: () => -0.25, density: x => Math.abs(x) > 2.5 ? 1 : 0}}
        time={time} kind="palm" leafColor="#247a6c" wind={{strength: 0.28, speed: 1.2}}/>
      <Asset id="arch" position={[0, -0.1, -12]} scale={1.5}/>
      {[[-4, -0.1, -4], [4.5, -0.1, -8]].map((p, i) => <DetailedBoulder key={i} position={p as Vec3} scale={[1.4, 1.1, 1.3]} color="#4e7075" mossColor="#288078"/>)}
      <LightShafts beams={[
        {from: [-4, 18, -6], to: [-1, 0, 0], radius: 2.8, color: '#8af7ff', opacity: 0.08},
        {from: [3, 18, -12], to: [4, 0, -3], radius: 3.1, color: '#78eef7', opacity: 0.06},
      ]}/>
    </>;
  }
  if (bp.biome === 'space') {
    return <>
      <Block p={[0, -0.15, -6]} s={[16, 0.3, 30]} kind="metal" color="#2d3845" weathering={0.35} scratches={0.4} repeat={[6, 10]}/>
      {[-7.5, 7.5].map((x, i) => <Block key={i} p={[x, 0.55, -6]} s={[0.28, 1.1, 28]} kind="metal" color="#4f6175"/>)}
      {/* Distant ringed planet */}
      <group position={[-12, 14, -52]}>
        <mesh><sphereGeometry args={[7.5, 32, 24]}/><StudioSurface spec={{kind: 'sand', color: '#b58d6b'}}/></mesh>
        <mesh rotation={[1.25, 0.25, 0]}><torusGeometry args={[12.5, 1.4, 6, 48]}/><meshStandardMaterial color="#d4be9e" roughness={0.6}/></mesh>
      </group>
      <Asset id="terminal" position={[2.8, 0, -2.5]} rotation={[0, -0.5, 0]} scale={1.1}/>
    </>;
  }
  if (bp.biome === 'desert') {
    return <>
      <Terrain params={{seed: 'desert-dunes', width: 70, depth: 70, amplitude: 1.9, baseHeight: -0.4, frequency: 0.06}}
        material={<StudioSurface spec={{kind: 'sand', color: '#deb87e', repeat: [14, 14]}}/>}/>
      <Asset id="arch" position={[3.2, 0, -11]} rotation={[0, -0.3, 0]} scale={1.4}/>
      {[[-4.5, 0, -4], [5.2, 0, -7]].map((p, i) => <DetailedBoulder key={i} position={p as Vec3} scale={[1.6, 1.2, 1.4]} color="#b07c56" mossy={false}/>)}
    </>;
  }
  if (bp.biome === 'fantasy') {
    return <>
      <Terrain params={{seed: 'fantasy-glade', width: 52, depth: 52, amplitude: 1.2, baseHeight: -0.35, frequency: 0.1}}
        material={<StudioSurface spec={{kind: 'ground', color: '#3b574f', repeat: [12, 12]}}/>}/>
      <Asset id="arch" position={[0, 0, -11]} scale={1.6}/>
      {[[-4.2, 0, -3], [4.5, 0, -5], [-3.8, 0, -10]].map((p, i) => (
        <group key={i} position={p as Vec3}>
          <mesh position={[0, 1.4, 0]} rotation={[0.1 * i, i, 0.08]} castShadow>
            <octahedronGeometry args={[0.75, 0]}/>
            <meshStandardMaterial color="#73f5ff" emissive="#32c5ff" emissiveIntensity={1.6} roughness={0.15}/>
          </mesh>
          <pointLight position={[0, 1.6, 0]} color="#6beeff" intensity={7} distance={9} decay={2}/>
        </group>
      ))}
      <DetailedTree position={[-6.5, 0, -6]} scale={1.2} seed="fantasy-1" leafColor="#3e8a7d" time={time}/>
      <DetailedTree position={[6.8, 0, -7]} scale={1.25} seed="fantasy-2" leafColor="#4b7d9e" time={time}/>
    </>;
  }
  if (bp.biome === 'underground') {
    return <>
      <Block p={[0, -0.1, -6]} s={[16, 0.2, 26]} kind="stone" color="#524d47" wetness={wetness} repeat={[6, 8]}/>
      {[-5.5, 5.5].map((x, i) => <Block key={i} p={[x, 3.2, -6]} s={[1.6, 6.6, 26]} kind="stone" color="#47423d" repeat={[2, 8]}/>)}
      <Asset id="arch" position={[0, 0, -5.5]} scale={1.55}/>
      <Asset id="arch" position={[0, 0, -11.5]} scale={1.55}/>
      <Asset id="crate" position={[-2.8, 0, -2.5]} scale={1.0}/>
      <Asset id="lantern" position={[-2.8, 0.92, -2.5]} scale={0.95}/>
    </>;
  }
  // natural-disaster
  return <>
    <Terrain params={{seed: 'disaster', width: 56, depth: 56, amplitude: 1.5, baseHeight: -0.3, frequency: 0.14}}
      material={stone ? <PBRSurface asset={stone} repeat={[12, 12]} color="#6b645c" wetness={wetness}/> : <StudioSurface spec={{kind: 'stone', color: '#5c554e', wetness}}/>}/>
    <Block p={[-5.2, 2.2, -7]} s={[4.2, 5.5, 4.2]} kind="concrete" color="#4c5057" rotation={[0.08, 0.2, -0.14]}/>
    <Block p={[5.4, 1.8, -10]} s={[4.6, 4.5, 4.2]} kind="concrete" color="#42464d" rotation={[-0.06, -0.3, 0.16]}/>
    <ElectricArc effect={{kind: 'lightning', start: 0.5, duration: 0.4, origin: [-6, 12, -12], end: [-3, 0, -7], seed: 99}} frame={time * 30} fps={30}/>
  </>;
}

export function WorldBuilder({blueprint, time}: {blueprint: WorldBlueprint; time: number}) {
  const {wetness} = resolveWorldAtmosphere(blueprint);
  const hdri = safeHybrid('ph_venice_sunset', 'hdri');

  return <>
    {hdri && <ImageLighting asset={hdri}/>}
    {(blueprint.biome === 'modern-city' || blueprint.biome === 'futuristic-city' || blueprint.biome === 'historical') && (
      <UrbanWorld bp={blueprint} time={time} wetness={wetness}/>
    )}
    {blueprint.biome === 'ocean-ship' && <OceanWorld bp={blueprint} time={time}/>}
    {(blueprint.biome === 'mountain-forest' || blueprint.biome === 'tropical-island' || blueprint.biome === 'snow-landscape') && (
      <ForestOrIslandWorld bp={blueprint} time={time} wetness={wetness}/>
    )}
    {(blueprint.biome === 'residential-interior' || blueprint.biome === 'luxury-interior' || blueprint.biome === 'hospital-lab' || blueprint.biome === 'school-office' || blueprint.biome === 'industrial-factory' || blueprint.biome === 'airport-station') && (
      <InteriorWorld bp={blueprint}/>
    )}
    {(blueprint.biome === 'underwater' || blueprint.biome === 'space' || blueprint.biome === 'desert' || blueprint.biome === 'fantasy' || blueprint.biome === 'underground' || blueprint.biome === 'natural-disaster') && (
      <SpecialtyWorld bp={blueprint} time={time} wetness={wetness}/>
    )}
  </>;
}

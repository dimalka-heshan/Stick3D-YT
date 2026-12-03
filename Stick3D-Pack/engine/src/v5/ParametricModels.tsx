import React, {useEffect, useMemo} from 'react';
import {Color, CylinderGeometry, ExtrudeGeometry, Matrix4, Quaternion, Shape, Vector3} from 'three';
import {StudioSurface} from './surfaces';
import type {Vec3} from './rig';
import {generateCargoShipSpec, generateTreeStructure} from './parametricAssets';
import type {BuildingBlueprint} from './parametricAssets';
import {windAt} from './procedural';
import type {WindParams} from './procedural';
import {LeafCanopy} from './ScenicDetails';

function LimbSegment({from, to, radius, color, kind = 'bark'}: {from: Vec3; to: Vec3; radius: number; color: string; kind?: 'bark'|'metal'|'wood'}) {
  const a = new Vector3(...from), b = new Vector3(...to);
  const delta = b.clone().sub(a);
  const len = Math.max(0.01, delta.length());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
  return <mesh position={mid.toArray()} quaternion={q} castShadow receiveShadow>
    <cylinderGeometry args={[radius * 0.72, radius, len, 10]}/>
    <StudioSurface spec={{kind, color, repeat: [1, Math.max(1, Math.round(len))]}}/>
  </mesh>;
}

export function DetailedTree({
  position = [0, 0, 0],
  scale = 1,
  seed = 'tree',
  style = 'tropical',
  time = 0,
  wind,
  trunkColor = '#5d4332',
  leafColor = '#3f7a47',
}: {
  position?: Vec3; scale?: number; seed?: string | number; style?: 'tropical'|'cedar'|'oak'|'snowPine';
  time?: number; wind?: WindParams; trunkColor?: string; leafColor?: string;
}) {
  const tree = useMemo(() => generateTreeStructure(seed, style, scale), [seed, style, scale]);
  const w = windAt(position, time, wind);
  const swayX = w[0] * 0.14 * scale;
  const swayZ = w[2] * 0.14 * scale;

  return <group position={position}>
    <LimbSegment from={[0, 0, 0]} to={[tree.lean[0] + swayX * 0.4, tree.trunkHeight, tree.lean[1] + swayZ * 0.4]} radius={0.22 * scale} color={trunkColor}/>
    {tree.branches.map((b, i) => (
      <LimbSegment key={i} from={b.from} to={[b.to[0] + swayX, b.to[1], b.to[2] + swayZ]} radius={b.radius} color={trunkColor}/>
    ))}
    {style!=='cedar'&&style!=='snowPine'?<LeafCanopy clusters={tree.clusters} color={leafColor} sway={[swayX,0,swayZ]}/>:tree.clusters.map((c, i) => {
      const tint = '#' + new Color(leafColor).multiplyScalar(c.colorShift).getHexString();
      const snowTint = style === 'snowPine' && i > 1 ? '#e4f0f7' : tint;
      return <mesh key={i} position={[c.position[0] + swayX, c.position[1], c.position[2] + swayZ]} scale={c.scale} castShadow receiveShadow>
        {style === 'cedar' || style === 'snowPine'
          ? <coneGeometry args={[1, 1.45, 11]}/>
          : <icosahedronGeometry args={[1, 2]}/>}
        <StudioSurface spec={{kind: style === 'snowPine' && i > 1 ? 'snow' : 'foliage', color: snowTint, roughness: 0.88}}/>
      </mesh>;
    })}
  </group>;
}

export function DetailedBoulder({
  position = [0, 0, 0],
  scale = [1, 1, 1],
  rotation = [0, 0, 0],
  color = '#767a75',
  mossColor = '#4a6e41',
  mossy = true,
  wetness = 0,
}: {
  position?: Vec3; scale?: Vec3; rotation?: Vec3; color?: string; mossColor?: string; mossy?: boolean; wetness?: number;
}) {
  return <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.72, 1]}/>
      <StudioSurface spec={{kind: 'stone', color, wetness, weathering: 0.45, repeat: [2, 2]}}/>
    </mesh>
    <mesh position={[0.45, 0.26, 0.22]} scale={[0.55, 0.42, 0.5]} rotation={[0.2, 0.7, 0.1]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.58, 1]}/>
      <StudioSurface spec={{kind: 'stone', color, wetness, weathering: 0.5}}/>
    </mesh>
    {mossy && <mesh position={[0, 0.86, 0]} scale={[0.62, 0.22, 0.58]} castShadow receiveShadow>
      <icosahedronGeometry args={[0.7, 1]}/>
      <StudioSurface spec={{kind: 'foliage', color: mossColor, roughness: 0.94}}/>
    </mesh>}
  </group>;
}

export function DetailedBoardwalk({
  length = 18,
  width = 4.2,
  wetness = 0,
  color = '#876348',
}: {length?: number; width?: number; wetness?: number; color?: string}) {
  const plankCount = Math.max(8, Math.round(length / 0.46));
  const startZ = -length * 0.55;
  return <group>
    {Array.from({length: plankCount}, (_, i) => {
      const z = startZ + i * 0.46;
      const jitterY = Math.sin(i * 1.7) * 0.008;
      return <mesh key={i} position={[0, -0.06 + jitterY, z]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.12, 0.41]}/>
        <StudioSurface spec={{kind: 'wood', color, wetness, weathering: 0.35, repeat: [2, 0.3]}}/>
      </mesh>;
    })}
    {[-width * 0.52, width * 0.52].map((x, idx) => (
      <group key={idx}>
        <mesh position={[x, 0.82, startZ + length * 0.48]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 0.09, length]}/>
          <StudioSurface spec={{kind: 'wood', color: '#5c4230', wetness, weathering: 0.4}}/>
        </mesh>
        {Array.from({length: 5}, (_, p) => {
          const pz = startZ + p * (length / 4.2);
          return <mesh key={p} position={[x, 0.4, pz]} castShadow receiveShadow>
            <boxGeometry args={[0.13, 0.95, 0.13]}/>
            <StudioSurface spec={{kind: 'wood', color: '#4d3627', wetness}}/>
          </mesh>;
        })}
      </group>
    ))}
  </group>;
}

export function UrbanBuilding({spec, rainWetness = 0}: {spec: BuildingBlueprint; rainWetness?: number}) {
  const {position, width, depth, height, floors, columns, color, trimColor, glowColor, neonAccent, hasAwning, hasAntenna, hasRooftopUnits, litRatio, seed} = spec;
  const towardCenter = position[0] > 0 ? -1 : 1;
  const frontZ = depth * 0.5 + 0.02;
  const sideX = towardCenter * (width * 0.5 + 0.02);

  return <group position={position}>
    {/* Main architectural mass */}
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]}/>
      <StudioSurface spec={{kind: 'concrete', color, wetness: rainWetness * 0.7, weathering: 0.35, repeat: [2, Math.max(2, floors)]}}/>
    </mesh>

    {/* Ground floor stone plinth & cornices */}
    <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
      <boxGeometry args={[width + 0.16, 2.7, depth + 0.16]}/>
      <StudioSurface spec={{kind: 'stone', color: trimColor, wetness: rainWetness * 0.8, repeat: [2, 1]}}/>
    </mesh>
    <mesh position={[0, height + 0.16, 0]} castShadow receiveShadow>
      <boxGeometry args={[width + 0.28, 0.32, depth + 0.28]}/>
      <StudioSurface spec={{kind: 'concrete', color: trimColor, wetness: rainWetness * 0.6}}/>
    </mesh>

    {/* Recessed window bays on both street-facing & front faces */}
    {Array.from({length: floors}, (_, f) => {
      const y = 3.2 + f * 2.35;
      if (y > height - 0.9) return null;
      return <React.Fragment key={f}>
        {Array.from({length: columns}, (_, c) => {
          const wx = ((c + 0.5) / columns - 0.5) * (width * 0.76);
          const lit = ((seed + f * 13 + c * 7) % 10) / 10 < litRatio;
          return <group key={`f-${c}`} position={[wx, y, frontZ]}>
            <mesh>
              <boxGeometry args={[0.88, 1.35, 0.08]}/>
              <StudioSurface spec={{kind: 'metal', color: '#222b33'}}/>
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[0.72, 1.18, 0.04]}/>
              {lit
                ? <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.15} roughness={0.2}/>
                : <StudioSurface spec={{kind: 'glass', color: '#3b5669', roughness: 0.15}}/>}
            </mesh>
          </group>;
        })}
        {Array.from({length: columns}, (_, c) => {
          const wz = ((c + 0.5) / columns - 0.5) * (depth * 0.76);
          const lit = ((seed + f * 19 + c * 11) % 10) / 10 < litRatio;
          return <group key={`s-${c}`} position={[sideX, y, wz]} rotation={[0, towardCenter * Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.88, 1.35, 0.08]}/>
              <StudioSurface spec={{kind: 'metal', color: '#222b33'}}/>
            </mesh>
            <mesh position={[0, 0, 0.03]}>
              <boxGeometry args={[0.72, 1.18, 0.04]}/>
              {lit
                ? <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.2} roughness={0.2}/>
                : <StudioSurface spec={{kind: 'glass', color: '#3b5669', roughness: 0.15}}/>}
            </mesh>
          </group>;
        })}
      </React.Fragment>;
    })}

    {/* Ground storefront glow & awning facing corridor */}
    {hasAwning && <group position={[towardCenter * (width * 0.5 + 0.35), 2.55, 0]}>
      <mesh rotation={[0, 0, -towardCenter * 0.25]} castShadow>
        <boxGeometry args={[0.9, 0.08, depth * 0.65]}/>
        <StudioSurface spec={{kind: 'fabric', color: neonAccent ?? '#94433a', wetness: rainWetness}}/>
      </mesh>
      <mesh position={[-towardCenter * 0.32, -1.1, 0]}>
        <boxGeometry args={[0.08, 1.8, depth * 0.55]}/>
        <meshStandardMaterial color="#ffd79e" emissive={neonAccent ?? '#ffba6b'} emissiveIntensity={0.95} roughness={0.25}/>
      </mesh>
    </group>}

    {/* Vertical neon signage */}
    {neonAccent && <group position={[towardCenter * (width * 0.5 + 0.24), height * 0.48, depth * 0.3]}>
      <mesh>
        <boxGeometry args={[0.14, height * 0.45, 0.45]}/>
        <StudioSurface spec={{kind: 'metal', color: '#1b242e'}}/>
      </mesh>
      <mesh position={[towardCenter * 0.09, 0, 0]}>
        <boxGeometry args={[0.05, height * 0.4, 0.34]}/>
        <meshStandardMaterial color={neonAccent} emissive={neonAccent} emissiveIntensity={2.1} roughness={0.2}/>
      </mesh>
    </group>}

    {/* Rooftop details */}
    {hasRooftopUnits && <>
      <mesh position={[-width * 0.2, height + 0.65, -depth * 0.18]} castShadow>
        <boxGeometry args={[1.2, 0.7, 1.1]}/>
        <StudioSurface spec={{kind: 'metal', color: '#616d78', weathering: 0.4, rust: 0.2}}/>
      </mesh>
      <mesh position={[width * 0.22, height + 0.5, depth * 0.16]} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.6, 12]}/>
        <StudioSurface spec={{kind: 'metal', color: '#55616b', weathering: 0.35}}/>
      </mesh>
    </>}
    {hasAntenna && <mesh position={[0, height + 1.8, 0]}>
      <cylinderGeometry args={[0.03, 0.08, 3.4, 8]}/>
      <StudioSurface spec={{kind: 'metal', color: '#8b99a6'}}/>
    </mesh>}
  </group>;
}

export function DetailedStreetLamp({
  position = [0, 0, 0],
  yaw = 0,
  lightColor = '#ffd59c',
  lightIntensity = 8,
  wetness = 0,
}: {position?: Vec3; yaw?: number; lightColor?: string; lightIntensity?: number; wetness?: number}) {
  return <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.25, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.22, 0.5, 12]}/>
      <StudioSurface spec={{kind: 'metal', color: '#28323c', wetness, weathering: 0.3}}/>
    </mesh>
    <mesh position={[0, 2.5, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.1, 4.4, 10]}/>
      <StudioSurface spec={{kind: 'metal', color: '#2b3642', wetness}}/>
    </mesh>
    <mesh position={[0.48, 4.65, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow>
      <cylinderGeometry args={[0.045, 0.055, 1.05, 8]}/>
      <StudioSurface spec={{kind: 'metal', color: '#2b3642', wetness}}/>
    </mesh>
    <mesh position={[0.98, 4.58, 0]} castShadow>
      <boxGeometry args={[0.42, 0.12, 0.26]}/>
      <StudioSurface spec={{kind: 'metal', color: '#1d252d'}}/>
    </mesh>
    <mesh position={[0.98, 4.49, 0]}>
      <boxGeometry args={[0.32, 0.06, 0.2]}/>
      <meshStandardMaterial color={lightColor} emissive={lightColor} emissiveIntensity={2.4}/>
    </mesh>
    {lightIntensity > 0 && <pointLight position={[0.98, 4.2, 0]} color={lightColor} intensity={lightIntensity} distance={13} decay={2}/>}
  </group>;
}

export function CargoShip({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  time = 0,
  swellAmplitude = 0.22,
  seed = 'cargo-ship',
}: {position?: Vec3; rotation?: Vec3; time?: number; swellAmplitude?: number; seed?: string | number}) {
  const spec = useMemo(() => generateCargoShipSpec(seed), [seed]);
  const hullGeo = useMemo(() => {
    const s = new Shape();
    // Top-down ship hull footprint (X = half-beam, Y -> Z length)
    s.moveTo(0, 17); // sharp bow
    s.quadraticCurveTo(3.9, 13.5, 4.3, 6);
    s.lineTo(4.3, -14.5);
    s.quadraticCurveTo(4.1, -16.8, 2.7, -17);
    s.lineTo(-2.7, -17);
    s.quadraticCurveTo(-4.1, -16.8, -4.3, -14.5);
    s.lineTo(-4.3, 6);
    s.quadraticCurveTo(-3.9, 13.5, 0, 17);
    const geo = new ExtrudeGeometry(s, {depth: 3.4, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.25, bevelSegments: 2});
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);
  useEffect(() => () => hullGeo.dispose(), [hullGeo]);

  // Subtle buoyancy heave & pitch from wave time
  const heave = Math.sin(time * 1.15) * swellAmplitude * 0.45;
  const pitch = Math.cos(time * 1.15) * 0.014 * (swellAmplitude / 0.22);
  const roll = Math.sin(time * 0.82) * 0.018 * (swellAmplitude / 0.22);

  return <group position={[position[0], position[1] + heave, position[2]]} rotation={[rotation[0] + pitch, rotation[1], rotation[2] + roll]}>
    {/* Main Steel Hull */}
    <mesh geometry={hullGeo} position={[0, -1.1, 0]} castShadow receiveShadow>
      <StudioSurface spec={{kind: 'metal', color: '#243442', weathering: 0.55, rust: 0.28, scratches: 0.3, repeat: [4, 6]}}/>
    </mesh>
    {/* Red anti-fouling lower waterline band */}
    <mesh position={[0, -0.35, 0]} scale={[1.01, 0.32, 0.99]} geometry={hullGeo}>
      <StudioSurface spec={{kind: 'metal', color: '#8f2d28', weathering: 0.5, rust: 0.25}}/>
    </mesh>
    {/* Main Deck */}
    <mesh position={[0, 2.38, -1.2]} receiveShadow>
      <boxGeometry args={[7.8, 0.18, 25]}/>
      <StudioSurface spec={{kind: 'metal', color: '#4c5964', weathering: 0.45, scratches: 0.2}}/>
    </mesh>

    {/* Multi-deck Bridge Superstructure (aft) */}
    <group position={[0, 2.4, -12.6]}>
      <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 4.4, 4.4]}/>
        <StudioSurface spec={{kind: 'metal', color: '#e6eaee', weathering: 0.22}}/>
      </mesh>
      {/* Bridge wings & dark glass */}
      <mesh position={[0, 4.8, 0.5]} castShadow>
        <boxGeometry args={[8.4, 1.35, 3.2]}/>
        <StudioSurface spec={{kind: 'metal', color: '#eff2f5'}}/>
      </mesh>
      <mesh position={[0, 4.85, 2.13]}>
        <boxGeometry args={[7.6, 0.72, 0.08]}/>
        <StudioSurface spec={{kind: 'glass', color: '#1b3545', roughness: 0.1}}/>
      </mesh>
      {/* Funnel / Smokestack */}
      <mesh position={[0, 6.2, -1.3]} castShadow>
        <cylinderGeometry args={[0.75, 0.95, 2.6, 14]}/>
        <StudioSurface spec={{kind: 'metal', color: '#c94332', weathering: 0.4, rust: 0.18}}/>
      </mesh>
      <mesh position={[0, 7.35, -1.3]}>
        <cylinderGeometry args={[0.76, 0.76, 0.42, 14]}/>
        <StudioSurface spec={{kind: 'metal', color: '#1e242b'}}/>
      </mesh>
      {/* Radar mast + warm bridge beacon */}
      <mesh position={[0, 7.0, 0.4]}>
        <cylinderGeometry args={[0.08, 0.16, 3.2, 8]}/>
        <StudioSurface spec={{kind: 'metal', color: '#bcc5ce'}}/>
      </mesh>
      <mesh position={[0, 8.6, 0.4]}>
        <sphereGeometry args={[0.16, 10, 8]}/>
        <meshStandardMaterial color="#ffdf9e" emissive="#ffb84d" emissiveIntensity={2.5}/>
      </mesh>
      {/* Port/Starboard navigation lights */}
      <mesh position={[-4.2, 5.1, 1.2]}><sphereGeometry args={[0.14, 8, 8]}/><meshStandardMaterial color="#ff4747" emissive="#ff2424" emissiveIntensity={2.4}/></mesh>
      <mesh position={[4.2, 5.1, 1.2]}><sphereGeometry args={[0.14, 8, 8]}/><meshStandardMaterial color="#42ff8a" emissive="#1fe86c" emissiveIntensity={2.4}/></mesh>
    </group>

    {/* Cargo Container Stacks */}
    {spec.containers.map((c, i) => (
      <mesh key={i} position={c.position} castShadow receiveShadow>
        <boxGeometry args={c.size}/>
        <StudioSurface spec={{kind: 'metal', color: c.color, weathering: 0.35, rust: 0.12, scratches: 0.25, repeat: [2, 1]}}/>
      </mesh>
    ))}

    {/* Deck Gantry Cranes */}
    {spec.cranes.map((cz, i) => (
      <group key={i} position={[0, 2.5, cz]}>
        <mesh position={[0, 2.6, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.45, 5.2, 10]}/>
          <StudioSurface spec={{kind: 'metal', color: '#d49a2a', weathering: 0.35, rust: 0.15}}/>
        </mesh>
        <mesh position={[1.8, 5.4, 1.8]} rotation={[0.45, 0.6, 0]} castShadow>
          <boxGeometry args={[0.28, 0.28, 7.2]}/>
          <StudioSurface spec={{kind: 'metal', color: '#d49a2a', weathering: 0.3}}/>
        </mesh>
      </group>
    ))}
  </group>;
}

export function ModernInteriorProps({accent = '#3c7c82', wetness = 0}: {accent?: string; wetness?: number}) {
  return <group>
    {/* Area Rug with woven fabric PBR */}
    <mesh position={[0, 0.015, 0.3]} receiveShadow>
      <boxGeometry args={[6.2, 0.03, 4.4]}/>
      <StudioSurface spec={{kind: 'fabric', color: '#cfc7b9', repeat: [4, 4]}}/>
    </mesh>
    {/* Modern Sectional Sofa */}
    <group position={[-2.6, 0, -2.5]} rotation={[0, 0.25, 0]}>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow><boxGeometry args={[3.6, 0.42, 1.35]}/><StudioSurface spec={{kind: 'fabric', color: '#566b73', repeat: [3, 2]}}/></mesh>
      <mesh position={[0, 0.85, -0.52]} castShadow receiveShadow><boxGeometry args={[3.6, 0.82, 0.32]}/><StudioSurface spec={{kind: 'fabric', color: '#4d6169', repeat: [3, 1]}}/></mesh>
      {[-1.68, 1.68].map((x, i) => <mesh key={i} position={[x, 0.65, 0]} castShadow><boxGeometry args={[0.26, 0.56, 1.32]}/><StudioSurface spec={{kind: 'fabric', color: '#4d6169'}}/></mesh>)}
      {[-1.1, 0, 1.1].map((x, i) => <mesh key={i} position={[x, 0.68, 0.05]} castShadow receiveShadow><boxGeometry args={[1.02, 0.26, 1.05]}/><StudioSurface spec={{kind: 'fabric', color: '#6b828a'}}/></mesh>)}
      <mesh position={[1.15, 0.94, -0.18]} rotation={[0.15, -0.2, 0.18]} castShadow><boxGeometry args={[0.45, 0.45, 0.18]}/><StudioSurface spec={{kind: 'fabric', color: accent}}/></mesh>
    </group>
    {/* Low Wood & Glass Coffee Table */}
    <group position={[-1.4, 0, 0.1]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow><boxGeometry args={[1.9, 0.08, 1.05]}/><StudioSurface spec={{kind: 'wood', color: '#7a5238', repeat: [2, 1]}}/></mesh>
      {[-0.8, 0.8].flatMap(x => [-0.4, 0.4].map(z => (
        <mesh key={`${x}-${z}`} position={[x, 0.24, z]} castShadow><cylinderGeometry args={[0.04, 0.03, 0.48, 8]}/><StudioSurface spec={{kind: 'metal', color: '#2b323b'}}/></mesh>
      )))}
      {/* Ceramic Mug & Book Stack */}
      <mesh position={[-0.35, 0.56, 0.1]} castShadow><boxGeometry args={[0.42, 0.08, 0.3]}/> <StudioSurface spec={{kind: 'fabric', color: '#8f463c'}}/></mesh>
      <mesh position={[0.42, 0.60, -0.12]} castShadow><cylinderGeometry args={[0.07, 0.06, 0.16, 12]}/><StudioSurface spec={{kind: 'ceramic', color: '#f0ece1'}}/></mesh>
    </group>
    {/* Walnut Bookshelf & Warm Architectural Floor Lamp */}
    <group position={[3.35, 0, -4.1]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 1.55, -0.25]} castShadow receiveShadow><boxGeometry args={[1.9, 3.1, 0.12]}/><StudioSurface spec={{kind: 'wood', color: '#5c3c28'}}/></mesh>
      {[-0.9, 0.9].map((x, i) => <mesh key={i} position={[x, 1.55, 0]} castShadow><boxGeometry args={[0.1, 3.1, 0.58]}/><StudioSurface spec={{kind: 'wood', color: '#5c3c28'}}/></mesh>)}
      {[0.25, 0.95, 1.65, 2.35, 3.05].map((y, i) => <mesh key={i} position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={[1.8, 0.07, 0.56]}/><StudioSurface spec={{kind: 'wood', color: '#6b4730'}}/></mesh>)}
      {[0.95, 1.65, 2.35].map((y, row) => [-0.55, -0.35, -0.15, 0.25, 0.45].map((bx, j) => (
        <mesh key={`${row}-${j}`} position={[bx, y + 0.24, 0.04]} castShadow>
          <boxGeometry args={[0.12, 0.36 + (j % 3) * 0.05, 0.32]}/>
          <StudioSurface spec={{kind: 'fabric', color: ['#a84a3c', '#3c6e78', '#c49a45', '#4c5b6e', '#785a4c'][(row + j) % 5]}}/>
        </mesh>
      )))}
    </group>
    {/* Warm Floor Lamp */}
    <group position={[-4.5, 0, -4.0]}>
      <mesh position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.32, 0.36, 0.08, 16]}/><StudioSurface spec={{kind: 'metal', color: '#b89b64'}}/></mesh>
      <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.035, 0.045, 2.75, 10]}/><StudioSurface spec={{kind: 'metal', color: '#b89b64'}}/></mesh>
      <mesh position={[0, 2.75, 0]} castShadow><cylinderGeometry args={[0.32, 0.48, 0.55, 18, 1, true]}/><meshStandardMaterial color="#fff0d4" emissive="#ffc678" emissiveIntensity={1.15} side={2}/></mesh>
      <pointLight position={[0, 2.6, 0.1]} color="#ffd499" intensity={9} distance={11} decay={2}/>
    </group>
    {/* Framed Wall Art */}
    <group position={[-2.2, 2.95, -5.85]}>
      <mesh castShadow><boxGeometry args={[2.1, 1.45, 0.08]}/><StudioSurface spec={{kind: 'wood', color: '#382a20'}}/></mesh>
      <mesh position={[0, 0, 0.035]}><boxGeometry args={[1.85, 1.2, 0.03]}/><StudioSurface spec={{kind: 'fabric', color: '#d8cfc0'}}/></mesh>
      <mesh position={[-0.2, 0.05, 0.055]}><circleGeometry args={[0.36, 20]}/><StudioSurface spec={{kind: 'fabric', color: accent}}/></mesh>
    </group>
    {wetness > 0 && <mesh position={[0, 0.002, 0]}><boxGeometry args={[0.01, 0.01, 0.01]}/></mesh>}
  </group>;
}

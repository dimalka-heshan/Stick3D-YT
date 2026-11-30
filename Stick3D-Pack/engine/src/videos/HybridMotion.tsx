import React from 'react';
import {useCurrentFrame,useVideoConfig} from 'remotion';
import {Vector3} from 'three';
import {AnimationV5Showcase} from './AnimationV5Showcase';
import type {AnimationSceneContent} from './AnimationV5Showcase';
import {CinematicScene} from '../v5/CinematicScene';
import {ShadowGroup} from '../v5/CinematicLights';
import {LIGHT_RIGS} from '../v5/cinematicLight';
import {ImageLighting,PBRSurface} from '../v5/HybridAssets';
import {hybridAsset,parseHybridRegistry} from '../v5/hybridRegistry';
import registryInput from '../../public/hybrid/registry.json';
import {WorldResourceBoundary} from '../v5/DirectedProduction';

const registry=parseHybridRegistry(registryInput);
const marble=hybridAsset(registry,'ph_marble_01','texture');
const paving=hybridAsset(registry,'ph_cobblestone_01','texture');
const hdri=hybridAsset(registry,'ph_venice_sunset','hdri');
const lighting={...LIGHT_RIGS.daylight,background:'#9fb8bf',ambient:.65,
  key:{...LIGHT_RIGS.daylight.key,intensity:2.0},
  fog:{color:'#9fb8bf',near:28,far:75}};

/** Flat y=0 support preserves every original contact target. Dressing stays behind the study area. */
export function HybridMotionStage(){
  return <>
    <ImageLighting asset={hdri}/>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[160,160]}/>
      <PBRSurface asset={marble} repeat={[22,22]} color="#abbcb6" roughness={.72} normalScale={.2}/>
    </mesh>
    <group>
      <mesh position={[0,2.5,-18]}>
        <boxGeometry args={[34,5,.6]}/>
        <PBRSurface asset={paving} repeat={[9,2]} color="#76918e" roughness={.9} normalScale={.35}/>
      </mesh>
      {[-13,-9,9,13].map(x=><group key={x} position={[x,0,-14]}>
        <mesh position={[0,2.5,0]}>
          <cylinderGeometry args={[.32,.42,5,20]}/>
          <PBRSurface asset={marble} repeat={[.45,2]} color="#d4d2be" roughness={.7} normalScale={.25}/>
        </mesh>
        <mesh position={[0,.12,0]}><boxGeometry args={[1.1,.24,1.1]}/><meshStandardMaterial color="#809592" roughness={.8}/></mesh>
        <mesh position={[0,5.12,0]}><boxGeometry args={[1.0,.24,1.0]}/><meshStandardMaterial color="#d3d1bb" roughness={.7}/></mesh>
      </group>)}
      <mesh position={[0,5.5,-14]}><boxGeometry args={[28,.4,.7]}/><meshStandardMaterial color="#bbc4af" roughness={.8}/></mesh>
    </group>
  </>;
}

/** Capability benchmark: the established motion/interaction evaluator and actors are reused verbatim. */
export function HybridMotion(){
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const renderScene=({camera,overlay,children}:AnimationSceneContent)=>{
    const view={...camera,fov:camera.fov??42,near:camera.near??.075,far:camera.far??120,roll:camera.roll??0,
      focusDistance:new Vector3(...camera.position).distanceTo(new Vector3(...camera.target))};
    return <CinematicScene camera={view} time={frame/fps} lighting={lighting} quality="cinematic"
      lightTarget={camera.target} shadowRadius={9} overlay={overlay}
      grade={{exposure:-.35,contrast:1.04,saturation:1.04,bloom:.035,vignette:.08,grain:0}}>
      <WorldResourceBoundary><ShadowGroup cast>{children}</ShadowGroup></WorldResourceBoundary>
    </CinematicScene>;
  };
  return <AnimationV5Showcase stage={<HybridMotionStage/>} renderScene={renderScene}/>;
}

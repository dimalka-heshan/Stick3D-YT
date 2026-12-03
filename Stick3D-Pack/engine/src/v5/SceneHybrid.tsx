import React from 'react';
import registryData from '../../public/hybrid/registry.json';
import {hybridAsset,parseHybridRegistry} from './hybridRegistry';
import {ImageLighting,ImportedModel,PBRSurface} from './HybridAssets';
import type {StoryScene} from './sceneSpec';

const registry=parseHybridRegistry(registryData);

export function SceneHybrid({hybrid}:{hybrid:NonNullable<StoryScene['hybrid']>}){
 const {hdri,floor,models}=hybrid;
 return <>
  {hdri&&<ImageLighting asset={hybridAsset(registry,hdri,'hdri')}/>}
  {floor&&<mesh position={floor.position} rotation={[-Math.PI/2,0,0]} receiveShadow>
   <planeGeometry args={floor.size}/>
   <PBRSurface asset={hybridAsset(registry,floor.texture,'texture')} repeat={floor.repeat} color={floor.tint} normalScale={.25} roughness={.9}/>
  </mesh>}
  {models.map((m,i)=><ImportedModel key={i} asset={hybridAsset(registry,m.asset,'model')} position={m.position} rotation={[0,m.yaw,0]} height={m.height}/>)}
 </>;
}

import React from 'react';
import {CatmullRomCurve3,Vector3} from 'three';
import {AssetMesh} from './Assets';
import {box,round,cylinder,sphere} from './assetCatalog';
import {StudioSurface} from './surfaces';
import {circuitState} from './concepts';
import type {StoryScene} from './sceneSpec';
import type {Vec3} from './rig';

const wire:Vec3[]=[[-.5,1.8,.15],[-.78,1.8,.15],[-.78,1.38,.15],[.78,1.38,.15],
  [.78,2.45,.15],[.15,2.45,.15],[.15,1.8,.15]];
const path=new CatmullRomCurve3(wire.map(p=>new Vector3(...p)),false,'centripetal',.2);
const parts=[
  round([0,1.95,0],[2.03,1.75,.14],'frame'),
  round([0,1.95,.08],[1.91,1.62,.07],'trim'),
  ...[-.66,.66].map(x=>cylinder([x,.55,0],[.08,1.1,.08],'metal')),
  round([0,.045,0],[1.8,.09,.72],'frame'),
  round([-.45,1.39,.23],[.49,.25,.3],'accent'),
  ...[-.5,.15].map(x=>sphere([x,1.8,.15],[.14,.14,.14],'metal')),
  cylinder([.61,2.4,.19],[.26,.18,.26],'frame'),
];
export function CircuitVisual({definition,time}:{definition:StoryScene['concepts'][number];time:number}){
  const state=circuitState(definition.switch,time);
  return <group position={definition.position} scale={definition.scale}>
    {parts.map((p,i)=><AssetMesh key={i} part={p} materials={{trim:{color:'#e4d4ae',normalScale:.06,roughness:.88},accent:{color:'#ca6953'},frame:{color:'#354653',normalScale:.12}}}/>)}
    <mesh><tubeGeometry args={[path,64,.032,8,false]}/><StudioSurface spec={{kind:'metal',color:'#ac7040',roughness:.5}}/></mesh>
    <group position={[-.5,1.8,.14]} rotation={[0,0,state.angle]}>
      <AssetMesh part={round([.325,0,0],[.65,.075,.075],'metal')} materials={{metal:{color:'#c98445',roughness:.45}}}/>
      <AssetMesh part={sphere([.65,0,0],[.16,.16,.16],'frame')}/>
    </group>
    <mesh position={[.61,2.62,.19]}><sphereGeometry args={[.24,28,20]}/>
      <StudioSurface spec={{kind:'emissive',color:state.powered?'#ffe7a4':'#8a999b',emission:state.powered?2.6:0,roughness:.38}}/>
    </mesh>
    {state.powered&&<>
      <pointLight position={[.61,2.65,.5]} intensity={1.5} color="#ffda87" distance={3}/>
      {Array.from({length:18},(_,i)=>{
        const u=((time*.23+i/18)%1+1)%1,p=path.getPoint(u);
        return <mesh key={i} position={p}><sphereGeometry args={[.049,8,6]}/><meshBasicMaterial color="#ffdf68"/></mesh>;
      })}
    </>}
    <AssetMesh part={box([-.6,1.39,.393],[.08,.035,.01],'trim')}/>
    <AssetMesh part={box([-.6,1.39,.395],[.035,.08,.01],'trim')}/>
    <AssetMesh part={box([-.31,1.39,.395],[.08,.035,.01],'trim')}/>
  </group>;
}


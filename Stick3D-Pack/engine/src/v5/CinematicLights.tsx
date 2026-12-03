import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {BackSide, Group, Mesh, Object3D} from 'three';
import type {DirectionalLight, Vector3Tuple} from 'three';
import type {LightRig} from './cinematicLight';
import type {Vec3} from './rig';
import {stableShadowFrame} from './shadowProjection';

export function CinematicLights({rig,target=[0,1.4,0],shadowSize=0,shadowRadius=6,bounceIntensity=0}: {
  rig:LightRig; target?:Vec3; shadowSize?:number; shadowRadius?:number; bounceIntensity?:number;
}) {
  const pivot=useMemo(()=>new Object3D(),[]);
  const shadowPivot=useMemo(()=>new Object3D(),[]);
  const shadow=shadowSize>0?stableShadowFrame(target,rig.key.offset,shadowRadius,shadowSize):{target,position:[target[0]+rig.key.offset[0],target[1]+rig.key.offset[1],target[2]+rig.key.offset[2]] as Vec3};
  const key=useRef<DirectionalLight>(null);
  useLayoutEffect(()=>{
    pivot.position.set(...target);
    pivot.updateMatrixWorld(true);
    shadowPivot.position.set(...shadow.target);
    shadowPivot.updateMatrixWorld(true);
    if(key.current){
      key.current.shadow.camera.updateProjectionMatrix();
      key.current.shadow.needsUpdate=true;
    }
  },[pivot,shadowPivot,...target,...shadow.target,shadowRadius]);
  const place=(offset:Vec3):Vector3Tuple=>[target[0]+offset[0],target[1]+offset[1],target[2]+offset[2]];
  return <>
    <hemisphereLight args={[rig.sky,rig.ground,rig.ambient]}/>
    <directionalLight ref={key} target={shadowPivot} color={rig.key.color} intensity={rig.key.intensity} position={shadow.position}
      castShadow={shadowSize>0} shadow-mapSize-width={shadowSize||512} shadow-mapSize-height={shadowSize||512}
      shadow-camera-left={-shadowRadius} shadow-camera-right={shadowRadius}
      shadow-camera-top={shadowRadius} shadow-camera-bottom={-shadowRadius}
      shadow-camera-near={.3} shadow-camera-far={40} shadow-bias={-.00016} shadow-normalBias={.03} shadow-radius={2.8}/>
    <directionalLight target={pivot} color={rig.fill.color} intensity={rig.fill.intensity} position={place(rig.fill.offset)}/>
    <directionalLight target={pivot} color={rig.rim.color} intensity={rig.rim.intensity} position={place(rig.rim.offset)}/>
    {bounceIntensity>0&&<pointLight position={[target[0],target[1]+.6,target[2]+.9]} color={rig.ground} intensity={bounceIntensity} distance={10} decay={2}/>}
  </>;
}

/** Wrap selected caster/receiver sets. Omit transparent media and inverse hulls. */
export function ShadowGroup({cast=false,receive=true,children}:React.PropsWithChildren<{cast?:boolean;receive?:boolean}>) {
  const group=useRef<Group>(null);
  useLayoutEffect(()=>{
    const prior:{mesh:Mesh;cast:boolean;receive:boolean}[]=[];
    group.current?.traverse(object=>{
      const mesh=object as Mesh;
      if(!mesh.isMesh)return;
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      if(materials.some(m=>m.transparent||m.side===BackSide))return;
      prior.push({mesh,cast:mesh.castShadow,receive:mesh.receiveShadow});
      mesh.castShadow=cast;
      mesh.receiveShadow=receive;
    });
    return ()=>{for(const state of prior){state.mesh.castShadow=state.cast;state.mesh.receiveShadow=state.receive;}};
  });
  return <group ref={group}>{children}</group>;
}

/** Dual-falloff contact occlusion approximation for furniture corners and actor stance grounding. */
export function GroundOcclusion({position,radius=.65,opacity=.32,stretch=1}: {
  position:Vec3;radius?:number;opacity?:number;stretch?:number;
}) {
  return <mesh position={position} rotation={[-Math.PI/2,0,0]} scale={[radius*2,radius*2*stretch,1]}>
    <planeGeometry/>
    <shaderMaterial transparent depthWrite={false} uniforms={{opacity:{value:opacity}}}
      vertexShader={`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 p;uniform float opacity;void main(){float r=length(p-.5)*2.;float core=pow(1.-smoothstep(.0,.42,r),2.1)*.55;float halo=pow(1.-smoothstep(.0,1.,r),1.55)*.65;gl_FragColor=vec4(.014,.018,.028,opacity*clamp(core+halo,0.,1.));}`}/>
  </mesh>;
}

/** Disk of nearby point emitters for a broad, shadowless practical source. */
export function PracticalLight({position,color='#ffcc83',intensity=8,radius=.18,distance=5}: {
  position:Vec3;color?:string;intensity?:number;radius?:number;distance?:number;
}) {
  return <group position={position}>
    {[-1,0,1].map(x=><pointLight key={x} position={[x*radius,0,0]} color={color} intensity={intensity/3} distance={distance} decay={2}/>)}
  </group>;
}

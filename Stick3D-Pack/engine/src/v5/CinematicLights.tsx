import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {BackSide, Group, Mesh, Object3D} from 'three';
import type {DirectionalLight, Vector3Tuple} from 'three';
import type {LightRig} from './cinematicLight';
import type {Vec3} from './rig';

export function CinematicLights({rig,target=[0,1.4,0],shadowSize=0,shadowRadius=6}: {
  rig:LightRig; target?:Vec3; shadowSize?:number; shadowRadius?:number;
}) {
  const pivot=useMemo(()=>new Object3D(),[]);
  const key=useRef<DirectionalLight>(null);
  useLayoutEffect(()=>{
    pivot.position.set(...target);
    pivot.updateMatrixWorld(true);
    if(key.current){
      key.current.shadow.camera.updateProjectionMatrix();
      key.current.shadow.needsUpdate=true;
    }
  },[pivot,...target,shadowRadius]);
  const place=(offset:Vec3):Vector3Tuple=>[target[0]+offset[0],target[1]+offset[1],target[2]+offset[2]];
  return <>
    <hemisphereLight args={[rig.sky,rig.ground,rig.ambient]}/>
    <directionalLight ref={key} target={pivot} color={rig.key.color} intensity={rig.key.intensity} position={place(rig.key.offset)}
      castShadow={shadowSize>0} shadow-mapSize-width={shadowSize||512} shadow-mapSize-height={shadowSize||512}
      shadow-camera-left={-shadowRadius} shadow-camera-right={shadowRadius}
      shadow-camera-top={shadowRadius} shadow-camera-bottom={-shadowRadius}
      shadow-camera-near={.3} shadow-camera-far={32} shadow-bias={-.00018} shadow-normalBias={.035} shadow-radius={2.2}/>
    <directionalLight target={pivot} color={rig.fill.color} intensity={rig.fill.intensity} position={place(rig.fill.offset)}/>
    <directionalLight target={pivot} color={rig.rim.color} intensity={rig.rim.intensity} position={place(rig.rim.offset)}/>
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

/** Hemisphere occlusion approximation for furniture corners and actor contact. */
export function GroundOcclusion({position,radius=.65,opacity=.27,stretch=1}: {
  position:Vec3;radius?:number;opacity?:number;stretch?:number;
}) {
  return <mesh position={position} rotation={[-Math.PI/2,0,0]} scale={[radius*2,radius*2*stretch,1]}>
    <planeGeometry/>
    <shaderMaterial transparent depthWrite={false} uniforms={{opacity:{value:opacity}}}
      vertexShader={`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 p;uniform float opacity;void main(){float r=length(p-.5)*2.;gl_FragColor=vec4(.018,.023,.035,opacity*pow(1.-smoothstep(.0,1.,r),1.65));}`}/>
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

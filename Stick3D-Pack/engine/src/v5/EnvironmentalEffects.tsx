import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AdditiveBlending, Color, InstancedMesh, NormalBlending, Object3D, Vector3} from 'three';
import {effectColor,sampleArc,sampleParticles} from './cinematicEffects';
import type {ArcSpec,EffectSpec} from './cinematicEffects';
import {CINEMA_QUALITY} from './cinematicTimeline';
import type {Quality} from './cinematicTimeline';

const particleVertex=`
attribute float alpha;
varying vec2 p;
varying float opacity;
varying float distanceToView;
uniform float billboard;
void main(){
  vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  vec4 world=modelViewMatrix*instanceMatrix*vec4(position,1.);
  if(billboard>.5){
    vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    world=center+vec4(position.xy*span,0.,0.);
  }
  p=uv;
  opacity=alpha;
  distanceToView=-center.z;
  gl_Position=projectionMatrix*world;
}`;
const particleFragment=`
uniform vec3 tint;
uniform float soft;
varying vec2 p;
varying float opacity;
varying float distanceToView;
void main(){
  float halo=1.-smoothstep(.10,.5,length(p-.5));
  float a=mix(1.,halo*halo,soft)*opacity*smoothstep(.2,.85,distanceToView);
  if(a<.003)discard;
  gl_FragColor=vec4(tint,a);
  #include <colorspace_fragment>
}`;

export function EnvironmentalParticles({effect,frame,fps,quality='hero',density=CINEMA_QUALITY[quality].particles}:{
  effect:EffectSpec;frame:number;fps:number;density?:number;quality?:Quality;
}) {
  const count=Math.max(0,Math.min(1200,Math.floor((effect.count??64)*Math.min(1,Math.max(0,density)))));
  const samples=sampleParticles({...effect,count},frame,fps);
  const alphaData=useMemo(()=>new Float32Array(count),[count]);
  const mesh=useRef<InstancedMesh>(null);
  const stripe=['rain','sparks','wind'].includes(effect.kind);
  const solid=effect.kind==='debris';
  const additive=['fire','sparks','embers','magic','shockwave','caustics','lensGlint'].includes(effect.kind);
  useLayoutEffect(()=>{
    const node=mesh.current;
    if(!node)return;
    const transform=new Object3D(),up=new Vector3(0,1,0);
    const alpha=node.geometry.getAttribute('alpha');
    samples.forEach((p,i)=>{
      transform.position.set(...p.position);
      if(stripe)transform.quaternion.setFromUnitVectors(up,new Vector3(...p.velocity).normalize());
      const length=effect.kind==='rain'?.58:effect.kind==='wind'?.36:.14;
      transform.scale.set(p.size,stripe?length:p.size,p.size);
      transform.updateMatrix();
      node.setMatrixAt(i,transform.matrix);
      alpha.setX(i,p.opacity);
    });
    node.count=samples.length;
    node.instanceMatrix.needsUpdate=true;
    alpha.needsUpdate=true;
  });
  if(count===0)return null;
  return <instancedMesh key={count} ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}>
    {solid?<dodecahedronGeometry args={[.6,0]}><instancedBufferAttribute attach="attributes-alpha" args={[alphaData,1]}/></dodecahedronGeometry>:
      stripe?<boxGeometry><instancedBufferAttribute attach="attributes-alpha" args={[alphaData,1]}/></boxGeometry>:
      <planeGeometry args={[2,2]}><instancedBufferAttribute attach="attributes-alpha" args={[alphaData,1]}/></planeGeometry>}
    <shaderMaterial transparent depthWrite={false} blending={additive?AdditiveBlending:NormalBlending}
      vertexShader={particleVertex} fragmentShader={particleFragment}
      uniforms={{tint:{value:new Color(effect.color??effectColor(effect.kind)).multiplyScalar(additive?1.85:1)},
        soft:{value:solid||stripe?0:1},billboard:{value:solid||stripe?0:1}}}/>
  </instancedMesh>;
}

export function ElectricArc({effect,frame,fps}:{effect:ArcSpec;frame:number;fps:number}) {
  const arc=sampleArc(effect,frame,fps);
  return <>{arc.lines.flatMap((line,index)=>line.slice(1).map((point,i)=>{
    const a=new Vector3(...line[i]),b=new Vector3(...point),delta=b.clone().sub(a);
    const rotation=new Object3D().quaternion.setFromUnitVectors(new Vector3(0,1,0),delta.clone().normalize());
    return <mesh key={index+'-'+i} position={a.lerp(b,.5).toArray()} quaternion={rotation} scale={[1,delta.length(),1]}>
      <cylinderGeometry args={[index===0?.024:.012,index===0?.024:.012,1,5]}/>
      <meshBasicMaterial color={new Color(effect.color??effectColor(effect.kind)).multiplyScalar(2.6)}
        transparent opacity={arc.opacity} depthWrite={false}/>
    </mesh>;
  }))}</>;
}

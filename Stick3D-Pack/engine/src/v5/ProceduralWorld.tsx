import React, {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, ShaderMaterial, Vector2, Vector3} from 'three';
import {generateTerrain, scatterPoints, waveAt, windAt} from './procedural';
import type {ScatterParams, ScatterPoint, TerrainParams, WaveParams, WindParams} from './procedural';
import type {Vec3} from './rig';
import {leafBladeData} from './scenicLayout';
import {buildProceduralTextures} from './proceduralMaterials';

function geometryFrom(params:TerrainParams) {
  const data=generateTerrain(params),geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(data.positions,3));
  geometry.setAttribute('normal',new BufferAttribute(data.normals,3));
  geometry.setAttribute('uv',new BufferAttribute(data.uvs,2));
  geometry.setIndex(new BufferAttribute(data.indices,1));geometry.computeBoundingSphere();return geometry;
}
/** Centered world-space heightfield. An optional material element can provide registry PBR maps. */
export function Terrain({params,material,color='#697651',receiveShadow=true}:{params:TerrainParams;material?:React.ReactNode;color?:string;receiveShadow?:boolean}) {
  const geometry=useMemo(()=>geometryFrom(params),[params.seed,params.width,params.depth,params.segmentsX,params.segmentsZ,params.amplitude,params.frequency,params.octaves,params.baseHeight]);
  const fallback=useMemo(()=>new MeshStandardMaterial({color,roughness:.95}),[color]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>fallback.dispose(),[fallback]);
  return <mesh geometry={geometry} receiveShadow={receiveShadow}>
    {material??<primitive object={fallback} attach="material"/>}
  </mesh>;
}

type Instance = {matrix:Matrix4;color:string};
function compose(position:Vec3,rotation:Vec3,scale:Vec3) {
  return new Matrix4().compose(new Vector3(...position),new Quaternion().setFromEuler(new Euler(...rotation)),new Vector3(...scale));
}
function segment(a:Vec3,b:Vec3,radius:number) {
  const start=new Vector3(...a),end=new Vector3(...b),delta=end.clone().sub(start);
  return new Matrix4().compose(start.add(end).multiplyScalar(.5),new Quaternion().setFromUnitVectors(new Vector3(0,1,0),delta.clone().normalize()),new Vector3(radius,delta.length(),radius));
}
function Instances({items,geometry,roughness=1,surface='foliage'}:{items:Instance[];geometry:BufferGeometry;roughness?:number;surface?:'bark'|'foliage'}) {
  const ref=useRef<InstancedMesh>(null);
  const textures=useMemo(()=>buildProceduralTextures({kind:surface,seed:317,repeat:surface==='bark'?[1,4]:[1,1]}),[surface]);
  const material=useMemo(()=>new MeshStandardMaterial({roughness,side:DoubleSide,map:textures.map,normalMap:textures.normalMap,normalScale:new Vector2(surface==='bark'?.18:.25,surface==='bark'?.18:.25),roughnessMap:textures.roughnessMap}),[roughness,textures,surface]);
  useEffect(()=>()=>textures.dispose(),[textures]);
  useEffect(()=>()=>material.dispose(),[material]);
  useLayoutEffect(()=>{
    const mesh=ref.current;if(!mesh)return;
    items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,new Color(item.color));});
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[items]);
  return <instancedMesh key={items.length} ref={ref} args={[geometry,material,items.length]} castShadow receiveShadow/>;
}

/** A curved, tapered blade with alternating notches, shared by every palm/grass instance. */
function frondGeometry() {
  const g=new BufferGeometry(),data=leafBladeData(12);
  g.setAttribute('position',new BufferAttribute(data.positions,3));g.setAttribute('uv',new BufferAttribute(data.uvs,2));g.setIndex(new BufferAttribute(data.indices,1));g.computeVertexNormals();return g;
}

export type VegetationScatterProps={params:ScatterParams;placements?:readonly ScatterPoint[];time:number;kind?:'tree'|'plant'|'palm';wind?:WindParams;trunkColor?:string;leafColor?:string};
/** Three shared instanced meshes at most. The absolute time prop controls every bend. */
export function VegetationScatter({params,placements,time,kind='tree',wind,trunkColor='#66503b',leafColor='#42744d'}:VegetationScatterProps) {
  const points=useMemo(()=>placements??scatterPoints(params),[params,placements]);
  const wood=useMemo(()=>new CylinderGeometry(.72,1,1,9),[]),blade=useMemo(frondGeometry,[]);
  useEffect(()=>()=>{wood.dispose();blade.dispose();},[wood,blade]);
  const {trunks,branches,leaves}=useMemo(()=>{
    const trunks:Instance[]=[],branches:Instance[]=[],leaves:Instance[]=[];
    for(const point of points){
      const [x,y,z]=point.position,s=point.scale,r=point.rotation,h=(kind==='palm'?4.5:kind==='plant'?.45:3.3)*s;
      const w=windAt(point.position,time,wind),bend:Vec3=[w[0]*s,0,w[2]*s];
      const base:Vec3=[x,y,z],top:Vec3=[x+bend[0],y+h,z+bend[2]];
      const shade=new Color(leafColor).multiplyScalar(.8+point.variation*.4).getStyle();
      if(kind!=='plant')trunks.push({matrix:segment(base,top,(kind==='palm'?.13:.18)*s),color:trunkColor});
      if(kind==='tree'){
        // Staggered radial limbs and overlapping lobes form an irregular branching crown.
        for(let j=0;j<6;j++){
          const angle=r+j*2.39996,level=.49+(j%3)*.15,length=(.8+point.variation*.4)*s;
          const a:Vec3=[x+bend[0]*level,y+h*level,z+bend[2]*level];
          const b:Vec3=[top[0]+Math.cos(angle)*length,y+h*(level+.17),top[2]+Math.sin(angle)*length];
          branches.push({matrix:segment(a,b,.065*s),color:trunkColor});
          for(let k=0;k<12;k++){
            const a=angle+k*2.39996,ring=.15+(k%3)*.25;
            const tint=new Color(leafColor).multiplyScalar(.72+((k+j)%5)*.085+point.variation*.16).getStyle();
            leaves.push({matrix:compose([b[0]+Math.cos(a)*ring*s,b[1]+(k%3)*.16*s,b[2]+Math.sin(a)*ring*s],[-.7+(k%4)*.38+w[0]*.2,a,w[2]*.2],[.95*s,.85*s,.85*s]),color:tint});
          }
        }
        for(let j=0;j<10;j++)leaves.push({matrix:compose([top[0],top[1]+(j%3)*.1*s,top[2]],[-.5,r+j*2.39996,0],[s,s,.8*s]),color:shade});
      }else{
        const count=kind==='palm'?9:7;
        for(let j=0;j<count;j++){
          const angle=r+j*Math.PI*2/count,flutter=windAt([x+j*.1,y,z],time,{...wind,strength:(wind?.strength??.16)*.45});
          leaves.push({matrix:compose(kind==='palm'?top:[x,y+.05,z],[-.16+(j%3)*.1+flutter[0],angle,flutter[2]],[(kind==='palm'?1.1:.55)*s,(kind==='palm'?1:.7)*s,(kind==='palm'?1:.55)*s]),color:shade});
        }
      }
    }return {trunks,branches,leaves};
  },[points,time,kind,wind,trunkColor,leafColor]);
  return <group>
    {trunks.length>0&&<Instances geometry={wood} items={trunks} surface="bark"/>}
    {branches.length>0&&<Instances geometry={wood} items={branches} surface="bark"/>}
    {leaves.length>0&&<Instances geometry={blade} items={leaves}/>}
  </group>;
}

const waterVertex=`
uniform float uTime,uAmplitude,uK,uSpeed,uPhase; uniform vec2 uDirection;
varying vec3 vWorld,vNormal; varying float vCrest;
void main(){
  vec3 p=position;vec2 d=uDirection;vec2 e=vec2(-d.y,d.x);vec2 g=normalize(d*.65+e*.75);
  float a=dot(p.xz,d)*uK-uTime*uSpeed+uPhase;
  float b=dot(p.xz,e)*uK*1.73-uTime*uSpeed*1.31+uPhase;
  float c=dot(p.xz,g)*uK*2.91-uTime*uSpeed*1.92+uPhase*.5;
  float h=uAmplitude*(.58*sin(a)+.27*sin(b)+.15*sin(c));
  p.y+=h;
  vCrest=smoothstep(uAmplitude*.35,uAmplitude*.95,h);
  vec2 slope=uAmplitude*uK*(.58*cos(a)*d+.467*cos(b)*e+.436*cos(c)*g);
  vWorld=(modelMatrix*vec4(p,1.)).xyz;
  vNormal=normalize(mat3(modelMatrix)*vec3(-slope.x,1.,-slope.y));
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;
const waterFragment=`
uniform float uTime,uOpacity,uSpeed,uK;uniform vec3 uColor,uDeepColor;uniform vec2 uDirection;
varying vec3 vWorld,vNormal; varying float vCrest;
void main(){
  vec3 view=normalize(cameraPosition-vWorld);
  // Micro-ripple normal perturbation for crisp surface sparkle
  float micro=sin(vWorld.x*3.7+uTime*1.8)*cos(vWorld.z*4.3-uTime*1.5)*.065;
  vec3 n=normalize(vNormal+vec3(micro,0.,micro*.8));
  float fresnel=pow(1.-max(dot(view,n),0.),3.2);
  vec3 sunDir=normalize(vec3(-.35,1.,.45));
  float light=.58+.42*max(dot(n,sunDir),0.);
  vec3 skyReflect=mix(uColor*1.25,vec3(.88,.95,1.),fresnel*.65);
  float stripe=sin(dot(vWorld.xz,uDirection)*uK*2.2-uTime*uSpeed*1.7+sin(vWorld.z*uK));
  float foam=clamp(smoothstep(.92,1.,stripe)*.18+vCrest*.35,0.,.45);
  vec3 base=mix(uDeepColor,uColor,.32+fresnel*.55)*light;
  vec3 color=mix(base,skyReflect,fresnel*.48)+vec3(.92,.97,1.)*foam;
  color+=pow(max(dot(reflect(-sunDir,n),view),0.),96.)*.85;
  gl_FragColor=vec4(color,uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export type FlowWaterProps={time:number;width?:number;depth?:number;segments?:number;position?:Vec3;waves?:WaveParams;color?:string;deepColor?:string;opacity?:number};
/** Stylized analytic ripples and moving highlights; not a fluid simulation or SSR. */
export function FlowWater({time,width=20,depth=20,segments=64,position=[0,0,0],waves={},color='#70c4c4',deepColor='#123f51',opacity=.9}:FlowWaterProps) {
  waveAt(0,0,time,waves);
  if(!Number.isFinite(opacity)||opacity<0||opacity>1)throw new Error('Water opacity must be in [0,1]');
  const geometry=useMemo(()=>geometryFrom({seed:0,width,depth,amplitude:0,segmentsX:segments,segmentsZ:segments}),[width,depth,segments]);
  const material=useMemo(()=>new ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,transparent:true,depthWrite:false,side:DoubleSide,
    uniforms:{uTime:{value:0},uAmplitude:{value:.1},uK:{value:1},uSpeed:{value:1},uPhase:{value:0},uDirection:{value:[1,0]},uColor:{value:new Color()},uDeepColor:{value:new Color()},uOpacity:{value:.9}}}),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  useLayoutEffect(()=>{
    const u=material.uniforms,d=waves.direction??[1,.3],length=Math.hypot(...d);
    u.uTime.value=time;u.uAmplitude.value=waves.amplitude??.1;u.uK.value=Math.PI*2/(waves.wavelength??3);u.uSpeed.value=waves.speed??1;u.uPhase.value=waves.phase??0;
    u.uDirection.value=[d[0]/length,d[1]/length];u.uColor.value.set(color);u.uDeepColor.value.set(deepColor);u.uOpacity.value=opacity;
    // Account for the shader's displacement when computing culling bounds.
    if(geometry.boundingSphere)geometry.boundingSphere.radius=Math.hypot(width/2,depth/2,waves.amplitude??.1);
  },[material,geometry,time,waves.amplitude,waves.wavelength,waves.speed,waves.phase,waves.direction,color,deepColor,opacity,width,depth]);
  return <mesh geometry={geometry} material={material} position={position} dispose={null}/>;
}

export type LightShaft={from:Vec3;to:Vec3;radius?:number;sourceRadius?:number;color?:string;opacity?:number};
const shaftVertex=`varying vec2 vUv;varying vec3 vWorld,vNormal;void main(){vUv=uv;vWorld=(modelMatrix*vec4(position,1.)).xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`;
const shaftFragment=`uniform vec3 uColor;uniform float uOpacity;varying vec2 vUv;varying vec3 vWorld,vNormal;void main(){float edge=pow(abs(dot(normalize(cameraPosition-vWorld),normalize(vNormal))),.7);float ends=smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.65,1.,vUv.y));gl_FragColor=vec4(uColor,uOpacity*edge*ends);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
function Shaft({beam}:{beam:LightShaft}) {
  const from=new Vector3(...beam.from),to=new Vector3(...beam.to),delta=to.clone().sub(from),length=delta.length();
  const radius=beam.radius??1.4,sourceRadius=beam.sourceRadius??.03,opacity=beam.opacity??.09;
  if(![...beam.from,...beam.to,radius,sourceRadius,opacity,length].every(Number.isFinite)||length<=0||radius<=0||sourceRadius<0||opacity<0||opacity>1)throw new Error('Invalid light shaft');
  const material=useMemo(()=>new ShaderMaterial({vertexShader:shaftVertex,fragmentShader:shaftFragment,transparent:true,depthWrite:false,side:DoubleSide,uniforms:{uColor:{value:new Color(beam.color??'#fff0bc')},uOpacity:{value:opacity}}}),[beam.color,opacity]);
  const geometry=useMemo(()=>new CylinderGeometry(radius,sourceRadius,length,24,1,true),[radius,sourceRadius,length]);
  useEffect(()=>()=>material.dispose(),[material]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const quaternion=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),delta.normalize());
  return <mesh position={from.add(to).multiplyScalar(.5)} quaternion={quaternion} material={material} geometry={geometry} dispose={null}/>;
}
/** Transparent cone approximation. These beams do not integrate volumetric light or sample occluders. */
export function LightShafts({beams}:{beams:readonly LightShaft[]}) {return <group>{beams.map((beam,i)=><Shaft key={i} beam={beam}/>)}</group>;}

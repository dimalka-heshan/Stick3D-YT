import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {Color,DoubleSide,BufferGeometry,BufferAttribute,ExtrudeGeometry,InstancedMesh,Object3D,Shape} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {StudioSurface} from './surfaces';
import {VegetationScatter} from './ProceduralWorld';
import {botanicalPlacement,leafBladeData} from './scenicLayout';
import type {Vec3} from './rig';
import type {SurfaceSpec} from './surfaceDefs';

/** Soft manufactured edges, with a real silhouette and predictable dimensions. */
export function BeveledBlock({position,size,radius=.035,surface,rotation}:
 {position:Vec3;size:Vec3;radius?:number;surface:SurfaceSpec;rotation?:Vec3}){
 const geometry=useMemo(()=>new RoundedBoxGeometry(...size,2,Math.min(radius,Math.min(...size)*.25)),[...size,radius]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh position={position} rotation={rotation} geometry={geometry} castShadow receiveShadow><StudioSurface spec={surface}/></mesh>;
}

/** Opaque glazing behind proud jambs: no sorting-dependent transparency over a solid wall. */
export function ArchitecturalWindow({position,width=1,height=1.8,trim='#ddcbb2',glow='#9bb5bc',lit=false}:
 {position:Vec3;width?:number;height?:number;trim?:string;glow?:string;lit?:boolean}){
 return <group position={position}>
  <BeveledBlock position={[0,0,.035]} size={[width+.18,height+.18,.14]} surface={{kind:'stone',color:trim,weathering:.12}}/>
  <mesh position={[0,0,.115]}><boxGeometry args={[width,height,.035]}/><meshStandardMaterial color={lit?glow:'#243f48'} roughness={.23} metalness={.15} emissive={glow} emissiveIntensity={lit?.65:.035}/></mesh>
  {[-1,1].map(s=><React.Fragment key={s}>
   <BeveledBlock position={[s*(width/2+.035),0,.14]} size={[.08,height+.18,.18]} surface={{kind:'wood',color:trim}}/>
   <BeveledBlock position={[0,s*(height/2+.04),.14]} size={[width+.18,.08,.18]} surface={{kind:'wood',color:trim}}/>
  </React.Fragment>)}
  <BeveledBlock position={[0,0,.16]} size={[.045,height,.065]} surface={{kind:'metal',color:trim,pbrProcedural:false}}/>
  <BeveledBlock position={[0,-height*.1,.16]} size={[width,.045,.065]} surface={{kind:'metal',color:trim,pbrProcedural:false}}/>
  <BeveledBlock position={[0,-height/2-.12,.2]} size={[width+.42,.13,.46]} surface={{kind:'stone',color:trim,weathering:.2}}/>
 </group>;
}

export function StripedAwning({position,width=3,depth=1.2,color='#6e9c92',time=0}:
 {position:Vec3;width?:number;depth?:number;color?:string;time?:number}){
 const geometry=useMemo(()=>{
  const g=new BufferGeometry(),p:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let j=0;j<=8;j++){
   const t=j/8;
   p.push(-width/16,-.24*t+.09*Math.sin(t*Math.PI),t*depth,width/16,-.24*t+.09*Math.sin(t*Math.PI),t*depth);
   uv.push(0,t,1,t);if(j<8){const i=j*2;indices.push(i,i+2,i+1,i+1,i+2,i+3);}
  }
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));g.setIndex(indices);g.computeVertexNormals();return g;
 },[width,depth]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <group position={position} rotation={[Math.sin(time*.9)*.006,0,0]}>
  {Array.from({length:8},(_,i)=><group key={i} position={[(i-3.5)*width/8,0,0]}>
   <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={i%2?'#e7dac3':color} roughness={.98} side={DoubleSide}/></mesh>
   <mesh position={[0,-.32,depth-.015]}><boxGeometry args={[width/8,.16,.025]}/><meshStandardMaterial color={i%2?'#e7dac3':color} roughness={.98}/></mesh>
  </group>)}
 </group>;
}

/** Instanced broad leaves fill foreground and middle ground while keeping the action corridor open. */
export function BotanicalBed({seed='bed',time=0,width=26,depth=28,count=80,corridor=2.5,heightAt}:
 {seed?:string;time?:number;width?:number;depth?:number;count?:number;corridor?:number;heightAt?:(x:number,z:number)=>number}){
 const points=useMemo(()=>botanicalPlacement({seed,count,width,depth,corridor,heightAt}).map(({yaw,...p})=>({...p,rotation:yaw})),[seed,count,width,depth,corridor,heightAt]);
 const params=useMemo(()=>({seed,count,width,depth}),[seed,count,width,depth]);
 return <VegetationScatter params={params} placements={points} time={time} kind="plant" leafColor="#4b804c" wind={{seed:41,strength:.09,speed:.7}}/>;
}

/** One leaf draw call per broadleaf tree, rather than one opaque ball per crown lobe. */
export function LeafCanopy({clusters,color,sway=[0,0,0]}:{clusters:readonly {position:Vec3;scale:Vec3;colorShift:number}[];color:string;sway?:Vec3}){
 const ref=useRef<InstancedMesh>(null);
 const geometry=useMemo(()=>{
  const g=new BufferGeometry(),data=leafBladeData();
  g.setAttribute('position',new BufferAttribute(data.positions,3));g.setAttribute('uv',new BufferAttribute(data.uvs,2));g.setIndex(new BufferAttribute(data.indices,1));g.computeVertexNormals();return g;
 },[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 const count=clusters.length*16;
 useLayoutEffect(()=>{
  const node=ref.current;if(!node)return;const o=new Object3D();let index=0;
  for(const c of clusters)for(let i=0;i<16;i++){
   const a=i*2.39996;
   o.position.set(c.position[0]+sway[0]+Math.cos(a)*c.scale[0]*.38,c.position[1]+sway[1]+(i%3)*c.scale[1]*.16,c.position[2]+sway[2]+Math.sin(a)*c.scale[2]*.38);
   o.rotation.set(-.75+(i%4)*.32,a,.08*Math.sin(a));o.scale.set(c.scale[0]*.8,c.scale[1],c.scale[2]*.7);o.updateMatrix();
   node.setMatrixAt(index,o.matrix);node.setColorAt(index,new Color(color).multiplyScalar(c.colorShift*(.82+(i%4)*.07)));index++;
  }
  node.instanceMatrix.needsUpdate=true;if(node.instanceColor)node.instanceColor.needsUpdate=true;node.computeBoundingSphere();
 },[clusters,color,...sway]);
 return <instancedMesh key={count} ref={ref} args={[geometry,undefined,count]} castShadow receiveShadow>
  <meshStandardMaterial color="#ffffff" roughness={.92} side={DoubleSide}/>
 </instancedMesh>;
}

function ArchStone({index}:{index:number}){
 const geometry=useMemo(()=>{
  const a=index*Math.PI/13+.009,b=(index+1)*Math.PI/13-.009,inner=2.55,outer=3.1,s=new Shape();
  s.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);s.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);s.absarc(0,0,outer,a,b,false);
  s.lineTo(Math.cos(b)*inner,Math.sin(b)*inner);s.absarc(0,0,inner,b,a,true);s.closePath();
  return new ExtrudeGeometry(s,{depth:.75,bevelEnabled:true,bevelSegments:2,bevelSize:.018,bevelThickness:.018,curveSegments:8});
 },[index]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry} castShadow receiveShadow><StudioSurface spec={{kind:'stone',color:index%3===0?'#c1ae8c':'#d0bc98',normalScale:.12}}/></mesh>;
}

/** Segmented voussoirs and real arch opening; dimensions in world units. */
export function MasonryArch({position=[0,0,0]}:{position?:Vec3}){
 return <group position={position}>
  {[-1,1].map(side=><group key={side}>
   {Array.from({length:9},(_,i)=><BeveledBlock key={i} position={[side*2.825,.275+i*.55,.375]} size={[.55,.535,.78]} surface={{kind:'stone',color:i%3===0?'#c3ae8d':'#d0bc98',normalScale:.12}}/>)}
   <BeveledBlock position={[side*2.825,.16,.375]} size={[.85,.32,1.05]} surface={{kind:'stone',color:'#b7a384'}}/>
  </group>)}
  <group position={[0,4.95,0]}>{Array.from({length:13},(_,i)=><ArchStone key={i} index={i}/>)}</group>
 </group>;
}

export function ReadingNook({time=0}:{time?:number}){
 return <>
  <BeveledBlock position={[-.8,.008,.4]} size={[6.6,.016,4.6]} surface={{kind:'fabric',color:'#537b7a',grain:true,repeat:[10,7],normalScale:.18}}/>
  <group position={[2,0,-6.7]}>
   <BeveledBlock position={[0,1.8,-.32]} size={[2.5,3.6,.1]} surface={{kind:'wood',color:'#483326'}}/>
   {[-1.2,1.2].map(x=><BeveledBlock key={x} position={[x,1.8,0]} size={[.1,3.6,.7]} surface={{kind:'wood',color:'#694930'}}/>)}
   {[.1,1,1.9,2.8,3.6].map((y,row)=><group key={y}>
    <BeveledBlock position={[0,y,0]} size={[2.5,.1,.7]} surface={{kind:'wood',color:'#866345'}}/>
    {row<4&&Array.from({length:7},(_,i)=><BeveledBlock key={i} position={[-.93+i*.28,y+.35+(i%3)*.035,.05]} size={[.17,.58+(i%3)*.07,.42]} rotation={[0,0,i===6?-.13:0]} surface={{kind:'fabric',color:['#8c5244','#416a72','#ba9862','#606d56'][(row+i)%4],pbrProcedural:false}}/>)}
   </group>)}
  </group>
  <group position={[-4.7,0,-5.6]}>
   <mesh position={[0,.05,0]} castShadow><cylinderGeometry args={[.4,.43,.1,32]}/><StudioSurface spec={{kind:'metal',color:'#66513c'}}/></mesh>
   <mesh position={[0,1.65,0]} castShadow><cylinderGeometry args={[.028,.045,3.2,16]}/><StudioSurface spec={{kind:'metal',color:'#9f8154'}}/></mesh>
   <mesh position={[0,3.25,0]} castShadow><cylinderGeometry args={[.35,.58,.8,48,1,true]}/><meshStandardMaterial color="#f0d8ab" roughness={1} emissive="#ffbd65" emissiveIntensity={.28} side={DoubleSide}/></mesh>
   <pointLight position={[0,3.05,.15]} color="#ffd299" intensity={7} distance={8} decay={2}/>
  </group>
 </>;
}

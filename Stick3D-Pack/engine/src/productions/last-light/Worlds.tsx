import React,{useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {BackSide,BoxGeometry,Color,InstancedMesh,LatheGeometry,Object3D,Vector2} from 'three';
import registryInput from '../../../public/hybrid/registry.json';
import {hybridAsset,parseHybridRegistry} from '../../v5/hybridRegistry';
import {ImageLighting,ImportedModel,PBRSurface} from '../../v5/HybridAssets';
import {Terrain,VegetationScatter,FlowWater,LightShafts} from '../../v5/ProceduralWorld';
import {Asset} from '../../v5/Assets';
import {ElectricArc} from '../../v5/EnvironmentalEffects';
import type {WorldContext,ProductionExtensions} from '../../v5/DirectedProduction';
import type {Vec3} from '../../v5/rig';
import type {ScatterParams} from '../../v5/procedural';
import {terrainHeightAt} from '../../v5/procedural';
import {StudioSurface} from '../../v5/surfaces';
import {ArchitecturalWindow,StripedAwning,BotanicalBed,ReadingNook,BeveledBlock,MasonryArch} from '../../v5/ScenicDetails';
import {DetailedStreetLamp} from '../../v5/ParametricModels';
import {COLOR_GRADING_PRESETS} from '../../v5/colorGrading';
import {LIGHT_RIGS} from '../../v5/cinematicLight';

const registry=parseHybridRegistry(registryInput);
const stone=hybridAsset(registry,'ph_aerial_rocks_04','texture');
const hdri=hybridAsset(registry,'ph_venice_sunset','hdri');
const marble=hybridAsset(registry,'ph_marble_01','texture'),paving=hybridAsset(registry,'ph_cobblestone_01','texture'),soil=hybridAsset(registry,'ph_brown_mud_leaves_01','texture');
const wood=()=>hybridAsset(registry,'ph_american_walnut_veneer','texture');
const groundParams={seed:'lastlight-ground',width:44,depth:50,amplitude:.5,baseHeight:-.5,segmentsX:60,segmentsZ:70,frequency:.16};
const groundHeight=(x:number,z:number)=>terrainHeightAt(groundParams,x,z)-.025;
const palms:ScatterParams={seed:'keeper-palms',count:58,width:38,depth:34,minSpacing:2.3,scale:[.85,1.65],heightAt:groundHeight,density:(x,z)=>Math.abs(x)>4&&z<3?1:0};
const undergrowth:ScatterParams={seed:'keeper-ferns',count:140,width:32,depth:30,minSpacing:.7,scale:[.7,1.7],heightAt:groundHeight,density:(x,z)=>Math.abs(x)>3.5&&z<5?1:0};
const canopy:ScatterParams={seed:'forest-canopy',count:44,width:42,depth:12,minSpacing:2,scale:[1.5,2.8],heightAt:(x,z)=>groundHeight(x,z-17)};
function Block({p,s,color='#a88f69',roughness=.8,metalness=0,children,rotation}:{p:Vec3;s:Vec3;color?:string;roughness?:number;metalness?:number;children?:React.ReactNode;rotation?:Vec3}){
 return <mesh position={p} rotation={rotation} castShadow receiveShadow><boxGeometry args={s}/>{children??<StudioSurface spec={{kind:metalness>.2?'metal':'stone',color,roughness:metalness>.2?Math.max(.5,roughness):roughness,metalness,repeat:[Math.max(.5,s[0]/2),Math.max(.5,s[1]/2)],normalScale:metalness>.2?.035:.13,weathering:.1}}/>}</mesh>;
}
function Rock({p,s}:{p:Vec3;s:Vec3}){return <mesh position={p} scale={s} rotation={[.3,p[0],.1]} castShadow receiveShadow><icosahedronGeometry args={[1,2]}/><PBRSurface asset={stone} color="#9aa68a" repeat={[1.2,1.2]} normalScale={.48}/></mesh>;}
function Boardwalk({wet=false}:{wet?:boolean}){return <group>{Array.from({length:40},(_,i)=><Block key={i} p={[0,-.075,-9+i*.48]} s={[4.2,.15,.43]}><PBRSurface asset={wood()} color={i%5===0?'#b79a79':'#d1b38c'} repeat={[2,.3]} roughness={.8} wetness={wet?.65:0} normalScale={.45}/></Block>)}
 {[-2.2,2.2].map(x=><React.Fragment key={x}><BeveledBlock position={[x,.86,.4]} size={[.12,.1,19.4]} surface={{kind:'wood',color:'#735037',weathering:.25,wetness:wet?.6:0,repeat:[1,8]}}/>{[-8,-4,0,4,8].map(z=><React.Fragment key={z}><BeveledBlock position={[x,.32,z]} size={[.15,1.25,.15]} surface={{kind:'wood',color:'#5e4630',weathering:.2}}/><Block p={[x,-.45,z]} s={[.4,.24,.4]} color="#687165"/></React.Fragment>)}</React.Fragment>)}
 </group>;}
function Forest({time,storm=false,renewal=false}:{time:number;storm?:boolean;renewal?:boolean}){
 return <>
  <Terrain params={groundParams} material={<PBRSurface asset={soil} repeat={[12,15]} normalScale={.65}/>}/>
  <VegetationScatter params={palms} time={time} kind="palm" leafColor={storm?'#265c49':'#5c9f48'} wind={{seed:34,strength:storm?.65:.12,speed:storm?2:.75}}/>
  <VegetationScatter params={undergrowth} time={time} kind="plant" leafColor="#387b42" wind={{strength:storm?.26:.055}}/>
  <BotanicalBed seed="keeper-botanical-margin" time={time} count={110} corridor={2.45} heightAt={groundHeight}/>
  <group position={[0,0,-17]}><VegetationScatter params={canopy} time={time} kind="tree" leafColor="#3d7043" wind={{strength:storm?.4:.08}}/></group>
  <group position={[0,0,-43]}><Terrain params={{seed:'distant-canopy-ridge',width:110,depth:38,amplitude:6,baseHeight:1,frequency:.07,segmentsX:60,segmentsZ:25}} color="#38665d"/></group>
  <Boardwalk wet={storm}/>
  <FlowWater time={time} position={[-7,-.22,-4]} width={9} depth={35} waves={{amplitude:storm?.12:.035,speed:1.4,wavelength:3.5}} color={storm?'#598794':'#83c5ae'} deepColor="#153e40"/>
  {[[-5,.25,-2],[5,.25,-6],[-6,.5,-10],[7,.4,-14],[-8,.5,-19]].map((p,i)=><Rock key={i} p={p as Vec3} s={[1.4+i*.15,.9+i*.15,1.6]}/>)}
  {!storm&&<LightShafts beams={[{from:[-4,13,-10],to:[1,0,2],radius:2.2,color:'#fff1bf',opacity:.045},{from:[1,14,-15],to:[5,0,-1],radius:1.5,color:'#fff1b2',opacity:.035}]}/>}
  {storm&&<><StormSky time={time}/><ElectricArc effect={{kind:'lightning',start:26.5,duration:.25,origin:[-7,10,-10],end:[-4,-.1,-7],seed:44}} frame={time*30} fps={30}/></>}
  {renewal&&<group position={[-1.8,0,2.3]} scale={.3+.7*Math.min(1,Math.max(0,(time-30)/4))}><Asset id="planter" scale={.65}/><mesh position={[0,1.3,0]}><sphereGeometry args={[.17,24,16]}/><meshStandardMaterial color="#c8ffa3" emissive="#91ffa2" emissiveIntensity={1.4}/></mesh><pointLight position={[0,1.3,0]} color="#abffac" intensity={1.8} distance={3}/></group>}
 </>;
}
function WindowGrid({position,size,neon=false}:{position:Vec3;size:Vec3;neon?:boolean}){
 const ref=useRef<InstancedMesh>(null),count=neon?48:8;
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const o=new Object3D();
  for(let i=0;i<count;i++){const columns=neon?6:2,rows=count/columns;
   o.position.set(position[0]+((i%columns)/(columns-1)-.5)*size[0]*.72,position[1]+(Math.floor(i/columns)/(rows-1)-.5)*size[1]*.75,position[2]);
   o.scale.set(neon?.31:.66,neon?.46:1,.06);o.updateMatrix();node.setMatrixAt(i,o.matrix);node.setColorAt(i,new Color(neon?(i%3?'#19bec1':'#e463ad'):'#a9e3cd'));}
  node.instanceMatrix.needsUpdate=true;if(node.instanceColor)node.instanceColor.needsUpdate=true;
 },[...position,...size,neon,count]);
 return <instancedMesh ref={ref} args={[undefined,undefined,count]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial roughness={.3} metalness={.3} emissive={neon?'#569daf':'#819e86'} emissiveIntensity={neon?1.1:.12}/></instancedMesh>;
}
function HistoricalCity({time}:{time:number}){
 return <>
  <Block p={[0,-.12,-5]} s={[30,.24,43]}><PBRSurface asset={paving} repeat={[8,12]} color="#d5c5ac" normalScale={.5}/></Block>
  {[-1,1].map(side=>[0,1,2,3].map(i=>{const x=side*(6.2+(i%2)*.45),z=-i*6-1,h=7+(i%3)*1.2;return <group key={side+':'+i}>
   <Block p={[x,h/2,z]} s={[4,h,4.7]}><StudioSurface spec={{kind:'concrete',repeat:[2,h/2],color:i%2?'#cbaa87':'#d5bea0',weathering:.3,normalScale:.35}}/></Block>
   {[.25,h-.25].map(y=><Block key={y} p={[x,y,z]} s={[4.25,.28,4.95]} color="#e9c992"/>)}
   {[-.95,.95].map(wx=>[2,4.4].map(y=><ArchitecturalWindow key={wx+':'+y} position={[x+wx,y,z+2.36]} width={.78} height={1.65} trim="#e2ceb0"/>))}
   <group position={[x-side*2.02,0,z]} rotation={[0,-side*Math.PI/2,0]}>
    {[-1.1,1.1].map(w=>[2,4.4].map(y=><ArchitecturalWindow key={w+':'+y} position={[w,y,0]} width={.85} height={1.65} trim="#dbc4a0"/>))}
    {i<2&&<StripedAwning position={[0,3.05,.1]} width={3.6} depth={1.15} color={side<0?'#557b76':'#a16b51'} time={time}/>}
   </group>
   <Block p={[x,h+.35,z]} s={[4.5,.5,5.1]} color="#765047"/>
   {[0,1,2].map(j=><Block key={j} p={[x-1.5+j*1.5,h+.85,z+2]} s={[.8,.65,.65]} color="#c6aa76"/>)}
  </group>;}))}
  <MasonryArch position={[0,0,-17]}/>
  {[-12,-7,-2,3,8,13].map((x,i)=><group key={x} position={[x,0,-32-(i%2)*3]}>
   <Block p={[0,3.5+(i%3),0]} s={[4.4,7+(i%3)*2,5]} color={i%2?'#90a5a0':'#a9b4a6'}/>
   <Block p={[0,7.2+(i%3)*2,0]} s={[4.65,.28,5.2]} color="#c4c5b1"/>
   {[-1.1,1.1].map(wx=>[2,4.6].map(y=><ArchitecturalWindow key={wx+':'+y} position={[wx,y,2.51]} width={.7} height={1.3} trim="#b9c0af"/>))}
  </group>)}
  <group position={[3.5,0,-1]}><Asset id="amphora"/><Asset id="crate" position={[1.2,0,-1]}/><Asset id="settee" position={[.7,0,-4]}/></group>
  <group position={[-3.8,0,-5]}><Asset id="planter" scale={1.2}/></group>
  {[-3.9,3.9].map(x=><Block key={x} p={[x,.04,-6]} s={[.2,.08,32]} color="#c6ad85"/>)}
  <LightShafts beams={[{from:[-7,12,-8],to:[2,0,-1],radius:2.7,opacity:.035,color:'#ffe0a4'}]}/>
 </>;
}
function NeonCity({time}:{time:number}){
 return <>
  <Block p={[0,-.1,-7]} s={[30,.2,50]}><PBRSurface asset={paving} repeat={[8,12]} color="#75828a" roughness={.8} wetness={.48} normalScale={.22}/></Block>
  <FlowWater time={time} position={[-1.9,.005,-4]} width={.8} depth={32} waves={{amplitude:.003,wavelength:.9,speed:.6}} color="#507e9e" deepColor="#17212f" opacity={.13}/>
  <Block p={[0,9,-29]} s={[13,18,4]} color="#293c4f" roughness={.3} metalness={.4}/><WindowGrid position={[0,9,-26.9]} size={[12,17,1]} neon/>
  {[-1,1].map(side=>[0,1,2,3].map(i=>{const x=side*(5.6+i*.35),z=-i*7-1,h=11+i*2.5;return <group key={side+':'+i}>
   <Block p={[x,h/2,z]} s={[4.1,h,5.5]} color={i%2?'#243943':'#314452'} roughness={.32} metalness={.5}/>
   {[2.6,5.6,8.6].filter(y=>y<h).map(y=><Block key={y} p={[x,y,z+2.81]} s={[4.2,.12,.26]} color="#496274" metalness={.4}/>)}
   <group position={[x-side*2.08,0,z]} rotation={[0,-side*Math.PI/2,0]}>
    <ArchitecturalWindow position={[0,1.6,.03]} width={3.6} height={2.2} trim="#243c47" lit glow={side<0?'#86c7cb':'#dc94bb'}/>
    <StripedAwning position={[0,3,.05]} width={4.5} depth={1.15} color="#284f60"/>
    <Block p={[0,.08,.75]} s={[5,.16,2]} color="#435363" roughness={.48}/>
   </group>
   <WindowGrid position={[x,h/2,z+2.8]} size={[3.8,h-1,1]} neon/>
   <Block p={[x-side*2.09,h*.5,z+2.85]} s={[.1,h*.8,.16]}><meshStandardMaterial color={side===1?'#ff76ca':'#5be3ea'} emissive={side===1?'#fa3da3':'#13c8d7'} emissiveIntensity={1.4}/></Block>
  </group>;}))}
  {[[-3.8,0,-2],[3.8,0,-8]].map((p,i)=><DetailedStreetLamp key={i} position={p as Vec3} yaw={i?Math.PI:0} lightColor={i?'#ff93cb':'#87e4e2'} lightIntensity={8} wetness={.6}/>)}
  {[-3.1,3.1].map(x=><Block key={x} p={[x,.055,-8]} s={[.18,.11,37]} color="#768b9b" roughness={.45}/>)}
  <group position={[3.2,3,-2]}><Block p={[0,0,0]} s={[.16,3.1,1.25]} color="#132733"/>{[0,1,2,3].map(i=><mesh key={i} position={[.1,-1+i*.65,0]} rotation={[0,Math.PI/2,0]}><ringGeometry args={[.14,.19,32]}/><meshBasicMaterial color={Math.sin(time*2+i)>0?'#63faff':'#e577d5'}/></mesh>)}</group>
 </>;
}
const skyVertex='varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const skyFragment=`varying vec2 p;uniform float tick;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec2 q=p*vec2(12.,7.)+vec2(tick*.018,0.);float n=noise(q)*.6+noise(q*2.1)*.25+noise(q*4.3)*.15;
vec3 rgb=mix(vec3(.055,.08,.13),vec3(.27,.31,.38),smoothstep(.2,.85,n));gl_FragColor=vec4(rgb,1.);
#include <colorspace_fragment>
}`;
function StormSky({time}:{time:number}){return <mesh position={[0,8,0]}><sphereGeometry args={[55,32,16]}/><shaderMaterial side={BackSide} depthWrite={false} vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={{tick:{value:time}}}/></mesh>;}
function Vessel(){
 const geometry=useMemo(()=>new LatheGeometry([new Vector2(0,0),new Vector2(.35,0),new Vector2(.45,.2),new Vector2(.48,.7),new Vector2(.27,1),new Vector2(.22,1.25)],48),[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry} position={[3.1,1,-2]} castShadow><meshPhysicalMaterial color="#ead6b6" roughness={.25} clearcoat={.3}/></mesh>;
}
function Interior(){
 return <>
  <Block p={[0,-.12,-4]} s={[25,.24,30]}><PBRSurface asset={wood()} color="#d9b48a" repeat={[5,8]} roughness={.65} normalScale={.4}/></Block>
  {[-7.1,7.1].map(x=><Block key={x} p={[x,4,-8]} s={[8.8,8,.32]}><StudioSurface spec={{kind:'concrete',color:'#dfddce',repeat:[3,2],normalScale:.035}}/></Block>)}
  {[{y:.5,h:1},{y:7.5,h:1}].map(({y,h})=><Block key={y} p={[0,y,-8]} s={[5.4,h,.32]} color="#e6d7b8"/>)}
  <ArchitecturalWindow position={[0,4,-8]} width={5.15} height={5.8} trim="#786244" glow="#a9c6bf"/>
  {[-7.5,-2.7,2.7,7.5].map(x=><Block key={x} p={[x,4,-7.7]} s={[.12,7.8,.14]} color="#b69b61" metalness={.5}/>)}
  <Block p={[0,.14,-7.7]} s={[23,.28,.12]} color="#72614c"/>
  <Block p={[0,7.9,-4]} s={[23,.18,8]}><meshStandardMaterial color="#ded5c2" roughness={1}/></Block>
  <group position={[-5.1,0,-3.5]} rotation={[0,.22,0]}><Asset id="settee" scale={1.4}/><Block p={[1,.015,2]} s={[3.5,.03,2.5]} color="#728a83"/></group>
  <group position={[1.7,0,-2.4]}><Asset id="desk" scale={1.2}/></group><Vessel/>
  <group position={[1.7,1.49,-2.4]}><ImportedModel asset={hybridAsset(registry,'khronos_avocado','model')} height={.85}/></group>
  <group position={[-3.2,0,-5.8]}><Asset id="planter" scale={1.5}/><VegetationScatter params={{seed:3,count:1,width:.1,depth:.1,heightAt:()=>.8,scale:[1.1,1.1]}} time={0} kind="palm"/></group>
  <LightShafts beams={[{from:[-5,7,-7],to:[1,0,2],radius:2.3,opacity:.035,color:'#ffe9bf'}]}/>
  <ReadingNook/>
 </>;
}
export function LastLightWorld(context:WorldContext){
 const world=context.scene.customWorld,time=context.time;
 return <><ImageLighting asset={hdri}/>
  {world==='rainforest'||world==='renewal'?<Forest time={time} renewal={world==='renewal'}/>:world==='storm'?<Forest time={time} storm/>:world==='historical-city'?<HistoricalCity time={time}/>:world==='neon-city'?<NeonCity time={time}/>:world==='interior'?<Interior/>:null}
 </>;
}
export const LAST_LIGHT_EXTENSIONS:ProductionExtensions={world:LastLightWorld,replaceEnvironment:true,
 grade:({scene})=>scene.customWorld==='neon-city'?{...COLOR_GRADING_PRESETS.neonNoir,whiteBalance:[.99,1,1.01],saturation:1.03,warmth:-.05,tintStrength:.12,ssao:.2,haze:.06,bloom:.12,contrast:1.08}:scene.customWorld==='interior'?{...COLOR_GRADING_PRESETS.premiumRealistic,warmth:.16,ssao:.2,haze:0,bloom:.06}:scene.customWorld==='historical-city'?{...COLOR_GRADING_PRESETS.goldenHour,whiteBalance:[1.02,1,.98],ssao:.16,godRays:0,haze:.08,bloom:.08,warmth:.05,saturation:1.08}:scene.customWorld==='storm'?{...COLOR_GRADING_PRESETS.highContrastDramatic,contrast:1.04,exposure:-.04,tintStrength:.1,whiteBalance:[.98,1,1.02],ssao:.15,haze:.12,bloom:.1}: {...COLOR_GRADING_PRESETS.vibrantStylized,ssao:.15,haze:.08,bloom:.07,saturation:1.09,warmth:.05},
 lighting:({production,scene,time})=>{const base=production.lightingAt(scene,time),flash=scene.customWorld==='storm'?Math.max(0,1-Math.abs(time-26.61)/.1):0;
  const selected=scene.customWorld==='neon-city'?LIGHT_RIGS.neonCity:scene.customWorld==='interior'?LIGHT_RIGS.luxuryInterior:scene.customWorld==='storm'?LIGHT_RIGS.storm:base;
  const historical=scene.customWorld==='historical-city',neon=scene.customWorld==='neon-city';
  const storm=scene.customWorld==='storm';
  return {...selected,background:historical?'#98b9c2':selected.background,sky:historical?'#b8d7e3':storm?'#afc2ce':selected.sky,ground:storm?'#566975':selected.ground,ambient:scene.customWorld==='interior'?.65:storm?.92:.58,key:{...selected.key,offset:storm?[-4,8,2]:selected.key.offset,color:neon?'#b6d6e4':historical?'#ffdfb6':selected.key.color,intensity:selected.key.intensity+flash*8},fill:{...selected.fill,intensity:scene.customWorld==='interior'?.65:storm?.9:.5},fog:{...selected.fog,color:historical?'#9eb6b7':selected.fog.color,near:18,far:65}};}};



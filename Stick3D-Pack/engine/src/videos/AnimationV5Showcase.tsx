import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {Matrix4,Vector3} from 'three';
import {Character} from '../v5/Character';
import {Asset,RoundedGeometry} from '../v5/Assets';
import {StudioSurface} from '../v5/surfaces';
import {WorldScene} from '../v5/scene';
import type {CameraSettings} from '../v5/scene';
import {createRig,evaluateRig} from '../v5/rig';
import type {Vec3} from '../v5/rig';
import {createLocomotion,evaluateLocomotion} from '../v5/locomotion';
import {evaluateMotion} from '../v5/motions';
import {evaluateActing} from '../v5/acting';
import {mixLayers} from '../v5/motionCore';
import type {MotionSample} from '../v5/motionCore';
import {evaluateInteraction,evaluatePairInteraction} from '../v5/interactions';
import {CHARACTERS} from '../v5/characterPresets';

export const motionRig=createRig(),motionOtherRig=createRig({height:3.3,shoulderWidth:.88});
const rig=motionRig,otherRig=motionOtherRig;
const walk=createLocomotion(rig,{gait:'walk',duration:4});
const run=createLocomotion(rig,{gait:'run',duration:4,turn:.25});
const sprint=createLocomotion(rig,{gait:'sprint',duration:4});
const shots=[
  ['Walk · start / travel / stop','Front'],['Walk · planted feet','Side'],['Run · stride and balance','Three-quarter'],
  ['Sprint · speed matched steps','Side'],['Turn · reposition the feet','Three-quarter'],['Sit down · stand up','Side'],
  ['Jump · anticipate / fly / settle','Three-quarter'],['Explain · listen · react','Front'],['Pick up · hold · replace','Three-quarter'],
  ['Open · close · release','Three-quarter'],['Phone · gaze and reach','Front'],['Pass an object','Three-quarter'],['Handshake · coordinated contact','Front'],
] as const;
export const ANIMATION_SECONDS=shots.length*4;

export function MotionBlock({position,size,color='#4f7980'}:{position:Vec3;size:Vec3;color?:string}){
  return <mesh position={position}><RoundedGeometry size={size}/><StudioSurface spec={{kind:'fabric',color}}/></mesh>;
}
const Block=MotionBlock;
function Shadow({at,r=.65}:{at:Vec3;r?:number}){
  return <mesh position={[at[0],.005,at[2]]} rotation={[-Math.PI/2,0,0]}>
    <planeGeometry args={[r*2,r*1.25]}/><shaderMaterial transparent depthWrite={false}
      vertexShader={'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'}
      fragmentShader={'varying vec2 p;void main(){float a=1.-smoothstep(.1,1.,length((p-.5)*2.));gl_FragColor=vec4(.03,.06,.08,a*a*.42);}'}/>
  </mesh>;
}
export function MotionActor({state,secondary=false,expression}:{state:MotionSample;secondary?:boolean;expression?:React.ComponentProps<typeof Character>['expression']}){
  const r=secondary?otherRig:rig,pos=evaluateRig(r,state.pose,state.transform).positions.pelvis;
  return <><Shadow at={pos}/><Character rig={r} pose={state.pose} transform={state.transform}
    premium={{hair:secondary?'silver':'sweep',period:'modern'}} palette={secondary?CHARACTERS.curator.palette:undefined}
    expression={expression??{mood:'focused',blink:Math.max(0,1-Math.abs((state.transform.position?.[2]??0)-2.1)/.07)}}/></>;
}
const Actor=MotionActor;
export function MotionStage({clearSightline=false}:{clearSightline?:boolean}){return <>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.015,0]}><planeGeometry args={[80,80]}/><StudioSurface spec={{kind:'concrete',color:'#97b3ae'}}/></mesh>
  {Array.from({length:36},(_,i)=><Block key={i} position={[0,-.005,i-6]} size={[7,.014,.018]} color={i%5===0?'#41646c':'#819e9c'}/>)}
  {[-1,1].map(s=><React.Fragment key={s}>
    <Block position={[s*4.5,.09,1]} size={[.22,.18,35]} color='#567b7e'/>
    {(!clearSightline||s<0)&&[0,4,8,12].map(z=><Asset key={z} id="planter" position={[s*5,0,z]} scale={.8}/>)}
  </React.Fragment>)}
  <Asset id="arch" position={[0,0,-6]} scale={1.45}/>
  <Asset id="desk" position={[-3.3,0,-3.8]} scale={.9}/><Asset id="terminal" position={[-3.3,1.116,-3.8]} scale={.8}/>
</>;}
const Stage=MotionStage;

export type AnimationSceneContent={camera:CameraSettings;overlay:React.ReactNode;children:React.ReactNode};
export type AnimationV5ShowcaseProps={stage?:React.ReactNode;renderScene?:(content:AnimationSceneContent)=>React.ReactNode};

export const AnimationV5Showcase:React.FC<AnimationV5ShowcaseProps>=({stage,renderScene})=>{
  const frame=useCurrentFrame(),{fps,width}=useVideoConfig(),shot=Math.min(shots.length-1,Math.floor(frame/fps/4));
  const local=frame-shot*4*fps,t=local/fps;
  let a:MotionSample=evaluateMotion(rig,'idle',local,fps),b:MotionSample|undefined,props:React.ReactNode=null;
  let expression:React.ComponentProps<typeof Character>['expression'];
  if(shot<=3)a=evaluateLocomotion(rig,shot<2?walk:shot===2?run:sprint,local,fps);
  if(shot===4)a=evaluateMotion(rig,'turn',local,fps);
  if(shot===5){
    a=evaluateMotion(rig,t<2?'sit':'stand',t<2?local:local-2*fps,fps);
    // Seat top matches the settled pelvis, with a short front edge and a clear leg path.
    props=<><Block position={[0,.61,-.68]} size={[1.2,.18,.76]} color='#406c76'/><Block position={[0,1.18,-1.05]} size={[1.2,1.1,.15]} color='#406c76'/>
      {[-1,1].map(x=>[-1,1].map(z=><Block key={`${x},${z}`} position={[x*.47,.29,-.68+z*.26]} size={[.10,.58,.10]} color='#263e4d'/>))}</>;
  }
  if(shot===6)a=evaluateMotion(rig,'jump',local,fps);
  if(shot===7){
    const acting=evaluateActing('explaining',local,fps),listening=evaluateActing('listening',local,fps,{blinkOffset:1.2});
    a.pose=mixLayers(rig,a.pose,acting.layers);a.transform={position:[-.85,0,0],rotation:[0,.22,0]};expression=acting.expression;
    b=evaluateMotion(otherRig,'idle',local,fps);b.pose=mixLayers(otherRig,b.pose,listening.layers);b.transform={position:[.95,0,-.2],rotation:[0,-.22,0]};
  }
  if(shot>=8&&shot<=10){
    const id=shot===8?'pickup':shot===9?'door':'phone',s=evaluateInteraction(rig,id,local,fps);a=s;
    if(id==='door')props=<>
      <Block position={[-1.19,1.7,.8]} size={[.15,3.4,.22]} color='#e1c59b'/>
      <group matrix={s.object} matrixAutoUpdate={false}><Block position={[.45,1.65,0]} size={[.9,3.3,.12]} color='#467685'/><Block position={[.70,1.6,-.24]} size={[.20,.09,.36]} color='#f0ba63'/></group>
    </>;
    else props=<>
      <Block position={[-.48,.56,.68]} size={[.46,1.12,.44]} color='#496c76'/>
      <group matrix={s.object} matrixAutoUpdate={false}>
        {id==='pickup'?<Asset id="lantern" anchor="grip" scale={.48}/>:<Block position={[0,-.17,0]} size={[.22,.34,.075]} color='#21384b'/>}
      </group>
    </>;
  }
  if(shot===11||shot===12){
    const pair=evaluatePairInteraction(rig,otherRig,shot===11?'handoff':'handshake',local,fps);[a,b]=pair.actors;
    if(shot===11)props=<group matrix={pair.object} matrixAutoUpdate={false}><Block position={[0,0,0]} size={[.30,.38,.26]} color='#f1bf69'/></group>;
  }
  const pos=a.transform.position??[0,0,0],focus:Vec3=shot>=7?[0,1.65,.2]:[pos[0],1.7,pos[2]];
  const view=shots[shot][1],camera:Vec3=view==='Side'?[focus[0]+9.8,3.0,focus[2]+.08]:view==='Front'?[focus[0],2.8,focus[2]+10.3]:[focus[0]+6.1,3.1,focus[2]+8.3];
  const overlay=<AbsoluteFill style={{pointerEvents:'none',padding:width*.07,color:'#fff3d8',fontFamily:'Inter,Arial',justifyContent:'space-between',background:'linear-gradient(180deg,#142b3b99,transparent 25%,transparent 75%,#142b3bbb)'}}>
    <div><div style={{fontSize:width*.025,letterSpacing:4,color:'#caf0dc'}}>STICK3D V5 / MOTION STUDIES</div><div style={{fontSize:width*.055,fontWeight:900,marginTop:16,maxWidth:'90%'}}>{shots[shot][0]}</div></div>
    <div style={{fontSize:width*.027,borderTop:'2px solid #ffffff66',paddingTop:18}}>{shots[shot][1]} view · deterministic animation</div>
  </AbsoluteFill>;
  if(renderScene)return renderScene({camera:{position:camera,target:focus,fov:42},overlay,children:<>
    {stage===undefined?<Stage clearSightline={view==='Side'}/>:stage}{props}<Actor state={a} expression={expression}/>{b&&<Actor state={b} secondary expression={{mood:'happy'}}/>}
  </>});
  return <WorldScene camera={{position:camera,target:focus,fov:42}} background="#bed6d1" lights={{ambient:.9,keyIntensity:2.5}} overlay={overlay}>
    {stage===undefined?<Stage clearSightline={view==='Side'}/>:stage}{props}<Actor state={a} expression={expression}/>{b&&<Actor state={b} secondary expression={{mood:'happy'}}/>}
  </WorldScene>;
};

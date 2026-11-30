import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {Asset} from '../v5/Assets';
import {Character} from '../v5/Character';
import {Environment} from '../v5/Environment';
import {CinematicScene,CinematicTransition} from '../v5/CinematicScene';
import {GroundOcclusion,PracticalLight,ShadowGroup} from '../v5/CinematicLights';
import {ElectricArc,EnvironmentalParticles} from '../v5/EnvironmentalEffects';
import {evaluateShot} from '../v5/camera';
import type {Shot} from '../v5/camera';
import {blendLightRigs,LIGHT_RIGS} from '../v5/cinematicLight';
import {atmosphereAt} from '../v5/cinematicEffects';
import {evaluateLocomotion,createLocomotion} from '../v5/locomotion';
import {evaluateMotion} from '../v5/motions';
import {reachHand} from '../v5/interactions';
import {evaluateActing} from '../v5/acting';
import {ease,mixLayers,mixVector} from '../v5/motionCore';
import {createRig} from '../v5/rig';
import type {Vec3} from '../v5/rig';

const rig=createRig();
const walk=createLocomotion(rig,{gait:'walk',duration:4,speed:.9,origin:[0,.027,-2.97]});
const station:Vec3=[1.48,1.56,-1.61];
const startForestDetail=4.0;
const matchTime=7;
const labStart=10.4;
export const CINEMATIC_SECONDS=16;
const fadeStart=15.3;
const fadeEnd=CINEMATIC_SECONDS-1/30;

type Set='forest'|'palace'|'laboratory';

function actorAt(set:Set,time:number) {
  const forest=set==='forest';
  const state=forest?evaluateLocomotion(rig,walk,time,1):evaluateMotion(rig,'idle',time,1);
  if(!forest)state.transform={position:[set==='laboratory'?-.58:0,.024,set==='laboratory'?-.5:0]};
  const [x,y,z]=state.transform.position!;
  const acting=evaluateActing(set==='laboratory'?'reaction':'looking',time,1,{
    start:set==='laboratory'?3.1:1.1,duration:set==='laboratory'?1.6:4.6,intensity:.54,look:[.4,-.35],
  });
  const pose=mixLayers(rig,state.pose,acting.layers);
  const target:Vec3=[x+.58,y+1.53+Math.sin(time*3)*.018,z+.44];
  const grip=reachHand(rig,pose,state.transform,'L',target);
  const lantern:Vec3=[grip.achieved[0],grip.achieved[1]-.38,grip.achieved[2]];
  const expression={...acting.expression};
  if(set==='laboratory'&&(time<3.18||time>4.35))expression.mood='focused';
  return {state,pose:grip.pose,lantern,expression};
}

function StorySet({set,time,fps,aspect}:{set:Set;time:number;fps:number;aspect:number}) {
  const {state,pose,lantern,expression}=actorAt(set,time);
  const [x,y,z]=state.transform.position!;
  const tracking:Shot['subject']=t=>{
    const p=actorAt(set,t).state.transform.position!;
    return [p[0],1.72,p[2]];
  };
  const lanternTrack:Shot['subject']=t=>actorAt(set,t).lantern;
  let shot:Shot;
  let localTime=time;
  if(set==='forest'&&time<startForestDetail){
    shot={size:'wide',subject:tracking,anchor:[.44,.42],angle:'high',keys:[
      {time:0,yaw:-.53,distance:11.8,pitch:.28},{time:4,yaw:-.28,distance:8.8,pitch:.09}],
      obstacles:[{min:[-4.3,0,-2.6],max:[-2.4,4.5,-.9]}]};
  }else if(set==='forest'){
    localTime=time-startForestDetail;
    shot={size:'medium',subject:()=>[x,1.55,z],focus:()=>lantern,anchor:[.46,.46],keys:[
      {time:0,yaw:.16,distance:7.2,fov:39},{time:3,yaw:.25,distance:3.4,fov:30,offset:[.16,-.24,0]}]};
    const detail=ease(localTime/2.9);
    shot.subject=()=>[x+(lantern[0]-x)*detail,1.55+(lantern[1]-1.55)*detail,z+(lantern[2]-z)*detail];
    shot.anchor=[.46+detail*.04,.46+detail*.04];
  }else if(set==='palace'){
    const reveal=ease(time/3.2);
    shot={size:'close',subject:()=>[lantern[0]*(1-reveal),lantern[1]+(1.64-lantern[1])*reveal,lantern[2]*(1-reveal)],
      anchor:[.5-reveal*.14,.5-reveal*.08],focus:lanternTrack,keys:[
        {time:0,yaw:.25,distance:3.4,fov:30,offset:[.16,-.24,0]},
        {time:3.2,yaw:.41,distance:10.2,pitch:.17,fov:39,offset:[0,.22,0]}]};
  }else{
    shot={size:'medium',subject:()=>[.10,1.78,-.5],anchor:[.49,.42],
      focus:()=>mixVector(lantern,station,ease((time-1.15)/2)),
      keys:[{time:0,yaw:.12,distance:9.2,fov:38},{time:2.6,yaw:.24,distance:8.55},
        {time:4.4,yaw:.33,distance:8.75}]};
  }
  const view=evaluateShot(shot,localTime*fps,fps,aspect);
  const flash=set==='forest' ? Math.exp(-((time-2.15)**2)/.026)*.36 : 0;
  const lighting=set==='forest'?blendLightRigs(LIGHT_RIGS.night,LIGHT_RIGS.horror,atmosphereAt(time*fps,fps,0,3.8)):
    set==='palace'?LIGHT_RIGS.sunset:LIGHT_RIGS.laboratory;
  const quality=set==='forest'&&time>=startForestDetail?'hero':set==='laboratory'?'hero':'cinema';
  const frame=time*fps;
  return <CinematicScene key={quality} camera={view} time={time} lighting={lighting} quality={quality} lightTarget={[x,1.35,z]}
    grade={{exposure:set==='forest'?.16+flash:set==='palace'?-.22:-.18,warmth:set==='palace'?.62:-.06,
      saturation:1.08,contrast:1.08,vignette:.19,bloom:.23,aperture:set==='laboratory'?14:12,grain:.009,
      motion:set==='laboratory'?[.0009*Math.sin(time*1.2),0]:undefined}}>
    <ShadowGroup><Environment id={set} fog={false}/></ShadowGroup>
    <GroundOcclusion position={[x,y+.006,z]} radius={.84} stretch={.72} opacity={.47}/>
    <ShadowGroup cast>
      <Character rig={rig} pose={pose} transform={state.transform} premium={{hair:'sweep',period:'modern'}} expression={expression}/>
      <Asset id="lantern" anchor="grip" position={[lantern[0],lantern[1]+.38,lantern[2]]} scale={.80}
        materials={{glow:{color:'#ffd176',emission:2.2}}}/>
    </ShadowGroup>
    <PracticalLight position={lantern} color="#ffcc81" intensity={set==='forest'?2.5:1.15} radius={.18}/>
    {set==='forest'&&<>
      <EnvironmentalParticles effect={{kind:'rain',seed:43,count:460,extent:[11,6,14],strength:.64,wind:[.85,0,0]}} frame={frame} fps={fps} quality={quality}/>
      <EnvironmentalParticles effect={{kind:'mist',count:46,origin:[0,.05,-7],extent:[12,1.4,9],strength:.60}} frame={frame} fps={fps} quality={quality}/>
      <ElectricArc effect={{kind:'lightning',start:2.02,duration:.27,origin:[1.9,6.1,-5.6],end:[2.2,1.3,-5.9]}} frame={frame} fps={fps}/>
      <EnvironmentalParticles effect={{kind:'splash',start:3.19,count:25,origin:[-.25,.03,-.78],strength:.65}} frame={frame} fps={fps}/>
    </>}
    {set==='palace'&&<EnvironmentalParticles effect={{kind:'dust',count:75,seed:30,extent:[8,4,12],wind:[.10,0,0]}} frame={frame} fps={fps}/>}
    {set==='laboratory'&&<>
      <GroundOcclusion position={[.44,.023,-2.02]} radius={1.08} stretch={.58}/>
      <Asset id="terminal" position={[1.25,1.26,-1.66]} scale={.64} rotation={[0,-.25,0]}
        materials={{glow:{color:'#93efff',emission:2.5}}}/>
      <PracticalLight position={station} color="#8feeff" intensity={5} radius={.16}/>
      <ElectricArc effect={{kind:'electricity',start:3.15,duration:.40,origin:station,end:[1.96,1.82,-1.70],branches:1}} frame={frame} fps={fps}/>
      <EnvironmentalParticles effect={{kind:'sparks',start:3.20,duration:.9,count:24,origin:station}} frame={frame} fps={fps}/>
    </>}
  </CinematicScene>;
}

export function CinematicV5Showcase() {
  const frame=useCurrentFrame();
  const {fps,width,height}=useVideoConfig();
  const time=frame/fps,aspect=width/height;
  const forest=<StorySet set="forest" time={time} fps={fps} aspect={aspect}/>;
  const palace=<StorySet set="palace" time={Math.max(0,time-matchTime)} fps={fps} aspect={aspect}/>;
  const lab=<StorySet set="laboratory" time={Math.max(0,time-labStart)} fps={fps} aspect={aspect}/>;
  if(time<labStart)return <CinematicTransition spec={{kind:'match',start:matchTime,duration:0}}
    frame={frame} fps={fps} outgoing={forest} incoming={palace}/>;
  if(time<fadeStart)return <CinematicTransition spec={{kind:'dissolve',start:labStart,duration:.7}}
    frame={frame} fps={fps} outgoing={palace} incoming={lab}/>;
  const opacity=ease((time-fadeStart)/(fadeEnd-fadeStart));
  return <AbsoluteFill>{lab}<AbsoluteFill style={{background:'#0d1622',opacity}}/></AbsoluteFill>;
}

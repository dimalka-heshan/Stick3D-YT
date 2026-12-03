import React, {useLayoutEffect} from 'react';
import {AbsoluteFill,useVideoConfig,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {ACESFilmicToneMapping, PCFSoftShadowMap} from 'three';
import {FrameCamera} from './scene';
import {MaterialPalette} from './materials';
import {CinematicLights} from './CinematicLights';
import {CinemaPost} from './CinemaPost';
import type {Grade} from './CinemaPost';
import {AtmosphericSky} from './AtmosphericSky';
import type {SkyMode} from './AtmosphericSky';
import {CINEMA_QUALITY,transitionAt} from './cinematicTimeline';
import type {Quality,TransitionSpec} from './cinematicTimeline';
import type {ShotCamera} from './camera';
import type {LightRig} from './cinematicLight';
import type {Vec3} from './rig';

function TimelineInvalidation({time}:{time:number}) {
  const invalidate=useThree(s=>s.invalidate);
  useLayoutEffect(()=>{
    const handle=delayRender('Waiting for deterministic canvas submission');
    invalidate();let second=0;
    const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>continueRender(handle));});
    return ()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);continueRender(handle);};
  },[invalidate,time]);
  return null;
}

export function CinematicScene({camera,lighting,lightTarget,shadowRadius,quality='cinema',grade={},time,overlay,sky='auto',bounceIntensity=0,children}:
  React.PropsWithChildren<{camera:ShotCamera;lighting:LightRig;lightTarget?:Vec3;shadowRadius?:number;
    quality?:Quality;grade?:Grade;time:number;overlay?:React.ReactNode;sky?:SkyMode;bounceIntensity?:number}>) {
  const {width,height}=useVideoConfig();
  const settings=CINEMA_QUALITY[quality];
  const preview=quality==='preview';
  return <AbsoluteFill style={{background:lighting.background}}>
    <ThreeCanvas width={width} height={height} shadows={settings.shadowSize>0?{type:PCFSoftShadowMap}:false} frameloop="demand"
      gl={{antialias:preview,alpha:false,toneMapping:ACESFilmicToneMapping,toneMappingExposure:2**(grade.exposure??-.15)}}
      camera={{position:camera.position,fov:camera.fov,near:camera.near,far:camera.far}}>
      <color attach="background" args={[lighting.background]}/>
      <fog attach="fog" args={[lighting.fog.color,lighting.fog.near,lighting.fog.far]}/>
      {sky!=='none'&&<AtmosphericSky rig={lighting} time={time} mode={sky}/>}
      <FrameCamera {...camera}/>
      <TimelineInvalidation time={time}/>
      <CinematicLights rig={lighting} target={lightTarget} shadowSize={settings.shadowSize} shadowRadius={shadowRadius} bounceIntensity={bounceIntensity}/>
      <MaterialPalette>{children}</MaterialPalette>
      {quality!=='preview'&&<CinemaPost quality={quality} grade={{hazeColor:lighting.fog.color,...grade}} view={camera} time={time}/>}
    </ThreeCanvas>
    {overlay}
  </AbsoluteFill>;
}

/** Mix adjacent rendered worlds. Keep captions outside the transition when they must remain stable. */
export function CinematicTransition({spec,frame,fps,outgoing,incoming,color='#111a21'}:{
  spec:TransitionSpec;frame:number;fps:number;outgoing:React.ReactNode;incoming:React.ReactNode;color?:string;
}) {
  const cue=transitionAt(spec,frame,fps);
  const isSlide=spec.kind==='camera';
  const isWipe=spec.kind==='occlusion';
  const direction=spec.direction??1;
  const active=cue.progress>0&&cue.progress<1;
  const incomingX=(direction-cue.slide)*100;
  return <AbsoluteFill style={{overflow:'hidden',background:color}}>
    {cue.incoming<1&&<AbsoluteFill key="out" style={{transform:isSlide?`translateX(${-cue.slide*100}%)`:`scale(${cue.scale})`}}>
      {outgoing}
    </AbsoluteFill>}
    {cue.incoming>0&&<AbsoluteFill key="in" style={{
      opacity:isSlide?1:cue.incoming,
      transform:isSlide?`translateX(${incomingX}%)`:`scale(${cue.scale})`,
    }}>{incoming}</AbsoluteFill>}
    {isWipe&&active&&<AbsoluteFill style={{background:color,
      transform:`translateX(${direction*(cue.wipe*2-1)*102}%)`}}/>}
    {cue.cover>0&&<AbsoluteFill style={{background:color,opacity:cue.cover}}/>}
  </AbsoluteFill>;
}

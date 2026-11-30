import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {PerspectiveCamera} from 'three';
import type {Vec3} from './rig';
import {MaterialPalette} from './materials';

export type CameraSettings = {position: Vec3; target: Vec3; fov?: number; near?: number; far?: number; roll?: number};
export const FrameCamera: React.FC<CameraSettings> = ({position,target,fov=40,near=0.1,far=100,roll=0}) => {
  const {camera}=useThree();
  useLayoutEffect(()=>{
    const c=camera as PerspectiveCamera;c.position.set(...position);c.up.set(Math.sin(roll),Math.cos(roll),0);
    c.fov=fov;c.near=near;c.far=far;c.lookAt(...target);c.updateProjectionMatrix();c.updateMatrixWorld(true);
  },[camera,...position,...target,fov,near,far,roll]);
  return null;
};
export type LightSettings = {keyColor?: string; fill?: string; rim?:string; keyIntensity?: number; ambient?: number};
export const StudioLights: React.FC<LightSettings> = ({keyColor='#ffe3be',fill='#8dcfff',rim='#77edd5',keyIntensity=2.5,ambient=0.7}) => <>
  <ambientLight intensity={ambient}/><directionalLight position={[-3,6,5]} color={keyColor} intensity={keyIntensity}/>
  <directionalLight position={[4,3,1]} color={fill} intensity={1.1}/><directionalLight position={[0,5,-4]} color={rim} intensity={2}/>
</>;
export const SceneLayer: React.FC<React.PropsWithChildren<{name:'background'|'world'|'foreground';position?:Vec3}>> = ({name,position,children}) =>
  <group name={name} position={position}>{children}</group>;
/** Depth-tested world layers; overlay is intentionally DOM and rendered after the canvas. */
export const WorldScene: React.FC<React.PropsWithChildren<{camera:CameraSettings;lights?:LightSettings;background?:string;overlay?:React.ReactNode}>> = ({camera,lights,background='#142739',overlay,children}) => {
  const {width,height}=useVideoConfig();
  return <AbsoluteFill style={{background}}>
    <ThreeCanvas width={width} height={height} camera={{position:camera.position,fov:camera.fov??40,near:0.1,far:100}} gl={{antialias:true,alpha:false}}>
      <color attach='background' args={[background]}/><FrameCamera {...camera}/><StudioLights {...lights}/>
      <MaterialPalette>{children}</MaterialPalette>
    </ThreeCanvas>
    {overlay}
  </AbsoluteFill>;
};

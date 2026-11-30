import React, {useEffect,useMemo} from 'react';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Euler, Shape, Vector3} from 'three';
import {assetMatrix, ASSETS, MATERIAL_SLOTS} from './assetCatalog';
import type {AssetId, AssetPart} from './assetCatalog';
import type {Transform, Vec3} from './rig';
import {StudioSurface} from './surfaces';
import type {SurfaceSpec} from './surfaceDefs';

export type MaterialSlots = Record<string, Partial<SurfaceSpec>>;
const slotDefaults:MaterialSlots = {
  trim:{color:'#d4bc95'},frame:{color:'#344350'},accent:{color:'#ba6851'},cloth:{color:'#657f83'},
  window:{color:'#7499a8',metalness:0.19},leaf:{color:'#77945c'},roof:{color:'#754b40'},
  asphalt:{color:'#495057'},rubber:{color:'#20242b'},clay:{color:'#b46d4e'},wood:{grain:true},
};
const roofProfile = new Shape().moveTo(-.5,-.5).lineTo(.5,-.5).lineTo(0,.5).closePath();
const zeroRotation:Vec3 = [0,0,0];
const unitScale:Vec3 = [1,1,1];

export function RoundedGeometry({size:[x,y,z],radius}: {size:Vec3;radius?:number}) {
  const bevel = Math.min(Math.min(x,y,z)*0.49,radius ?? Math.min(x,y,z)*0.24);
  const geometry = useMemo(() => new RoundedBoxGeometry(x,y,z,2,bevel),[x,y,z,bevel]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <primitive object={geometry} attach="geometry"/>;
}

export function AssetMesh({part,materials}: {part:AssetPart;materials?:MaterialSlots}) {
  const {shape,position,rotation=zeroRotation,size,material} = part;
  const kind = MATERIAL_SLOTS[material as keyof typeof MATERIAL_SLOTS] ?? 'plastic';
  const spec:SurfaceSpec = {kind,...slotDefaults[material],...materials?.[material]};
  let geometry:React.ReactNode;
  let scale = unitScale;
  switch (shape) {
    case 'round': geometry = <RoundedGeometry size={size}/>; break;
    case 'box': geometry = <boxGeometry args={size}/>; break;
    case 'sphere': geometry = <sphereGeometry args={[0.5,24,16]}/>; scale=size; break;
    case 'cylinder': geometry = <cylinderGeometry args={[0.5,0.5,1,20]}/>; scale=size; break;
    case 'cone': geometry = <cylinderGeometry args={[0,0.5,1,9]}/>; scale=size; break;
    case 'ring': geometry = <torusGeometry args={[0.39,0.11,10,28]}/>; scale=size; break;
    case 'gable': geometry = <extrudeGeometry args={[roofProfile,{depth:1,bevelEnabled:false}]}/>; scale=size; break;
    case 'rock': geometry = <dodecahedronGeometry args={[.55,0]}/>; scale=size; break;
  }
  const origin = shape==='gable'
    ? new Vector3(0,0,-size[2]/2).applyEuler(new Euler(...rotation)).add(new Vector3(...position)).toArray()
    : position;
  return <mesh position={origin} rotation={rotation} scale={scale}>
    {geometry}
    <StudioSurface spec={spec}/>
  </mesh>;
}

export type AssetProps = Transform & {
  id:AssetId;
  anchor?:string;
  materials?:MaterialSlots;
  children?:React.ReactNode;
};
export function Asset({id,position,rotation,scale,anchor,materials,children}:AssetProps) {
  const definition = ASSETS[id];
  const matrix = assetMatrix(definition,{position,rotation,scale},anchor);
  return <group name={id} matrix={matrix} matrixAutoUpdate={false}>
    {definition.parts.map((part,i) => <AssetMesh key={i} part={part} materials={materials}/>)}
    {children}
  </group>;
}

/** Place children in the named local socket under an Asset, in asset units. */
export function AssetSocket({id,name,children}:React.PropsWithChildren<{id:AssetId;name:string}>) {
  const definition = ASSETS[id];
  // assetMatrix validates the socket name and returns its inverse at identity.
  return <group matrix={assetMatrix(definition,{},name).invert()} matrixAutoUpdate={false}>{children}</group>;
}

import {Vector3} from 'three';
import type {Vec3} from './rig';

/** Stabilize the light projection in its own view plane; preserve its direction and depth. */
export function stableShadowFrame(target:Vec3,offset:Vec3,radius:number,mapSize:number):{target:Vec3;position:Vec3}{
 if(![...target,...offset,radius,mapSize].every(Number.isFinite)||radius<=0||mapSize<=0||Math.hypot(...offset)<1e-6)throw new Error('Invalid shadow projection');
 const forward=new Vector3(...offset).normalize();
 const up=Math.abs(forward.y)>.99?new Vector3(1,0,0):new Vector3(0,1,0);
 const right=new Vector3().crossVectors(up,forward).normalize();
 const vertical=new Vector3().crossVectors(forward,right).normalize();
 const center=new Vector3(...target),texel=radius*2/mapSize;
 for(const axis of [right,vertical]){
  const distance=center.dot(axis);
  center.addScaledVector(axis,Math.round(distance/texel)*texel-distance);
 }
 return {target:center.toArray() as Vec3,position:center.clone().add(new Vector3(...offset)).toArray() as Vec3};
}

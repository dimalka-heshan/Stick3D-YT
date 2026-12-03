import {seededRandom} from './procedural';
import type {Vec3} from './rig';

export type PlantPlacement={position:Vec3;scale:number;yaw:number;variation:number};
export function botanicalPlacement({seed,count,width,depth,corridor=2.5,heightAt=()=>0}:{seed:string|number;count:number;width:number;depth:number;corridor?:number;heightAt?:(x:number,z:number)=>number}):PlantPlacement[]{
 if(![count,width,depth,corridor].every(Number.isFinite)||!Number.isInteger(count)||count<0||count>2000||width<=0||depth<=0||corridor<0)throw new Error('Invalid botanical scatter');
 const random=seededRandom(seed),result:PlantPlacement[]=[];
 for(let i=0;i<count*12&&result.length<count;i++){
  const scale=.45+random()*.9,x=(random()-.5)*width,z=3-random()*(depth+3);
  // Full 3D leaf radius is below one unit after plant scaling. Rotation/wind cannot enlarge it.
  if(Math.abs(x)-scale<corridor)continue;
  const y=heightAt(x,z);if(!Number.isFinite(y))throw new Error('Invalid botanical support height');
  result.push({position:[x,y,z],scale,yaw:random()*Math.PI*2,variation:random()});
 }
 return result;
}

/** Three vertices per cross-section form a curved leaf with an actual raised midrib. */
export function leafBladeData(segments=12){
 if(!Number.isInteger(segments)||segments<3||segments>64)throw new Error('Invalid leaf segmentation');
 const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,width=Math.pow(Math.sin(Math.PI*t),.72)*.21;
  const arch=Math.sin(t*Math.PI*.9)*.28;
  for(let side=-1;side<=1;side++){
   positions.push(side*width,arch+(side===0?width*.2:0),t*1.65);
   uvs.push((side+1)/2,t);
  }
  if(i<segments){const a=i*3;indices.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}
 }
 return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),indices:new Uint16Array(indices)};
}

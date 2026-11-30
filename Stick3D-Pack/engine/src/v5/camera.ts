import {Box3, Matrix4, PerspectiveCamera, Ray, Vector3} from 'three';
import {ease, mixVector, seconds} from './motionCore';
import {finite} from './rig';
import type {Vec3} from './rig';

export type ScreenPoint = readonly [number, number];
export type ScreenRect = {left:number; top:number; right:number; bottom:number};
export const THIRDS = {
  upperLeft:[1/3,1/3], upperRight:[2/3,1/3], lowerLeft:[1/3,2/3], lowerRight:[2/3,2/3],
} as const;
export const VERTICAL_SAFE = {
  action:{left:.08,top:.08,right:.85,bottom:.66},
  caption:{left:.10,top:.66,right:.83,bottom:.77},
  overlay:{left:.86,top:0,right:1,bottom:1},
} satisfies Record<string,ScreenRect>;

export const SHOT_SIZES = {
  establishing:[13,44], wide:[9,40], medium:[5.6,38], close:[3.8,30], extreme:[2.05,22],
} as const;
export type ShotAngle = 'level'|'low'|'high'|'shoulder'|'pov';
export type CameraBox = {min:Vec3; max:Vec3};
export type ShotCamera = {
  position:Vec3; target:Vec3; fov:number; near:number; far:number; roll:number; focusDistance:number;
};
export type ShotKey = {
  time:number; yaw?:number; pitch?:number; distance?:number; fov?:number;
  offset?:Vec3; roll?:number; focus?:number;
};
export type Shot = {
  size:keyof typeof SHOT_SIZES;
  angle?:ShotAngle;
  subject:(seconds:number)=>Vec3;
  /** Required for shoulder/POV. Eye position in world coordinates. */
  eye?:(seconds:number)=>Vec3;
  heading?:number;
  anchor?:ScreenPoint;
  keys?:readonly ShotKey[];
  easing?:'linear'|'smooth';
  focus?:(seconds:number)=>Vec3;
  trackLag?:number;
  handheld?:number;
  obstacles?:readonly CameraBox[];
  /** Explicit alternative sightlines, tested in order after the preferred position. */
  alternateYaws?:readonly number[];
};

const anglePitch = {level:0,low:-.25,high:.55,shoulder:0,pov:0};
const worldUp = new Vector3(0,1,0);
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));

function boxes(obstacles:readonly CameraBox[], padding:number) {
  return obstacles.map(({min,max})=>{
    finite([...min,...max],'Camera obstacle');
    if(min.some((v,i)=>v>max[i]))throw new Error('Invalid camera obstacle bounds');
    return new Box3(new Vector3(...min),new Vector3(...max)).expandByScalar(padding);
  });
}
function blocked(position:Vector3,target:Vector3,obstacles:Box3[]) {
  const direction=target.clone().sub(position);
  const distance=direction.length();
  const ray=new Ray(position,direction.normalize());
  return obstacles.some(box=>{
    if(box.containsPoint(position))return true;
    const hit=ray.intersectBox(box,new Vector3());
    return hit!==null&&hit.distanceTo(position)<distance-.001;
  });
}

function poseAt(shot:Shot,t:number) {
  const [distance,fov]=SHOT_SIZES[shot.size];
  type Pose={yaw:number; pitch:number;distance:number;fov:number;offset:Vec3;roll:number;focus?:number};
  let prior:Pose={yaw:0,pitch:anglePitch[shot.angle??'level'],distance,fov,offset:[0,0,0],roll:0};
  let previousTime=0;
  const keys=shot.keys??[];
  for(const [i,key] of keys.entries()){
    const {time,...channels}=key;
    finite([time,...Object.values(channels).flat().filter(v=>v!==undefined)] as number[],'Shot key');
    if(time<0||(i>0&&time<=keys[i-1].time))throw new Error('Shot keys must increase from a nonnegative time');
  }
  for(const key of keys){
    const {time,...channels}=key;
    const next={...prior,...channels};
    if(t<time){
      const linear=clamp((t-previousTime)/(time-previousTime),0,1);
      const u=shot.easing==='linear'?linear:ease(linear);
      const mix=(a:number,b:number)=>a+(b-a)*u;
      return {yaw:mix(prior.yaw,next.yaw),pitch:mix(prior.pitch,next.pitch),distance:mix(prior.distance,next.distance),
        fov:mix(prior.fov,next.fov),offset:mixVector(prior.offset,next.offset,u),roll:mix(prior.roll,next.roll),
        focus:next.focus===undefined?undefined:mix(prior.focus??prior.distance,next.focus)};
    }
    prior=next;
    previousTime=time;
  }
  return prior;
}

/** Yaw is unwrapped for authored orbits. Use adjacent keys on the intended angle branch. */
export function evaluateShot(shot:Shot,frame:number,fps:number,aspect:number):ShotCamera {
  const t=Math.max(0,seconds(frame,fps));
  const pose=poseAt(shot,t);
  const lag=shot.trackLag??0;
  const heading=shot.heading??0;
  const anchor=shot.anchor??[.5,.5];
  finite([aspect,lag,heading,...anchor,shot.handheld??0],'Shot settings');
  if(aspect<=0||lag<0||anchor.some(v=>v<0||v>1))throw new Error('Invalid shot framing');
  const focusPoint=new Vector3(...shot.subject(t));
  const target=new Vector3(...shot.subject(Math.max(0,t-lag)));
  const mode=shot.angle??'level';
  const eye=shot.eye?.(t);
  if((mode==='shoulder'||mode==='pov')&&!eye)throw new Error('Shoulder/POV shots require eye coordinates');
  const pitch=clamp(pose.pitch,-1.42,1.42);
  const offset=new Vector3(...pose.offset);
  const shake=clamp(shot.handheld??0,0,.004);
  offset.add(new Vector3(Math.sin(t*6.1),Math.sin(t*8.3+1.1),Math.sin(t*4.7)).multiplyScalar(shake));
  const distance=Math.max(.35,pose.distance);
  const from=(yaw:number)=>{
    if(mode==='pov')return new Vector3(...eye!).add(offset);
    if(mode==='shoulder'){
      return new Vector3(...eye!).add(new Vector3(.45,.06,-1.15).applyAxisAngle(worldUp,heading+yaw)).add(offset);
    }
    return target.clone().add(new Vector3(Math.sin(yaw+heading)*Math.cos(pitch),Math.sin(pitch),
      Math.cos(yaw+heading)*Math.cos(pitch)).multiplyScalar(distance)).add(offset);
  };
  const obstacles=boxes(shot.obstacles??[],.12);
  const preferred=from(pose.yaw);
  const alternate=shot.alternateYaws??[-.68,.68,-1.15,1.15].map(v=>pose.yaw+v);
  finite(alternate,'Alternate shot yaws');
  const position=[preferred,...(mode==='pov'?[]:alternate.map(from))].find(p=>!blocked(p,focusPoint,obstacles))??preferred;
  const direction=target.clone().sub(position);
  finite([...position.toArray(),...target.toArray(),...focusPoint.toArray()],'Shot position');
  if(direction.length()<.05)throw new Error('Camera and look target must be separated');
  if(Math.abs(direction.clone().normalize().y)>.999)throw new Error('Camera target is too close to the vertical pole');
  const fov=clamp(pose.fov,12,78);
  const roll=clamp(pose.roll,-.12,.12);
  const range=direction.length();
  // Translate camera and target together along the film plane to preserve orientation.
  // A tracked off-axis subject is still allowed to drift when lag is enabled.
  const basis=new Matrix4().lookAt(position,target,new Vector3(Math.sin(roll),Math.cos(roll),0));
  const halfHeight=range*Math.tan(fov*Math.PI/360);
  const shift=new Vector3().setFromMatrixColumn(basis,0).multiplyScalar((.5-anchor[0])*2*halfHeight*aspect)
    .add(new Vector3().setFromMatrixColumn(basis,1).multiplyScalar((anchor[1]-.5)*2*halfHeight));
  if(mode!=='pov'&&!blocked(position.clone().add(shift),focusPoint,obstacles)){
    position.add(shift);
    target.add(shift);
  }
  const focusTarget=shot.focus?new Vector3(...shot.focus(t)):focusPoint;
  finite(focusTarget.toArray(),'Focus position');
  const focusDistance=pose.focus??focusTarget.sub(position).dot(direction.normalize());
  return {position:position.toArray(),target:target.toArray(),fov,roll,near:.075,far:120,focusDistance:clamp(focusDistance,.075,120)};
}

export function projectPoint(view:ShotCamera,point:Vec3,aspect:number) {
  const camera=new PerspectiveCamera(view.fov,aspect,view.near,view.far);
  camera.position.set(...view.position);
  camera.up.set(Math.sin(view.roll),Math.cos(view.roll),0);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld(true);
  const world=new Vector3(...point);
  const depth=-world.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const p=world.project(camera);
  return {x:(p.x+1)/2,y:(1-p.y)/2,depth};
}

export function inspectShot(view:ShotCamera,points:readonly Vec3[],aspect:number,
  obstacles:readonly CameraBox[]=[],safe:ScreenRect={left:0,right:1,top:0,bottom:1}) {
  const volumes=boxes(obstacles,.12);
  const position=new Vector3(...view.position);
  return points.flatMap((p,index)=>{
    const {x,y,depth}=projectPoint(view,p,aspect);
    const issues:{index:number;code:'clip'|'framing'|'occluded'}[]=[];
    if(depth<=view.near||depth>=view.far)issues.push({index,code:'clip'});
    else if(x<safe.left||x>safe.right||y<safe.top||y>safe.bottom)issues.push({index,code:'framing'});
    if(blocked(position,new Vector3(...p),volumes))issues.push({index,code:'occluded'});
    return issues;
  });
}

/** Screen-space path for leading lines, negative space and actor separation authoring. */
export function compositionBounds(view:ShotCamera,points:readonly Vec3[],aspect:number):ScreenRect|null {
  const projected=points.map(p=>projectPoint(view,p,aspect)).filter(p=>p.depth>view.near&&p.depth<view.far);
  if(!projected.length)return null;
  return {left:Math.min(...projected.map(p=>p.x)),right:Math.max(...projected.map(p=>p.x)),
    top:Math.min(...projected.map(p=>p.y)),bottom:Math.max(...projected.map(p=>p.y))};
}

/** Pick one clear heading for a whole take. Persistent clearance avoids mid-shot snap corrections. */
export function planShotVisibility(shot:Shot,range:{startFrame:number;endFrame:number;fps:number;aspect:number},
  headingOffsets:readonly number[]=[0,-.68,.68,-1.15,1.15],
  importantPoints:((seconds:number)=>readonly Vec3[])=t=>[shot.subject(t)]) {
  const {startFrame,endFrame,fps,aspect}=range;
  if(!Number.isSafeInteger(startFrame)||!Number.isSafeInteger(endFrame)||startFrame<0||endFrame<startFrame)
    throw new Error('Invalid shot preflight range');
  finite(headingOffsets,'Visibility offsets');
  for(const offset of headingOffsets){
    const candidate={...shot,heading:(shot.heading??0)+offset,alternateYaws:[]};
    let clear=true;
    for(let frame=startFrame;frame<=endFrame&&clear;frame++){
      const view=evaluateShot(candidate,frame,fps,aspect);
      clear=inspectShot(view,importantPoints(seconds(frame,fps)),aspect,shot.obstacles).length===0;
    }
    if(clear)return {shot:candidate,offset};
  }
  return null;
}

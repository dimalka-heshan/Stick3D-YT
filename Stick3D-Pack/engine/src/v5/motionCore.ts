import {Euler, Quaternion, Vector3} from 'three';
import {clamp, evaluateRig, finite} from './rig';
import type {JointName, Pose, Rig, Transform, Vec3} from './rig';

export type Side = 'L'|'R';
export type Contact = {position:Vec3; yaw:number; planted:boolean; id:string; supportHeight?:number};
export type SupportContact={joint:JointName;target:Vec3;planted:boolean;id:string};
export type MotionSample = {pose:Pose; transform:Transform; contacts:Record<Side,Contact>; label:string;supports?:SupportContact[]};
export const ease = (v:number) => {const u=clamp(v,0,1);return clamp(u*u*u*(10+u*(-15+6*u)),0,1);};
export function seconds(frame:number,fps:number) {
  finite([frame,fps],'Timeline'); if(fps<=0) throw new Error('FPS must be positive'); return frame/fps;
}
export const quaternion = (v:Vec3=[0,0,0]) => new Quaternion().setFromEuler(new Euler(...v));
export const angles = (q:Quaternion):Vec3 => {const e=new Euler().setFromQuaternion(q,'XYZ');return [e.x,e.y,e.z];};
export const mixVector = (a:Vec3,b:Vec3,u:number):Vec3 => new Vector3(...a).lerp(new Vector3(...b),u).toArray();
/** Shortest-path orientation interpolation. Constraint projection belongs to evaluation. */
export function interpolatePose(a:Pose,b:Pose,weight:number):Pose {
  finite([weight],'Blend');const u=clamp(weight,0,1);
  if(u===0)return structuredClone(a);if(u===1)return structuredClone(b);
  const rotations:Pose['rotations']={};
  for(const j of new Set([...Object.keys(a.rotations??{}),...Object.keys(b.rotations??{})]) as Set<JointName>)
    rotations[j]=angles(quaternion(a.rotations?.[j]).slerp(quaternion(b.rotations?.[j]),u));
  return {rotations,rootOffset:mixVector(a.rootOffset??[0,0,0],b.rootOffset??[0,0,0],u)};
}
export type CurveKey = {time:number;value:number;tangent?:number};
/** Cubic Hermite; tangents are value/second and default to zero at authored holds. */
export function curve(keys:readonly CurveKey[],time:number) {
  finite([time,...keys.flatMap(k=>[k.time,k.value,k.tangent??0])],'Curve');
  if(!keys.length)throw new Error('Curve needs keys');
  for(let i=1;i<keys.length;i++)if(keys[i].time<=keys[i-1].time)throw new Error('Curve times must be increasing');
  if(time<=keys[0].time)return keys[0].value;
  const end=keys[keys.length-1];if(time>=end.time)return end.value;
  const i=keys.findIndex(k=>k.time>time),a=keys[i-1],b=keys[i],d=b.time-a.time,u=(time-a.time)/d;
  return (2*u**3-3*u*u+1)*a.value+(u**3-2*u*u+u)*d*(a.tangent??0)+(-2*u**3+3*u*u)*b.value+(u**3-u*u)*d*(b.tangent??0);
}
export function transitionPose(a:Pose,b:Pose,time:number,start:number,duration:number) {
  finite([time,start,duration],'Transition');if(duration<=0)throw new Error('Transition duration must be positive');
  return interpolatePose(a,b,ease((time-start)/duration));
}
export type PoseLayer = {id:string;pose:Pose;mask:readonly JointName[];weight:number;mode:'override'|'additive';priority?:number;reference?:Pose;rootMotion?:boolean};
export const MASKS = {
  head:['neck','head'],leftArm:['shoulderL','elbowL','wristL'],rightArm:['shoulderR','elbowR','wristR'],
  upper:['spine','chest','neck','head','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR'],
  legs:['pelvis','hipL','kneeL','ankleL','hipR','kneeR','ankleR'],
} as const satisfies Record<string,readonly JointName[]>;
/** Same-priority overrides may not share channels. Higher priorities explicitly win.
 * Additives compose in priority/id order, using a reference pose (identity by default).
 * Translation is a separate opt-in channel, so an upper-body layer cannot move feet. */
export function mixLayers(rig:Rig,base:Pose,layers:readonly PoseLayer[]):Pose {
  const owners=new Map<string,string>(),ids=new Set<string>();
  const sorted=[...layers].sort((a,b)=>(a.priority??0)-(b.priority??0)||a.id.localeCompare(b.id));
  let out=structuredClone(base);out.rotations??={};
  for(const l of sorted){
    finite([l.weight,l.priority??0],'Layer');
    if(ids.has(l.id))throw new Error('Duplicate layer id');ids.add(l.id);
    if(l.weight<0||l.weight>1)throw new Error('Layer weight must be 0..1');
    if(!l.weight)continue;
    const channels=[...l.mask,...(l.rootMotion?['translation']:[])];
    for(const j of channels){
      if(j!=='translation'&&!rig.joints.some(k=>k.name===j))throw new Error('Unknown layer joint '+j);
      const key=`${l.priority??0}:${j}`;
      if(l.mode==='override'){
        if(owners.has(key))throw new Error(`Joint ownership conflict: ${owners.get(key)} / ${l.id} / ${j}`);
        owners.set(key,l.id);
      }
    }
    for(const j of l.mask){
      const current=quaternion(out.rotations[j]),target=quaternion(l.pose.rotations?.[j]);
      if(l.mode==='override')out.rotations[j]=angles(current.slerp(target,l.weight));
      else {const delta=quaternion(l.reference?.rotations?.[j]).invert().multiply(target);out.rotations[j]=angles(current.multiply(new Quaternion().slerp(delta,l.weight)));}
    }
    if(l.rootMotion){
      const a=out.rootOffset??[0,0,0],b=l.pose.rootOffset??[0,0,0],ref=l.reference?.rootOffset??[0,0,0];
      out.rootOffset=l.mode==='override'?mixVector(a,b,l.weight):a.map((v,i)=>v+(b[i]-ref[i])*l.weight) as Vec3;
    }
  }
  return {...out,rotations:evaluateRig(rig,out).rotations};
}

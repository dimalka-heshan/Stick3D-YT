import {Vector3} from 'three';
import {clamp,finite} from './rig';
import type {Rig} from './rig';
import {angles,ease,interpolatePose,mixVector,quaternion,seconds} from './motionCore';
import type {MotionSample} from './motionCore';
import {plantFeet} from './motions';
export type MotionState={id:string;start:number;duration:number;blendIn?:number;speed?:number;sample:(localSeconds:number)=>MotionSample};
/** Ordered non-overlapping state windows. Outgoing state holds its endpoint during
 * incoming blendIn. Author both clips in the same world frame; contacts are re-solved. */
export function evaluateMotionTrack(rig:Rig,states:readonly MotionState[],frame:number,fps:number):MotionSample {
  const t=seconds(frame,fps);if(!states.length)throw new Error('Motion track needs states');
  const ids=new Set<string>();
  for(let i=0;i<states.length;i++){
    const s=states[i];finite([s.start,s.duration,s.blendIn??0,s.speed??1],'State');
    if(s.duration<=0||(s.speed??1)<=0||(s.blendIn??0)<0||(s.blendIn??0)>s.duration)throw new Error('Invalid state timing');
    if(ids.has(s.id)||i>0&&s.start<states[i-1].start+states[i-1].duration)throw new Error('State overlap or duplicate ownership');ids.add(s.id);
  }
  let index=0;for(let i=0;i<states.length;i++)if(t>=states[i].start)index=i;
  const s=states[index],local=clamp(t-s.start,0,s.duration),b=s.sample(local*(s.speed??1));
  const duration=s.blendIn??0;
  if(index===0||!duration||local>=duration)return b;
  const previous=states[index-1],a=previous.sample(previous.duration*(previous.speed??1)),u=ease(local/duration);
  const transform={position:mixVector(a.transform.position??[0,0,0],b.transform.position??[0,0,0],u),
    rotation:angles(quaternion(a.transform.rotation).slerp(quaternion(b.transform.rotation),u)),
    scale:(a.transform.scale??1)+((b.transform.scale??1)-(a.transform.scale??1))*u};
  const contacts={...a.contacts};
  for(const side of ['L','R'] as const){
    const x=a.contacts[side],y=b.contacts[side],same=new Vector3(...x.position).distanceTo(new Vector3(...y.position))<1e-6;
    contacts[side]={position:mixVector(x.position,y.position,u),yaw:x.yaw+Math.atan2(Math.sin(y.yaw-x.yaw),Math.cos(y.yaw-x.yaw))*u,
      planted:x.planted&&y.planted&&same,id:same?x.id:`transition-${s.id}-${side}`};
  }
  const pose=plantFeet(rig,interpolatePose(a.pose,b.pose,u),contacts,transform);
  return {pose,transform,contacts,label:s.id};
}

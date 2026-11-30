import {Matrix4,Quaternion,Vector3} from 'three';
import {evaluateRig,finite,localToWorld,socketMatrix,transformMatrix,worldToLocal} from './rig';
import type {Pose,Rig,Transform,Vec3} from './rig';
import {solveArm} from './ik';
import {angles,ease,interpolatePose,mixVector,seconds} from './motionCore';
import type {MotionSample,Side} from './motionCore';
import {evaluateMotion} from './motions';

type Actor={rig:Rig;sample:(seconds:number)=>{pose:Pose;transform:Transform}};
export type Owner={actor:string;socket:string};
export type OwnershipEvent={time:number;owner?:Owner};
type AttachmentSegment=OwnershipEvent & {local:Matrix4};
export type AttachmentTrack={initial:Matrix4;segments:AttachmentSegment[];actors:Record<string,Actor>};
function ownerMatrix(actors:Record<string,Actor>,owner:Owner,time:number){
  const actor=actors[owner.actor];if(!actor)throw new Error('Unknown attachment actor '+owner.actor);
  const s=actor.sample(time);return socketMatrix(actor.rig,evaluateRig(actor.rig,s.pose,s.transform),owner.socket);
}
/** Capture the previous world pose at every ownership boundary. No React reparenting
 * or previous-frame state is needed, including handoff and release. */
export function createAttachmentTrack(initial:Matrix4,events:readonly OwnershipEvent[],actors:Record<string,Actor>):AttachmentTrack {
  finite(initial.elements,'Attachment');
  const track:AttachmentTrack={initial:initial.clone(),segments:[],actors};
  let previous=-Infinity;
  for(const event of events){
    finite([event.time],'Attachment time');if(event.time<=previous)throw new Error('Attachment times must be increasing');
    const world=evaluateAttachment(track,event.time);
    const local=event.owner?ownerMatrix(actors,event.owner,event.time).invert().multiply(world):world;
    track.segments.push({...event,local});previous=event.time;
  }
  return track;
}
export function evaluateAttachment(track:AttachmentTrack,time:number):Matrix4 {
  finite([time],'Attachment time');
  const segment=[...track.segments].reverse().find(e=>time>=e.time);
  if(!segment)return track.initial.clone();
  return segment.owner?ownerMatrix(track.actors,segment.owner,time).multiply(segment.local):segment.local.clone();
}
export type HandContact={side:Side;target:Vec3;achieved:Vec3;weight:number;error:number;orientationError:number};
/** World-space contact adapter, including uniform scale and wrist stabilization. */
export function reachHand(rig:Rig,pose:Pose,transform:Transform,side:Side,target:Vec3,weight=1,worldRotation:Vec3=[0,0,0]) {
  finite([weight,...target,...worldRotation],'Hand contact');if(weight<0||weight>1)throw new Error('Contact weight must be 0..1');
  const local=worldToLocal(transformMatrix(transform),target),p=rig.proportions,s=side==='L'?1:-1;
  let solved=solveArm(rig,pose,side,local,[s*p.shoulderWidth,p.height*.40,.15*p.height]).pose;
  const e=evaluateRig(rig,solved,transform),rotation=new Quaternion(),scale=new Vector3(),position=new Vector3();
  e.world[`elbow${side}`].decompose(position,rotation,scale);
  const desired=new Quaternion().setFromRotationMatrix(transformMatrix({rotation:worldRotation}));
  solved={...solved,rotations:{...solved.rotations,[`wrist${side}`]:angles(rotation.invert().multiply(desired))}};
  const blend=interpolatePose(pose,solved,weight),result:Pose={...pose,rotations:{...pose.rotations}};
  for(const joint of [`shoulder${side}`,`elbow${side}`,`wrist${side}`] as const)result.rotations![joint]=blend.rotations?.[joint]??[0,0,0];
  const evaluated=evaluateRig(rig,result,transform),achieved=evaluated.positions[`wrist${side}`];
  evaluated.world[`wrist${side}`].decompose(position,rotation,scale);
  return {pose:{...result,rotations:evaluated.rotations},side,target,achieved,weight,error:new Vector3(...achieved).distanceTo(new Vector3(...target)),orientationError:rotation.angleTo(desired)};
}
export const INTERACTIONS=['pickup','carry','door','phone','book','push','pull','equipment'] as const;
export type InteractionId=typeof INTERACTIONS[number];
export type InteractionSample=MotionSample & {object:Matrix4;handContacts:HandContact[];doorAngle?:number;attached:boolean};

/** Four-second contact recipes. Props are staged at the returned object transform;
 * a grip-origin prop is used for pickup/phone and centered props for two-hand work. */
export function evaluateInteraction(rig:Rig,id:InteractionId,frame:number,fps:number):InteractionSample {
  const t=Math.max(0,seconds(frame,fps)),p=rig.proportions,u=p.height/3.6;
  const state=evaluateMotion(rig,'idle',frame,fps);let pose=state.pose;
  const reach=ease((t-.25)/.65),release=1-ease((t-3.25)/.6),weight=reach*release;
  let center:Vec3=[-.48*u,1.48*u,.68*u],doorAngle:number|undefined;
  let object=transformMatrix({position:center}),attached=false;
  let targets:Partial<Record<Side,Vec3>>={};
  if(id==='pickup'){
    const lift=ease((t-1.0)/.75)*(1-ease((t-2.4)/.75));
    center=mixVector([-.48*u,1.48*u,.68*u],[-.40*u,1.78*u,.55*u],lift);
    targets.R=center;attached=t>=.9&&t<=3.2;
  }else if(id==='phone'){
    center=mixVector([-.48*u,1.48*u,.68*u],[-.63*u,2.67*u,.18*u],ease((t-1)/.75)*(1-ease((t-2.4)/.75)));
    targets.R=center;attached=t>=.9&&t<=3.2;
    pose={...pose,rotations:{...pose.rotations,head:[0,-.08,-.05]}};
  }else if(id==='door'){
    doorAngle=-.62*ease((t-1)/.85)*(1-ease((t-2.25)/.85));
    object=transformMatrix({position:[-1.1*u,0,.8*u],rotation:[0,doorAngle,0]});
    center=localToWorld(object,[.7*u,1.6*u,-.24*u]);targets.R=center;
  }else {
    const travel=(id==='push'?1:id==='pull'?-1:0)*.18*u*ease((t-1)/1.1)*(1-ease((t-2.2)/.8));
    center=[0,(id==='equipment'?1.40:1.68)*u,.68*u+travel];
    const span=(id==='book'?.28:id==='equipment'?.33:.40)*u;
    targets={L:[span,center[1],center[2]],R:[-span,center[1],center[2]]};
    if(id==='equipment'){
      const tap=.025*u*Math.sin(t*10)**2*ease((t-1)/.3)*release;
      targets.R![1]+=tap;
    }
    attached=id==='book'||id==='carry';
  }
  const handContacts:HandContact[]=[];
  for(const side of ['L','R'] as const)if(targets[side]){
    // A door's solid leaf constrains the approach path. Blending joint angles
    // can arc the wrist through it even when both endpoint poses are clear.
    const target=id==='door'?mixVector(evaluateRig(rig,state.pose,state.transform).positions[`wrist${side}`],targets[side]!,weight):targets[side]!;
    const result=reachHand(rig,pose,state.transform,side,target,id==='door'||id==='carry'||id==='book'?1:weight);
    if(id==='door')result.weight=weight;
    pose=result.pose;handContacts.push(result);
  }
  if(id!=='door')object=transformMatrix({position:center});
  return {...state,pose,label:id,object,handContacts,doorAngle,attached};
}

export function evaluatePairInteraction(rigA:Rig,rigB:Rig,id:'handshake'|'handoff',frame:number,fps:number) {
  const t=seconds(frame,fps),u=Math.min(rigA.proportions.height,rigB.proportions.height)/3.6;
  const meet=ease((t-.3)/.7),leave=1-ease((t-3.1)/.7);
  const shake=id==='handshake'?Math.sin((t-1)*6)*.045*u*ease((t-1)/.3)*leave:0;
  const x=id==='handoff'?.30*u*(ease((t-2)/.7)-1+ease((t-.3)/.7)):0;
  const center:Vec3=[x,1.65*u+shake,.18*u];
  const actors=([rigA,rigB] as const).map((rig,i)=>{
    const s=i===0?-1:1,state=evaluateMotion(rig,'idle',frame,fps);
    state.transform={position:[s*.8*u,0,0],rotation:[0,-s*Math.PI/2,0]};
    const matrix=transformMatrix(state.transform);
    for(const side of ['L','R'] as const)state.contacts[side]={...state.contacts[side],position:localToWorld(matrix,state.contacts[side].position),yaw:state.transform.rotation![1]};
    const target:Vec3=[center[0]+s*(id==='handoff'?.17:.045)*u,center[1],center[2]];
    const w=id==='handoff'?(i===0?1-ease((t-2)/.55):ease((t-.8)/.7)):meet*leave;
    const reach=reachHand(rig,state.pose,state.transform,'R',target,w);
    return {...state,pose:reach.pose,contact:reach};
  });
  return {actors,object:transformMatrix({position:center}),owner:t<1.8?'giver':'receiver'};
}

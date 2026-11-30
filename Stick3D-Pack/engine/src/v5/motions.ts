import {Vector3} from 'three';
import {clamp,evaluateRig,transformMatrix,worldToLocal} from './rig';
import type {Pose,Rig,Vec3} from './rig';
import {angles,quaternion,ease,seconds,mixVector} from './motionCore';
import type {Contact,MotionSample,Side} from './motionCore';
import {solveLeg} from './legIK';
import {solveArm} from './ik';

export type MotionId='idle'|'crouch'|'sit'|'stand'|'jump'|'turn'|'crawl'|'climb';
export function restContacts(rig:Rig):Record<Side,Contact> {
  const x=rig.proportions.hipWidth*.56;
  return {L:{position:[x,0,0],yaw:0,planted:true,id:'rest-L'},R:{position:[-x,0,0],yaw:0,planted:true,id:'rest-R'}};
}
export function plantFeet(rig:Rig,pose:Pose,contacts:Record<Side,Contact>,transform:MotionSample['transform']={}):Pose {
  const base=transformMatrix(transform),yaw=transform.rotation?.[1]??0;
  for(const side of ['L','R'] as const){
    const orientation=angles(quaternion(transform.rotation).invert().multiply(quaternion([0,contacts[side].yaw,0])));
    pose=solveLeg(rig,pose,side,worldToLocal(base,contacts[side].position),contacts[side].yaw-yaw,orientation).pose;
  }
  return pose;
}
/** Authored durations are seconds. Evaluate beyond their end to hold the final pose. */
export function evaluateMotion(rig:Rig,id:MotionId,frame:number,fps:number):MotionSample {
  const t=Math.max(0,seconds(frame,fps)),p=rig.proportions,L=p.upperLeg+p.lowerLeg;
  if(id==='crawl'||id==='climb')return evaluateTraversal(rig,id,t);
  const contacts=restContacts(rig);
  let pose:Pose={rootOffset:[Math.sin(t*1.3)*p.height*.003,-L*.055,0],rotations:{
    shoulderL:[-.04,0,.12],shoulderR:[-.03,0,-.12],elbowL:[-.14,0,0],elbowR:[-.16,0,0],
    spine:[Math.sin(t*2.1)*.012,0,Math.sin(t*1.3)*.012],head:[Math.sin(t*1.1+.3)*.018,0,0],
  }};
  let transform:MotionSample['transform']={};
  if(id==='crouch'){
    const k=ease((t-.3)/.8)*(1-ease((t-2.4)/1));
    pose.rootOffset=[0,-L*(.055+.27*k),-.07*L*k];
    pose.rotations={...pose.rotations,spine:[.22*k,0,0],chest:[.10*k,0,0],head:[-.22*k,0,0],shoulderL:[-.4*k,0,.17],shoulderR:[-.45*k,0,-.17]};
  }
  if(id==='sit'||id==='stand'){
    const k=id==='sit'?ease((t-.4)/1.5):1-ease((t-.4)/1.5);
    const lean=Math.sin(k*Math.PI)*.24;
    pose.rootOffset=[0,-L*(.055+.40*k),-L*.44*k];
    pose.rotations={...pose.rotations,spine:[lean,0,0],chest:[lean*.45,0,0],head:[-lean*.6,0,0],
      shoulderL:[-.15-.36*k-lean,0,.13],shoulderR:[-.15-.36*k-lean,0,-.13],elbowL:[-.3,0,0],elbowR:[-.3,0,0]};
  }
  if(id==='jump'){
    const prep=ease((t-.25)/.4)*(1-ease((t-.65)/.15));
    const flight=clamp((t-.8)/.9,0,1),air=4*flight*(1-flight)*L*.7;
    const landing=ease((t-1.7)/.10)*(1-ease((t-1.8)/.65));
    const tuck=Math.sin(flight*Math.PI)**2*.055*L;
    for(const s of ['L','R'] as const){contacts[s].position[1]=air+tuck;contacts[s].planted=t<=.8||t>=1.7;}
    pose.rootOffset=[0,air-L*(.055+.23*prep+.23*landing),0];
    const arms=-1.35*Math.sin(flight*Math.PI)-.55*prep-.35*landing;
    pose.rotations={...pose.rotations,spine:[.2*(prep+landing),0,0],head:[-.1*(prep+landing),0,0],shoulderL:[arms,0,.16],shoulderR:[arms*.94,0,-.16],elbowL:[-.25,0,0],elbowR:[-.3,0,0]};
  }
  if(id==='turn'){
    // Four small repositioning steps; root heading follows the support feet.
    for(const side of ['L','R'] as const){
      const index=side==='L'?0:1;let angle=0;
      for(let k=0;k<2;k++){
        const u=clamp((t-.3-(k*2+index)*.65)/.55,0,1),next=(k+1)*Math.PI/4;
        if(u>0){angle=k*Math.PI/4+ease(u)*Math.PI/4;contacts[side].position[1]=Math.sin(u*Math.PI)**2*L*.12;contacts[side].planted=u===1;contacts[side].id=`turn-${side}-${k}`;}
        if(u<1)break;angle=next;
      }
      const v=new Vector3(side==='L'?p.hipWidth*.56:-p.hipWidth*.56,contacts[side].position[1],0).applyAxisAngle(new Vector3(0,1,0),angle);
      contacts[side].position=v.toArray();contacts[side].yaw=angle;
    }
    const yaw=(contacts.L.yaw+contacts.R.yaw)/2;transform={rotation:[0,yaw,0]};
    pose.rootOffset=[0,-L*.12,0];pose.rotations={...pose.rotations,head:[0,.16*Math.sin(clamp(t/3,0,1)*Math.PI),0]};
  }
  return {pose:plantFeet(rig,pose,contacts,transform),transform,contacts,label:id};
}

/** Contact-authored low crawl / ladder cycle. The caller provides the matching support
 * geometry; these are not terrain navigation or collision search. */
function evaluateTraversal(rig:Rig,id:'crawl'|'climb',t:number):MotionSample {
  const p=rig.proportions,L=p.upperLeg+p.lowerLeg,rate=id==='crawl'?.1125:.28;
  const distance=t*rate*L,phase=t/1.6,contacts=restContacts(rig);
  const H=L+p.footHeight;
  const transform={position:(id==='crawl'?[0,L*.80-H*Math.cos(1.05),distance-H*Math.sin(1.05)]:[0,distance,0]) as Vec3,rotation:(id==='crawl'?[1.05,0,0]:[0,0,0]) as Vec3};
  let pose:Pose={rootOffset:[0,id==='crawl'?0:-L*.18,0],rotations:{spine:[id==='crawl'?.5:.08,0,0],chest:[id==='crawl'?.2:0,0,0],neck:[-.3,0,0],head:[-.25,0,0]}};
  for(const side of ['L','R'] as const){
    const s=side==='L'?1:-1,q=phase+(side==='L'?0:.5),cycle=Math.floor(q),u=q-cycle;
    const travel=rate*L*1.6,from=(cycle-(side==='L'?0:.5))*travel,to=from+travel;
    const k=ease(clamp((u-.55)/.45,0,1)),along=from+(to-from)*k;
    const lift=Math.sin(clamp((u-.55)/.45,0,1)*Math.PI)**2*L*.12;
    contacts[side]={position:[s*p.hipWidth*.65,lift*.35,along-L*.02],yaw:0,planted:u<=.55,id:`${id}-${side}-${cycle}`};
    if(id==='climb'){
      const q2=Math.max(0,phase-(side==='R'?.5:0)),c=Math.floor(q2),v=q2-c,k2=ease(clamp((v-.55)/.45,0,1));
      contacts[side]={position:[s*p.hipWidth*.55,(.12+(c+k2)*.22)*L,.23*L+Math.sin(clamp((v-.55)/.45,0,1)*Math.PI)**2*L*.08],yaw:0,planted:v<=.55,id:`climb-${side}-${c}`};
    }
  }
  if(id==='climb')transform.position[1]=(contacts.L.position[1]+contacts.R.position[1])/2;
  pose=plantFeet(rig,pose,contacts,transform);
  const supports:NonNullable<MotionSample['supports']>=[],matrix=transformMatrix(transform);
  for(const side of ['L','R'] as const){
    const s=side==='L'?1:-1,offset=side==='L'?.5:0,q=phase+offset,c=Math.floor(q),u=q-c,k=ease(clamp((u-.55)/.45,0,1));
    const reach=id==='crawl'? [s*p.shoulderWidth*.56,.15+Math.sin(clamp((u-.55)/.45,0,1)*Math.PI)**2*.055, .85*L+(c-offset+k)*rate*L*1.6] as Vec3
      : [s*p.shoulderWidth*.52,p.height*.68+(c+k)*L*.22,L*.5] as Vec3;
    pose=solveArm(rig,pose,side,worldToLocal(matrix,reach),worldToLocal(matrix,[s*p.shoulderWidth,reach[1]-.2,reach[2]-.15])).pose;
    supports.push({joint:`wrist${side}`,target:reach,planted:u<=.55,id:`${side}-${c}`});
  }
  return {pose,transform,contacts,label:id,supports};
}

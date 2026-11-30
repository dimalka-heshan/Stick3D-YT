import {clamp,finite} from './rig';
import type {Rig,Vec3} from './rig';
import {ease,mixVector,seconds} from './motionCore';
import type {Contact,MotionSample,Side} from './motionCore';
import {plantFeet,restContacts} from './motions';
import type {Ground} from './locomotion';
export type StairPlan={count:number;duration:number;rise:number;tread:number;direction:'up'|'down';ground:Ground};
/** Stair origins are tread centers. Limit riser height and supply matching geometry. */
export function createStairPlan(rig:Rig,options:{count:number;duration:number;direction:'up'|'down';rise?:number;tread?:number}):StairPlan {
  const L=rig.proportions.upperLeg+rig.proportions.lowerLeg;
  const {count,duration,direction,rise=.10*L,tread=.55*L}=options;
  finite([count,duration,rise,tread],'Stairs');
  if(!Number.isInteger(count)||count<1||duration/(count+1)<.55||rise<=0||rise>L*.16||tread<L*.45||tread>L*.65)throw new Error('Stairs require count >= 1, >= .55s per step, low risers and reachable treads');
  if(direction!=='up'&&direction!=='down')throw new Error('Unknown stair direction');
  const ground:Ground=(_,z)=>{const index=clamp(Math.floor((z+tread/2)/tread),0,count);return (direction==='up'?index:count-index)*rise;};
  return {count,duration,direction,rise,tread,ground};
}
export function evaluateStairs(rig:Rig,plan:StairPlan,frame:number,fps:number):MotionSample {
  const t=clamp(seconds(frame,fps),0,plan.duration),L=rig.proportions.upperLeg+rig.proportions.lowerLeg;
  const contacts=restContacts(rig),interval=plan.duration/(plan.count+1);
  for(const side of ['L','R'] as const)contacts[side].position[1]=plan.ground(0,0);
  for(let step=0;step<=plan.count;step++){
    const side:Side=step%2===0?'L':'R',from=contacts[side],to:Contact={...from,id:`stair-${step}`,position:[from.position[0],plan.ground(0,Math.min(step+1,plan.count)*plan.tread),Math.min(step+1,plan.count)*plan.tread]};
    const local=(t-step*interval)/interval;if(local<=0)break;
    if(local>=1){contacts[side]=to;continue;}
    const u=clamp((local-.10)/.80,0,1),k=ease(u),position=mixVector(from.position,to.position,k);
    // Lift onto the higher tread before horizontal travel; lower only after clearing it.
    position[1]=from.position[1]+(Math.max(from.position[1],to.position[1])+L*.16-from.position[1])*ease(u/.30)
      -(Math.max(from.position[1],to.position[1])+L*.16-to.position[1])*ease((u-.70)/.30);
    contacts[side]={...to,position,planted:u===0||u===1,id:u===0?from.id:to.id};break;
  }
  const z=(contacts.L.position[2]+contacts.R.position[2])/2;
  // Smooth pelvis climb uses the two support treads, excluding foot clearance.
  const k=t/plan.duration*plan.count,y=(plan.direction==='up'?k:plan.count-k)*plan.rise;
  const transform={position:[0,y,z] as Vec3};
  const pose=plantFeet(rig,{rootOffset:[0,-L*.13,0],rotations:{spine:[.08,0,0],shoulderL:[-.15,0,.12],shoulderR:[-.15,0,-.12],elbowL:[-.35,0,0],elbowR:[-.35,0,0]}},contacts,transform);
  return {pose,transform,contacts,label:`stairs-${plan.direction}`};
}

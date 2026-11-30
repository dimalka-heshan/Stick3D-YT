import {Vector3} from 'three';
import {clamp,finite,transformMatrix,worldToLocal} from './rig';
import type {Pose,Rig,Vec3} from './rig';
import {ease,mixVector,seconds} from './motionCore';
import type {Contact,MotionSample,Side} from './motionCore';
import {solveLeg} from './legIK';

export type Gait='walk'|'fastWalk'|'run'|'sprint';
export type Ground=(x:number,z:number)=>number;
export const GAITS={
  walk:{speed:1.05,stride:.40,swing:.88,lift:.12,arm:.26,elbow:.20,lean:.04},
  fastWalk:{speed:1.65,stride:.47,swing:.94,lift:.14,arm:.36,elbow:.32,lean:.08},
  run:{speed:2.6,stride:.55,swing:1.24,lift:.24,arm:.55,elbow:1.00,lean:.13},
  sprint:{speed:3.5,stride:.60,swing:1.34,lift:.30,arm:.68,elbow:1.25,lean:.18},
} as const;
export type WalkOptions={gait:Gait;duration:number;speed?:number;turn?:number;origin?:Vec3;yaw?:number;ground?:Ground};
type Step={side:Side;lift:number;land:number;from:Contact;to:Contact};
export type LocomotionPlan={duration:number;speed:number;ramp:number;distance:number;stepDistance:number;gait:Gait;steps:Step[];initial:Record<Side,Contact>;origin:Vec3;yaw:number;turn:number;ground:Ground};
const flat:Ground=()=>0;
/** Integrated smooth speed ramp, with continuous acceleration at both ends. */
function travel(plan:Pick<LocomotionPlan,'duration'|'ramp'|'speed'>,t:number) {
  const {duration:d,ramp:r,speed:v}=plan,u=clamp(t,0,d);
  const integral=(s:number)=>r*(s**3-.5*s**4);
  if(u<r)return v*integral(u/r);
  if(u>d-r)return v*(d-r-integral((d-u)/r));
  return v*(u-r/2);
}
export function pathAt(plan:LocomotionPlan,distance:number) {
  const s=clamp(distance,0,plan.distance),k=plan.turn/(plan.distance||1),a=plan.yaw;
  const dx=Math.abs(k)<1e-7?Math.sin(a)*s:(Math.cos(a)-Math.cos(a+k*s))/k;
  const dz=Math.abs(k)<1e-7?Math.cos(a)*s:(Math.sin(a+k*s)-Math.sin(a))/k;
  return {position:[plan.origin[0]+dx,plan.origin[1],plan.origin[2]+dz] as Vec3,yaw:a+k*s};
}
export function createLocomotion(rig:Rig,options:WalkOptions):LocomotionPlan {
  const g=GAITS[options.gait];if(!g)throw new Error('Unknown gait');
  const {duration,turn=0,origin=[0,0,0],yaw=0,ground=flat}=options;
  const speed=options.speed??g.speed*rig.proportions.height/3.6;
  finite([duration,speed,turn,...origin,yaw],'Locomotion');
  if(duration<1||speed<=0)throw new Error('Locomotion duration >= 1 and speed > 0 required');
  if(Math.abs(turn)>Math.PI)throw new Error('Split turns larger than pi into separate plans');
  const ramp=Math.min(.7,duration*.25),distance=speed*(duration-ramp),leg=rig.proportions.upperLeg+rig.proportions.lowerLeg;
  const n=Math.max(2,Math.ceil(distance/(leg*g.stride)/2)*2),stepDistance=distance/n;
  const plan:LocomotionPlan={duration,speed,ramp,distance,stepDistance,gait:options.gait,steps:[],initial:{} as Record<Side,Contact>,origin,yaw,turn,ground};
  const at=(q:number,side:Side,id:string):Contact=>{
    const p=pathAt(plan,q*stepDistance),s=side==='L'?1:-1,w=rig.proportions.hipWidth*.57;
    const x=p.position[0]+Math.cos(p.yaw)*s*w,z=p.position[2]-Math.sin(p.yaw)*s*w;
    const y=ground(x,z)+origin[1];finite([y],'Ground');
    return {position:[x,y,z],yaw:p.yaw,planted:true,id};
  };
  const timeAt=(q:number)=>{let lo=0,hi=duration;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(travel(plan,m)<q*stepDistance)lo=m;else hi=m;}return (lo+hi)/2;};
  plan.initial={L:at(0,'L','L-rest'),R:at(0,'R','R-rest')};
  const previous={...plan.initial};
  for(let i=0;i<=n;i++){
    const side:Side=i%2===0?'L':'R',landQ=Math.min(n,i+.5),liftQ=Math.max(0,landQ-g.swing);
    const to=at(Math.min(n,i+1),side,`${side}-${i}`);
    const prior=plan.steps.filter(s=>s.side===side).at(-1);
    const lift=Math.max(prior?.land??0,timeAt(liftQ)),land=timeAt(landQ);
    plan.steps.push({side,lift,land,from:previous[side],to});previous[side]=to;
  }
  return plan;
}
export function footAt(plan:LocomotionPlan,side:Side,time:number,legLength:number):Contact {
  let result=plan.initial[side];
  for(const step of plan.steps){
    if(step.side!==side)continue;
    if(time<step.lift)break;
    if(time>=step.land){result=step.to;continue;}
    const u=clamp((time-step.lift)/(step.land-step.lift),0,1),k=ease(u);
    const pos=mixVector(step.from.position,step.to.position,k),supportHeight=pos[1];
    // Zero vertical velocity at contact; early clearance before moving across a riser.
    pos[1]+=Math.sin(Math.PI*u)**2*(legLength*GAITS[plan.gait].lift+Math.abs(step.to.position[1]-step.from.position[1]));
    return {position:pos,supportHeight,yaw:step.from.yaw+(step.to.yaw-step.from.yaw)*k,planted:false,id:step.to.id};
  }
  return {...result,position:[...result.position]};
}
/** Feet own the lower-body joints. Upper-body acting can be composed afterward. */
export function evaluateLocomotion(rig:Rig,plan:LocomotionPlan,frame:number,fps:number):MotionSample {
  const t=clamp(seconds(frame,fps),0,plan.duration),p=rig.proportions,g=GAITS[plan.gait],L=p.upperLeg+p.lowerLeg;
  const distance=travel(plan,t),phase=distance/plan.stepDistance*Math.PI;
  const active=ease(t/plan.ramp)*ease((plan.duration-t)/plan.ramp);
  const path=pathAt(plan,distance),contacts={L:footAt(plan,'L',t,L),R:footAt(plan,'R',t,L)};
  // Use contact surface heights, not the discontinuous height directly under the root.
  const height=((contacts.L.supportHeight??contacts.L.position[1])+(contacts.R.supportHeight??contacts.R.position[1]))/2;
  const transform={position:[path.position[0],height,path.position[2]] as Vec3,rotation:[0,path.yaw,0] as Vec3};
  const matrix=transformMatrix(transform);
  const local={L:worldToLocal(matrix,contacts.L.position),R:worldToLocal(matrix,contacts.R.position)};
  const roll=Math.sin(phase)*.025*active,twist=Math.sin(phase)*.065*active;
  const rootY=-L*.13 + Math.cos(phase*2)*L*.014*active;
  let pose:Pose={rootOffset:[0,rootY,0],rotations:{
    pelvis:[0,twist,roll],spine:[g.lean*active,-twist*.6,-roll*.6],chest:[0,-twist*.4,0],
    head:[-g.lean*.45*active,0,0],
    shoulderL:[Math.sin(phase)*g.arm*active,0,.11],shoulderR:[-Math.sin(phase)*g.arm*active,0,-.11],
    elbowL:[-g.elbow-.08*Math.sin(phase-.4)*active,0,0],elbowR:[-g.elbow+.08*Math.sin(phase-.4)*active,0,0],
  }};
  for(const side of ['L','R'] as const)pose=solveLeg(rig,pose,side,local[side],contacts[side].yaw-path.yaw).pose;
  return {pose,transform,contacts,label:plan.gait};
}

import {Vector3} from 'three';
import {evaluateRig,finite,localToWorld,socketMatrix} from './rig';
import type {JointName,Rig,Vec3} from './rig';
import {quaternion} from './motionCore';
import type {MotionSample} from './motionCore';
import type {Ground} from './locomotion';
export type MotionIssue={code:'joint-limit'|'limb-length'|'joint-velocity'|'pose-discontinuity'|'foot-slide'|'ground-penetration'|'contact-residual'|'root-displacement'|'attachment'|'arm-swing';joint?:JointName;value:number};
export type InspectionOptions={previous?:MotionSample;dt?:number;ground?:Ground;maxAngularSpeed?:number;maxRootSpeed?:number;attachments?:{actual:Vec3;target:Vec3}[]};
const distance=(a:Vec3,b:Vec3)=>new Vector3(...a).distanceTo(new Vector3(...b));
/** Heuristics report anomalies; they never move geometry to conceal them. */
export function inspectMotion(rig:Rig,sample:MotionSample,options:InspectionOptions={}):MotionIssue[] {
  const {previous,dt=1/30,ground=()=>0,maxAngularSpeed=18,maxRootSpeed=8,attachments=[]}=options;
  finite([dt,maxAngularSpeed,maxRootSpeed],'Diagnostic thresholds');if(dt<=0)throw new Error('Diagnostic dt must be positive');
  const e=evaluateRig(rig,sample.pose,sample.transform),prev=previous?evaluateRig(rig,previous.pose,previous.transform):undefined;
  const issues:MotionIssue[]=[],scale=sample.transform.scale??1,unit=rig.proportions.height/3.6*scale;
  for(const j of rig.joints){
    const raw=sample.pose.rotations?.[j.name]??[0,0,0];
    for(let k=0;k<3;k++)if(raw[k]<j.min[k]-1e-6||raw[k]>j.max[k]+1e-6)issues.push({code:'joint-limit',joint:j.name,value:raw[k]});
    if(j.parent){
      const error=Math.abs(distance(e.positions[j.name],e.positions[j.parent])-Math.hypot(...j.offset)*scale);
      if(error>1e-6)issues.push({code:'limb-length',joint:j.name,value:error});
    }
    if(prev){
      const angle=quaternion(prev.rotations[j.name]).angleTo(quaternion(e.rotations[j.name]));
      if(angle/dt>maxAngularSpeed)issues.push({code:'joint-velocity',joint:j.name,value:angle/dt});
      const jump=distance(e.positions[j.name],prev.positions[j.name]);
      if(jump>unit*.3)issues.push({code:'pose-discontinuity',joint:j.name,value:jump});
      if(j.name.startsWith('shoulder')&&angle/dt>maxAngularSpeed*.9)issues.push({code:'arm-swing',joint:j.name,value:angle/dt});
    }
  }
  for(const side of ['L','R'] as const){
    const joint=`ankle${side}` as const,c=sample.contacts[side];
    const actual=new Vector3().setFromMatrixPosition(socketMatrix(rig,e,`foot${side}`)).toArray();
    const residual=distance(actual,c.position);
    if(residual>.02*unit)issues.push({code:'contact-residual',joint,value:residual});
    // Four conservative sole corners catch toe/heel penetration, not just ankle height.
    for(const x of [-.12,.12])for(const z of [-.12,.29]){
      const point=localToWorld(e.world[joint],[x*unit/scale,-rig.proportions.footHeight,z*unit/scale]);
      const depth=ground(point[0],point[2])-point[1];
      if(depth>.012*unit){issues.push({code:'ground-penetration',joint,value:depth});break;}
    }
    if(prev&&previous&&c.planted&&previous.contacts[side].planted&&c.id===previous.contacts[side].id){
      const before=new Vector3().setFromMatrixPosition(socketMatrix(rig,prev,`foot${side}`)).toArray();
      const speed=distance(before,actual)/dt;if(speed>.04*unit)issues.push({code:'foot-slide',joint,value:speed});
    }
  }
  if(prev){const speed=distance(e.positions.root,prev.positions.root)/dt;if(speed>maxRootSpeed*unit)issues.push({code:'root-displacement',value:speed});}
  for(const {actual,target} of attachments){const error=distance(actual,target);if(error>.02*unit)issues.push({code:'attachment',value:error});}
  for(const c of sample.supports??[]){
    const error=distance(e.positions[c.joint],c.target);if(error>.02*unit)issues.push({code:'contact-residual',joint:c.joint,value:error});
    const old=previous?.supports?.find(o=>o.joint===c.joint&&o.id===c.id);
    if(prev&&old?.planted&&c.planted){const speed=distance(prev.positions[c.joint],e.positions[c.joint])/dt;if(speed>.04*unit)issues.push({code:'foot-slide',joint:c.joint,value:speed});}
  }
  return issues;
}

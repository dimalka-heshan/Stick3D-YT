import {Matrix4,Quaternion,Vector3} from 'three';
import {clamp,evaluateRig,socketMatrix} from './rig';
import type {Pose,Rig,Vec3} from './rig';
import {solveTwoBone} from './ik';
import {angles,quaternion} from './motionCore';
import type {Side} from './motionCore';

/** Sole target in character space, before instance transform. +Z knee pole.
 * Flat sole orientation is stabilized against the solved parent, never teleported. */
export function solveLeg(rig:Rig,pose:Pose,side:Side,sole:Vec3,yaw=0,orientation:Vec3=[0,yaw,0]) {
  let offset:Vec3=[0,rig.proportions.footHeight,0];
  let result=solveLegPass(rig,pose,side,sole,yaw,offset,orientation);
  // When ankle limits prevent a flat swing foot, solve the rotated sole offset.
  // Fixed iteration count keeps seeking/chunked rendering independent of history.
  for(let i=0;i<5;i++){
    const e=evaluateRig(rig,result.pose);
    offset=new Vector3(0,rig.proportions.footHeight,0).applyQuaternion(new Quaternion().setFromRotationMatrix(e.world[`ankle${side}`])).toArray();
    result=solveLegPass(rig,pose,side,sole,yaw,offset,orientation);
  }
  return result;
}
function solveLegPass(rig:Rig,pose:Pose,side:Side,sole:Vec3,yaw:number,offset:Vec3,orientation:Vec3) {
  const e=evaluateRig(rig,pose),p=rig.proportions,hip=`hip${side}` as const;
  const start=e.positions[hip],target=sole.map((v,i)=>v+offset[i]) as Vec3;
  const pole=new Vector3(0,0,1).applyQuaternion(quaternion(orientation)).add(new Vector3(...start)).toArray();
  const solution=solveTwoBone(start,target,pole,p.upperLeg,p.lowerLeg);
  const upper=new Vector3(...solution.joint).sub(new Vector3(...start)).normalize();
  const lower=new Vector3(...solution.end).sub(new Vector3(...solution.joint)).normalize();
  const x=new Vector3().crossVectors(upper,lower).normalize(),y=upper.clone().negate(),z=new Vector3().crossVectors(x,y).normalize();
  const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
  q.premultiply(new Quaternion().setFromRotationMatrix(e.world.pelvis).invert());
  let result:Pose={...pose,rotations:{...pose.rotations,[hip]:angles(q),[`knee${side}`]:[Math.acos(clamp(upper.dot(lower),-1,1)),0,0]}};
  const solved=evaluateRig(rig,result),parent=new Quaternion().setFromRotationMatrix(solved.world[`knee${side}`]);
  result={...result,rotations:{...result.rotations,[`ankle${side}`]:angles(parent.invert().multiply(quaternion(orientation)))}};
  const final=evaluateRig(rig,result),achieved=new Vector3().setFromMatrixPosition(socketMatrix(rig,final,`foot${side}`));
  return {pose:{...result,rotations:final.rotations},achieved:achieved.toArray() as Vec3,error:achieved.distanceTo(new Vector3(...sole)),clamped:solution.clamped};
}

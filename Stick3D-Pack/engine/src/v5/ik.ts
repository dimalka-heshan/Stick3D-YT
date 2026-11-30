import {Euler, Matrix4, Quaternion, Vector3} from 'three';
import {clamp, evaluateRig, finite} from './rig';
import type {Pose, Rig, Vec3} from './rig';

/** Pure analytic IK. Targets are clamped, never met by stretching the bones. */
export function solveTwoBone(start: Vec3, target: Vec3, pole: Vec3, upper: number, lower: number) {
  finite([...start,...target,...pole,upper,lower],'IK');
  if(upper <= 0 || lower <= 0) throw new Error('IK lengths must be positive');
  const a=new Vector3(...start), direction=new Vector3(...target).sub(a);
  const requested=direction.length(); if(requested<1e-10) direction.set(0,-1,0); else direction.divideScalar(requested);
  const epsilon=Math.min(upper,lower)*1e-7;
  const distance=clamp(requested,Math.abs(upper-lower)+epsilon,upper+lower-epsilon);
  const bend=new Vector3(...pole).sub(a); bend.addScaledVector(direction,-bend.dot(direction));
  if(bend.lengthSq()<1e-12){bend.set(Math.abs(direction.x)<0.8 ? 1 : 0,Math.abs(direction.x)<0.8 ? 0 : 1,0);bend.addScaledVector(direction,-bend.dot(direction));}
  bend.normalize();
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
  const height=Math.sqrt(Math.max(0,upper*upper-along*along));
  const joint=a.clone().addScaledVector(direction,along).addScaledVector(bend,height);
  const end=a.clone().addScaledVector(direction,distance);
  return {joint:joint.toArray() as Vec3,end:end.toArray() as Vec3,clamped:Math.abs(distance-requested)>epsilon*0.5};
}

/** Target/pole in character coordinates before the instance's world transform. */
export function solveArm(rig: Rig, pose: Pose, side: 'L'|'R', target: Vec3, pole: Vec3) {
  const e=evaluateRig(rig,pose), shoulder=`shoulder${side}` as const;
  const start=e.positions[shoulder];
  const solution=solveTwoBone(start,target,pole,rig.proportions.upperArm,rig.proportions.forearm);
  const a=new Vector3(...start), b=new Vector3(...solution.joint), c=new Vector3(...solution.end);
  const upper=b.clone().sub(a).normalize(), lower=c.clone().sub(b).normalize();
  // Local -Y is the bone axis, local -X is the elbow's flexion axis.
  const x=new Vector3().crossVectors(lower,upper).normalize(), y=upper.clone().negate(), z=new Vector3().crossVectors(x,y).normalize();
  const desired=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
  const parent=new Quaternion().setFromRotationMatrix(e.world.chest);
  desired.premultiply(parent.invert());
  const angles=new Euler().setFromQuaternion(desired,'XYZ');
  const result: Pose={...pose,rotations:{...pose.rotations,[shoulder]:[angles.x,angles.y,angles.z],
    [`elbow${side}`]:[-Math.acos(clamp(upper.dot(lower),-1,1)),0,0]}};
  const achieved=evaluateRig(rig,result).positions[`wrist${side}`];
  return {pose:result,achieved,error:new Vector3(...target).distanceTo(new Vector3(...achieved)),clamped:solution.clamped};
}

import {clamp, finite, evaluateRig} from './rig';
import type {JointName, Pose, Vec3, Rig} from './rig';
import {solveArm} from './ik';

export const POSES = {
  rest:{rotations:{shoulderL:[0,0,0.15],shoulderR:[0,0,-0.15]}} as Pose,
  wave:{rotations:{shoulderL:[0,0,0.15],shoulderR:[-0.15,0,-2.35],elbowR:[-1.1,0,0],head:[0,-0.12,-0.08]}} as Pose,
  reach:{rotations:{shoulderL:[-0.2,0,0.2],elbowL:[-1.2,0,0],shoulderR:[-1.1,0,-0.3],elbowR:[-0.6,0,0],head:[0,0.2,0]}} as Pose,
  crouch:{rootOffset:[0,-0.18,0],rotations:{hipL:[-0.56,0,0],hipR:[-0.56,0,0],kneeL:[1.12,0,0],kneeR:[1.12,0,0],ankleL:[-0.56,0,0],ankleR:[-0.56,0,0],shoulderL:[-0.3,0,0.4],shoulderR:[-0.5,0,-0.6],elbowL:[-0.9,0,0],elbowR:[-1.2,0,0]}} as Pose,
} satisfies Record<string,Pose>;
export function blendPoses(a: Pose,b: Pose,amount: number): Pose {
  finite([amount],'Blend');const u=clamp(amount,0,1);
  if(u===0) return structuredClone(a);if(u===1) return structuredClone(b);
  const mix=(x: Vec3=[0,0,0],y: Vec3=[0,0,0]): Vec3=>x.map((v,i)=>v+(y[i]-v)*u) as Vec3;
  const rotations: Pose['rotations']={};
  for(const name of new Set([...Object.keys(a.rotations??{}),...Object.keys(b.rotations??{})]) as Set<JointName>) rotations[name]=mix(a.rotations?.[name],b.rotations?.[name]);
  return {rotations,rootOffset:mix(a.rootOffset,b.rootOffset)};
}
export const smooth = (x: number) => {const u=clamp(x,0,1);return u*u*(3-2*u);};
export function evaluateDemo(frame: number,fps: number) {
  finite([frame,fps],'Timeline');if(fps<=0) throw new Error('FPS must be positive');
  const seconds=frame/fps;
  let pose=blendPoses(POSES.rest,POSES.wave,smooth(seconds/0.7));
  let label='HELLO / FRONT';
  if(seconds>=2){pose=blendPoses(POSES.wave,POSES.reach,smooth((seconds-2)/0.8));label='REACH / PROFILE';}
  if(seconds>=4){pose=blendPoses(POSES.reach,POSES.crouch,smooth((seconds-4)/0.8));label='WEIGHT / THREE-QUARTER';}
  if(seconds>=6){pose=blendPoses(POSES.crouch,POSES.rest,smooth((seconds-6)/0.9));label='STICK3D / IN DEPTH';}
  const wave=seconds<2 ? smooth(seconds/0.7) : 1-smooth((seconds-2)/0.8);
  pose.rotations={...pose.rotations,wristR:[0,0,Math.sin(seconds*8)*0.25*wave],neck:[Math.sin(seconds*2.2)*0.025,0,0]};
  const yaw=seconds<2 ? 0 : seconds<4 ? Math.PI/2*smooth((seconds-2)/0.8) : seconds<6 ? Math.PI/2-Math.PI/4*smooth((seconds-4)/0.8) : Math.PI/4*(1-smooth((seconds-6)/1.2));
  return {seconds,pose,label,yaw,expression:seconds<2?'happy':seconds<4?'focused':seconds<6?'surprised':'happy'} as const;
}

/** Demo-specific ground contact and blended arm IK, kept pure for frame-order tests. */
export function evaluateCharacterDemo(rig: Rig,frame: number,fps: number){
  const state=evaluateDemo(frame,fps), t=state.seconds;
  let pose=state.pose;
  const weight=smooth((t-2.5)/0.5)*(1-smooth((t-3.5)/0.5));
  if(weight>0){
    const u=rig.proportions.height/3.6;
    const solved=solveArm(rig,pose,'R',[-0.62*u,2.05*u,0.8*u],[-1.2*u,1.3*u,0.4*u]);
    pose=blendPoses(pose,solved.pose,weight);
  }
  const e=evaluateRig(rig,pose);
  const lowest=Math.min(e.positions.ankleL[1],e.positions.ankleR[1])-rig.proportions.footHeight;
  pose={...pose,rootOffset:[0,(pose.rootOffset?.[1]??0)-lowest,0]};
  return {...state,pose};
}

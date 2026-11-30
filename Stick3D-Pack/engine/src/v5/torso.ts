import {CatmullRomCurve3, LatheGeometry, Matrix4, Vector2, Vector3} from 'three';
import {clamp,evaluateRig} from './rig';
import type {Rig,Evaluation} from './rig';

/** A single closed bean surface, linearly skinned to pelvis/spine/chest. */
export function createTorso(rig: Rig){
 const p=rig.proportions;
 const curve=new CatmullRomCurve3([[0,-0.04],[0.3,0.03],[0.44,0.22],[0.48,0.5],[0.44,0.78],[0.3,0.94],[0,1.03]].map(([r,y])=>new Vector3(r*p.shoulderWidth,y*p.torso,0)));
 const geometry=new LatheGeometry(curve.getPoints(32).map(v=>new Vector2(Math.max(0,v.x),v.y)),32);
 const bind=evaluateRig(rig),positions=geometry.attributes.position;
 const rest=new Float32Array(positions.count*3);
 for(let i=0;i<positions.count;i++){rest[i*3]=positions.getX(i);rest[i*3+1]=positions.getY(i)+bind.positions.pelvis[1];rest[i*3+2]=positions.getZ(i)*0.7;}
 const inverse=Object.fromEntries(['pelvis','spine','chest'].map(j=>[j,bind.world[j as 'pelvis'].clone().invert()]));
 return {geometry,rest,inverse,levels:[bind.positions.pelvis[1],bind.positions.spine[1],bind.positions.chest[1]]};
}
export function deformTorso(torso: ReturnType<typeof createTorso>,evaluation: Evaluation){
 const {geometry,rest,inverse,levels}=torso;
 const matrices=['pelvis','spine','chest'].map(j=>new Matrix4().multiplyMatrices(evaluation.world[j as 'pelvis'],inverse[j]));
 const v=new Vector3(),a=new Vector3(),b=new Vector3();
 for(let i=0;i<rest.length/3;i++){
  v.fromArray(rest,i*3);const segment=v.y<=levels[1]?0:1;
  const weight=clamp((v.y-levels[segment])/(levels[segment+1]-levels[segment]),0,1);
  a.copy(v).applyMatrix4(matrices[segment]);b.copy(v).applyMatrix4(matrices[segment+1]);a.lerp(b,weight);
  geometry.attributes.position.setXYZ(i,a.x,a.y,a.z);
 }
 geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {Vector3, Quaternion, Euler, Matrix4} = require('three');
const {createRig, evaluateRig, socketMatrix, localToWorld, worldToLocal} = require('../.test-build/rig.js');
const {solveTwoBone, solveArm} = require('../.test-build/ik.js');
const {evaluateDemo, evaluateCharacterDemo, blendPoses, POSES} = require('../.test-build/animation.js');
const {createTorso,deformTorso}=require('../.test-build/torso.js');
const near = (a,b,e=1e-8) => assert.ok(Math.abs(a-b)<e, `${a} != ${b}`);
const vec = (a,b) => a.forEach((v,i)=>near(v,b[i]));
const position = m => new Vector3().setFromMatrixPosition(m).toArray();

test('hierarchy has one root and every joint connects to an earlier parent',()=>{
  const rig=createRig(); const seen=new Set();
  for(const j of rig.joints){ if(j.parent) assert.ok(seen.has(j.parent)); seen.add(j.name); }
  assert.equal(rig.joints.filter(j=>!j.parent).length,1);
  for(const n of ['head','neck','spine','shoulderL','elbowR','wristL','hipR','kneeL','ankleR']) assert.ok(seen.has(n));
});
test('neutral sole is grounded and head top matches configured height',()=>{
  for(const height of [1.8,3.6,5]){const r=createRig({height});const e=evaluateRig(r);near(e.positions.ankleL[1],r.proportions.footHeight);near(e.positions.head[1]+r.proportions.headRadius,height);}
});
test('FK inherits parent rotation without stretching a single bone',()=>{
  const r=createRig(); const e=evaluateRig(r,{rotations:{chest:[0,0,0.4],shoulderL:[-0.7,0,0.9],elbowL:[-1.3,0,0]}});
  for(const j of r.joints) if(j.parent) near(new Vector3(...e.positions[j.name]).distanceTo(new Vector3(...e.positions[j.parent])),Math.hypot(...j.offset));
  assert.notDeepEqual(e.positions.wristL,evaluateRig(r).positions.wristL);
});
test('world transform and socket inherit translation, yaw and uniform scale exactly once',()=>{
  const r=createRig();const e=evaluateRig(r,{}, {position:[10,2,-4],rotation:[0,Math.PI/2,0],scale:2});
  const base=evaluateRig(r); const [x,y,z]=base.positions.wristL;
  vec(e.positions.wristL,[10+2*z,2+2*y,-4-2*x]);
  vec(position(socketMatrix(r,e,'handL')),e.positions.wristL);
  const p=[0.2,0.4,0.6];vec(worldToLocal(e.world.chest,localToWorld(e.world.chest,p)),p);
});
test('socket offsets rotate with wrist and reject missing sockets',()=>{
  const r=createRig(); const e=evaluateRig(r,{rotations:{wristL:[0,0,Math.PI/2]}});
  const p=position(socketMatrix(r,e,{joint:'wristL',offset:[0.2,0,0]}));
  vec(p,[e.positions.wristL[0],e.positions.wristL[1]+0.2,e.positions.wristL[2]]);
  assert.throws(()=>socketMatrix(r,e,'missing'));
});
test('constraints prevent elbow hyperextension and invalid input fails explicitly',()=>{
  const r=createRig();const e=evaluateRig(r,{rotations:{elbowL:[5,1,1]}});
  vec(e.rotations.elbowL,[0,0,0]);
  assert.throws(()=>createRig({height:0}));assert.throws(()=>createRig({upperArm:-1}));
  assert.throws(()=>evaluateRig(r,{}, {scale:0}));
  assert.throws(()=>evaluateRig(r,{rotations:{head:[NaN,0,0]}}));
});
test('two bone IK reaches targets and preserves lengths at singular/unreachable targets',()=>{
  for(const target of [[1,1,0],[0,0,0],[10,0,0],[0,2,0]]){
    const q=solveTwoBone([0,0,0],target,[0,1,0],1,1);
    near(Math.hypot(...q.joint),1);near(new Vector3(...q.joint).distanceTo(new Vector3(...q.end)),1);
    assert.ok([...q.joint,...q.end].every(Number.isFinite));
  }
  vec(solveTwoBone([0,0,0],[1,1,0],[0,0,1],1,1).end,[1,1,0]);
  assert.throws(()=>solveTwoBone([0,0,0],[1,0,0],[0,1,0],0,1));
});
test('arm IK operates under a rotated torso and reports constrained residual',()=>{
 const r=createRig();const pose={rotations:{chest:[0,0.3,0.1]}};
 const target=[0.8,2.25,0.55];const solved=solveArm(r,pose,'L',target,[1,1,1]);
 const e=evaluateRig(r,solved.pose);vec(e.positions.wristL,solved.achieved);near(solved.error,new Vector3(...target).distanceTo(new Vector3(...solved.achieved)));
 assert.ok(solved.error<0.02,`residual ${solved.error}`);
});
test('pose blending has exact endpoints without mutating presets',()=>{
 const before=JSON.stringify(POSES);assert.deepEqual(blendPoses(POSES.rest,POSES.wave,0),POSES.rest);assert.deepEqual(blendPoses(POSES.rest,POSES.wave,1),POSES.wave);assert.equal(JSON.stringify(POSES),before);
});
test('timeline is random-access deterministic and equivalent at 30/60 fps',()=>{
 for(const f of [0,15,65,120,180,239]){const a=evaluateDemo(f,30);evaluateDemo(200,30);evaluateDemo(0,30);assert.deepEqual(evaluateDemo(f,30),a);assert.deepEqual(evaluateDemo(f*2,60),a);}
 assert.throws(()=>evaluateDemo(0,0));assert.throws(()=>evaluateDemo(NaN,30));
});
test('demo transitions keep feet grounded and hands continuous, including entering/leaving IK',()=>{
 const r=createRig();let previous;
 for(let f=0;f<480;f++){
  const state=evaluateCharacterDemo(r,f,60), e=evaluateRig(r,state.pose);
  near(Math.min(e.positions.ankleL[1],e.positions.ankleR[1])-r.proportions.footHeight,0);
  if(previous) for(const name of ['wristL','wristR','head']) assert.ok(new Vector3(...e.positions[name]).distanceTo(new Vector3(...previous.positions[name]))<0.09,`jump at ${f} ${name}`);
  previous=e;
  if(f%2===0) assert.deepEqual(state,evaluateCharacterDemo(r,f/2,30));
 }
});
test('single torso skin follows instance transform and can seek back without cumulative deformation',()=>{
 const r=createRig(),skin=createTorso(r);
 const original=Array.from(deformTorso(skin,evaluateRig(r)).attributes.position.array);
 const moved=deformTorso(skin,evaluateRig(r,{}, {position:[5,2,-3],scale:2})).attributes.position;
 for(let i=0;i<moved.count;i++){near(moved.getX(i),original[i*3]*2+5,1e-5);near(moved.getY(i),original[i*3+1]*2+2,1e-5);near(moved.getZ(i),original[i*3+2]*2-3,1e-5);}
 deformTorso(skin,evaluateRig(r,{rotations:{spine:[0.3,0,0.3]}}));
 assert.ok(Array.from(skin.geometry.attributes.normal.array).every(Number.isFinite));
 assert.deepEqual(Array.from(deformTorso(skin,evaluateRig(r)).attributes.position.array),original);
 skin.geometry.dispose();
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Vector3,Quaternion,Euler}=require('three');
const {createRig,evaluateRig,socketMatrix}=require('../.test-build/rig');
const core=()=>require('../.test-build/motionCore');
const leg=()=>require('../.test-build/legIK');
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
test('motion core crosses the quaternion wrap by the short arc',()=>{
 const {interpolatePose}=core();
 const p=interpolatePose({rotations:{root:[0,179*Math.PI/180,0]}},{rotations:{root:[0,-179*Math.PI/180,0]}},.5);
 const v=new Vector3(0,0,1).applyEuler(new Euler(...p.rotations.root));
 near(v.z,-1);
});
test('masked layers preserve legs, add reference deltas and reject ambiguous ownership',()=>{
 const {mixLayers}=core(),rig=createRig(),base={rotations:{kneeL:[.4,0,0],head:[.1,0,0]}};
 const l={id:'nod',pose:{rotations:{head:[.3,0,0],kneeL:[2,0,0]}},mask:['head'],weight:1,mode:'additive',reference:{rotations:{head:[.1,0,0]}}};
 const out=mixLayers(rig,base,[l]); near(out.rotations.head[0],.3);near(out.rotations.kneeL[0],.4);
 assert.throws(()=>mixLayers(rig,base,[{...l,mode:'override'},{...l,id:'other',mode:'override'}]),/ownership/);
 assert.throws(()=>mixLayers(rig,base,[{...l,weight:NaN}]),/finite/);
});
test('curves and timed transitions have exact endpoints and reject invalid keys',()=>{
 const {curve,transitionPose}=core();
 near(curve([{time:0,value:0},{time:1,value:2}],.5),1);
 near(curve([{time:0,value:0},{time:1,value:2}],0),0);
 assert.throws(()=>curve([{time:1,value:0},{time:0,value:1}],.5),/increasing/);
 const a={rootOffset:[0,0,0]},b={rootOffset:[0,1,0]};
 near(transitionPose(a,b,1,1,1).rootOffset[1],0);near(transitionPose(a,b,2,1,1).rootOffset[1],1);
});
test('leg IK places a flat sole under a rotated pelvis without changing lengths',()=>{
 const rig=createRig(),pose={rootOffset:[0,-.17,0],rotations:{pelvis:[.03,.06,.025]}};
 const target=[rig.proportions.hipWidth/2,0,.19];
 const out=leg().solveLeg(rig,pose,'L',target,0);
 assert.ok(out.error<1e-5,`${out.error}`);
 const e=evaluateRig(rig,out.pose),sole=new Vector3().setFromMatrixPosition(socketMatrix(rig,e,'footL'));
 near(sole.distanceTo(new Vector3(...target)),0,1e-5);
 near(new Vector3(...e.positions.hipL).distanceTo(new Vector3(...e.positions.kneeL)),rig.proportions.upperLeg);
 near(new Vector3(0,1,0).transformDirection(e.world.ankleL).y,1,1e-5);
});
test('locomotion locks stance feet in world space for every cast and gait',()=>{
 const {createLocomotion,evaluateLocomotion}=require('../.test-build/locomotion');
 const {CHARACTERS}=require('../.test-build/characterPresets');
 for(const cast of Object.values(CHARACTERS))for(const gait of ['walk','fastWalk','run','sprint']){
  const rig=createRig(cast.proportions),plan=createLocomotion(rig,{gait,duration:4,turn:.3});
  let prev;
  for(let f=0;f<=240;f++){
   const s=evaluateLocomotion(rig,plan,f,60),e=evaluateRig(rig,s.pose,s.transform);
   for(const side of ['L','R']){
    const actual=new Vector3().setFromMatrixPosition(socketMatrix(rig,e,'foot'+side));
    const target=s.contacts[side];
    assert.ok(actual.distanceTo(new Vector3(...target.position))<.015,`${gait} ${f} ${side}: ${actual.toArray()} target ${target.position}`);
    assert.ok(actual.y>-.006,`${gait} foot penetration`);
    if(prev&&target.planted&&prev[side].id===target.id&&prev[side].planted)near(actual.distanceTo(new Vector3(...prev[side].position)),0,.015);
   }
   prev=s.contacts;
  }
  assert.deepEqual(evaluateLocomotion(rig,plan,90,30),evaluateLocomotion(rig,plan,180,60));
 }
});
test('locomotion root speed, stops, malformed plans and random seeking are explicit',()=>{
 const {createLocomotion,evaluateLocomotion}=require('../.test-build/locomotion'),rig=createRig();
 const plan=createLocomotion(rig,{speed:1.2,duration:5,gait:'walk'});
 const a=evaluateLocomotion(rig,plan,60,30),b=evaluateLocomotion(rig,plan,63,30);
 near((b.transform.position[2]-a.transform.position[2])/.1,1.2,1e-5);
 const end=evaluateLocomotion(rig,plan,150,30);assert.deepEqual(end,evaluateLocomotion(rig,plan,180,30));
 evaluateLocomotion(rig,plan,3,30);assert.deepEqual(a,evaluateLocomotion(rig,plan,60,30));
 assert.throws(()=>createLocomotion(rig,{duration:0,gait:'walk'}));
 assert.throws(()=>createLocomotion(rig,{speed:-1,duration:4,gait:'walk'}));
});
test('idle, crouch, seated transition and jump keep contact and have continuous motion',()=>{
 const {evaluateMotion}=require('../.test-build/motions'),rig=createRig();
 for(const motion of ['idle','crouch','sit','stand','jump']){
  let previous;
  for(let f=0;f<=240;f++){
   const s=evaluateMotion(rig,motion,f,60),e=evaluateRig(rig,s.pose,s.transform);
   for(const side of ['L','R']){
    const sole=new Vector3().setFromMatrixPosition(socketMatrix(rig,e,'foot'+side));
    assert.ok(sole.y>-.008,`${motion} ${f} sole ${sole.y}`);
    if(s.contacts[side].planted)assert.ok(sole.distanceTo(new Vector3(...s.contacts[side].position))<.012,`${motion} ${f} contact`);
   }
   if(previous)for(const j of rig.joints)assert.ok(new Vector3(...e.positions[j.name]).distanceTo(new Vector3(...previous.positions[j.name]))<.15,`${motion} ${f} discontinuity ${j.name}`);
   previous=e;
  }
 }
});
test('acting is masked, deterministic and includes all requested gestures',()=>{
 const {GESTURES,evaluateActing}=require('../.test-build/acting'),rig=createRig();
 for(const id of ['talking','pointing','waving','looking','thinking','surprise','fear','anger','happiness','sadness','confusion','exhaustion','celebrating','explaining','listening','reaction','idle'])assert.ok(GESTURES[id],id);
 for(const id of Object.keys(GESTURES)){
  const a=evaluateActing(id,60,30);assert.deepEqual(a,evaluateActing(id,120,60));
  const pose=core().mixLayers(rig,{rotations:{kneeL:[.5,0,0]}},a.layers);near(pose.rotations.kneeL[0],.5);
  assert.ok(a.expression.blink>=0&&a.expression.blink<=1);
 }
});
test('attachment ownership changes preserve world transforms under yaw and scale',()=>{
 const {createAttachmentTrack,evaluateAttachment}=require('../.test-build/interactions');
 const {transformMatrix}=require('../.test-build/rig');
 const rig=createRig(),actors={a:{rig,sample:t=>({pose:{rotations:{shoulderL:[-.2*t,0,.2]}},transform:{position:[t,0,0],rotation:[0,.5,0],scale:1.2}})}},initial=transformMatrix({position:[0,1,1],rotation:[.2,0,0]});
 const track=createAttachmentTrack(initial,[{time:1,owner:{actor:'a',socket:'handL'}},{time:2}],actors);
 const before=evaluateAttachment(track,1-1e-7),after=evaluateAttachment(track,1);
 before.elements.forEach((n,i)=>near(n,after.elements[i]));
 const release=evaluateAttachment(track,2);assert.deepEqual(release.elements,evaluateAttachment(track,3).elements);
 const almost=evaluateAttachment(track,2-1e-7);almost.elements.forEach((n,i)=>near(n,release.elements[i]));
 assert.throws(()=>createAttachmentTrack(initial,[{time:2},{time:1}],actors),/increasing/);
});
test('interaction grips stay coincident and unreachable reaches report residuals',()=>{
 const {evaluateInteraction,reachHand,INTERACTIONS}=require('../.test-build/interactions'),rig=createRig();
 assert.ok(INTERACTIONS.includes('pickup')&&INTERACTIONS.includes('door')&&INTERACTIONS.includes('phone'));
 for(const id of INTERACTIONS)for(let f=0;f<240;f+=3){
  const s=evaluateInteraction(rig,id,f,60);
  for(const c of s.handContacts)if(c.weight===1)assert.ok(c.error<.025,`${id} ${f} ${c.side}: ${c.error}`);
  assert.deepEqual(s,evaluateInteraction(rig,id,f*2,120));
 }
 const result=reachHand(rig,{}, {},'R',[20,20,20],1);assert.ok(result.error>20);
});
test('anomaly checks catch limit, slide, ground, velocity, displacement and attachment faults',()=>{
 const {inspectMotion}=require('../.test-build/motionDiagnostics');
 const {evaluateMotion}=require('../.test-build/motions'),rig=createRig();
 const a=evaluateMotion(rig,'idle',0,30),bad=structuredClone(a);
 bad.pose.rotations.kneeL=[-2,0,0];bad.transform.position=[1,-.4,0];bad.pose.rotations.shoulderR=[2.8,0,0];
 const issues=inspectMotion(rig,bad,{previous:a,dt:1/30,attachments:[{actual:[0,0,0],target:[1,0,0]}]});
 for(const code of ['joint-limit','foot-slide','ground-penetration','joint-velocity','root-displacement','attachment'])assert.ok(issues.some(i=>i.code===code),code);
});
test('gait stance contacts and start-stop boundaries pass temporal diagnostics',()=>{
 const {inspectMotion}=require('../.test-build/motionDiagnostics');
 const {createLocomotion,evaluateLocomotion}=require('../.test-build/locomotion'),rig=createRig();
 const plan=createLocomotion(rig,{gait:'walk',duration:4,turn:.5});let previous;
 for(let f=0;f<=240;f++){
  const s=evaluateLocomotion(rig,plan,f,60);
  const issues=inspectMotion(rig,s,{previous,dt:1/60});
  assert.deepEqual(issues,[],`frame ${f}: ${JSON.stringify(issues)}`);previous=s;
 }
});
test('crawl and authored ladder traversal do not penetrate ground or slide support feet',()=>{
 const {evaluateMotion}=require('../.test-build/motions'),{inspectMotion}=require('../.test-build/motionDiagnostics'),rig=createRig();
 for(const id of ['crawl','climb']){let previous;for(let f=0;f<240;f++){
  const s=evaluateMotion(rig,id,f,60),issues=inspectMotion(rig,s,{previous,dt:1/60});
  assert.deepEqual(issues,[],`${id} ${f} ${JSON.stringify(issues)}`);previous=s;
 }}
});
test('authored stairs respect tread contacts both uphill and downhill',()=>{
 const {createStairPlan,evaluateStairs}=require('../.test-build/stairs');
 const {inspectMotion}=require('../.test-build/motionDiagnostics'),rig=createRig();
 for(const direction of ['up','down']){
  const plan=createStairPlan(rig,{direction,count:4,duration:5});let previous;
  for(let f=0;f<300;f++){
   const s=evaluateStairs(rig,plan,f,60),issues=inspectMotion(rig,s,{previous,dt:1/60,ground:plan.ground});
   assert.deepEqual(issues,[],`${direction} ${f}: ${JSON.stringify(issues)}`);previous=s;
  }
 }
});
test('motion tracks blend root, poses and contacts at deterministic state boundaries',()=>{
 const {evaluateMotionTrack}=require('../.test-build/motionTimeline');
 const {evaluateMotion}=require('../.test-build/motions'),rig=createRig();
 const states=[{id:'idle',start:0,duration:2,sample:t=>evaluateMotion(rig,'idle',t,1)},
  {id:'crouch',start:2,duration:3,blendIn:.5,sample:t=>evaluateMotion(rig,'crouch',t+.5,1)}];
 const a=evaluateMotionTrack(rig,states,60,30),b=evaluateMotionTrack(rig,states,120,60);assert.deepEqual(a,b);
 const before=evaluateMotionTrack(rig,states,59.99999,30);near(before.pose.rootOffset[1],a.pose.rootOffset[1],1e-5);
 assert.throws(()=>evaluateMotionTrack(rig,[...states,{...states[1],id:'conflict'}],60,30),/overlap/);
});
test('head-only acting preserves gait arms and bounded easing never produces negative weights',()=>{
 const {evaluateActing}=require('../.test-build/acting'),{evaluatePairInteraction}=require('../.test-build/interactions'),rig=createRig();
 const a=evaluateActing('looking',30,30),out=core().mixLayers(rig,{rotations:{shoulderR:[.4,0,-.1]}},a.layers);
 near(out.rotations.shoulderR[0],.4);
 assert.doesNotThrow(()=>evaluatePairInteraction(rig,rig,'handshake',228,60));
 for(let i=0;i<10000;i++){const u=core().ease(i/9999);assert.ok(u>=0&&u<=1);}
});
test('interaction samples expose constrained wrist orientation and world-space pair feet',()=>{
 const {evaluateInteraction,evaluatePairInteraction}=require('../.test-build/interactions'),rig=createRig();
 const carry=evaluateInteraction(rig,'carry',60,30);
 const e=evaluateRig(rig,carry.pose,carry.transform);
 for(const j of rig.joints)assert.deepEqual(carry.pose.rotations[j.name]??[0,0,0],e.rotations[j.name]);
 assert.ok(carry.handContacts.every(c=>Number.isFinite(c.orientationError)));
 const pair=evaluatePairInteraction(rig,rig,'handshake',60,30);
 for(const actor of pair.actors)for(const side of ['L','R']){
  const foot=new Vector3().setFromMatrixPosition(socketMatrix(rig,evaluateRig(rig,actor.pose,actor.transform),'foot'+side));
  assert.ok(foot.distanceTo(new Vector3(...actor.contacts[side].position))<.001);
 }
});
test('door contact is on the projecting handle outside the leaf surface',()=>{
 const {evaluateInteraction}=require('../.test-build/interactions'),{localToWorld}=require('../.test-build/rig'),rig=createRig();
 const sample=evaluateInteraction(rig,'door',60,30),target=localToWorld(sample.object,[.7,1.6,-.24]);
 assert.ok(new Vector3(...sample.handContacts[0].target).distanceTo(new Vector3(...target))<1e-8);
});
test('door reach and release keep the wrist behind the leaf including partial contact',()=>{
 const {evaluateInteraction}=require('../.test-build/interactions'),{worldToLocal}=require('../.test-build/rig'),rig=createRig();
 for(let f=0;f<240;f++){
  const sample=evaluateInteraction(rig,'door',f,60),position=evaluateRig(rig,sample.pose,sample.transform).positions.wristR;
  const local=worldToLocal(sample.object,position);
  assert.ok(local[2]<=-.19,`frame ${f}: wrist within leaf clearance ${local[2]}`);
 }
});
test('pair interactions remain finite across the complete contact and release sequence',()=>{
 const {evaluatePairInteraction}=require('../.test-build/interactions'),{evaluateActing}=require('../.test-build/acting'),rig=createRig();
 for(const id of ['handshake','handoff'])for(let f=0;f<=240;f++){
  const pair=evaluatePairInteraction(rig,rig,id,f,60);
  assert.deepEqual(pair,evaluatePairInteraction(rig,rig,id,f/2,30));
  for(const actor of pair.actors){
   assert.ok(actor.contact.weight>=0&&actor.contact.weight<=1);
   if(actor.contact.weight===1)assert.ok(actor.contact.error<.025);
  }
 }
 assert.throws(()=>evaluateActing('talking',0,30,{start:NaN}),/finite/);
});


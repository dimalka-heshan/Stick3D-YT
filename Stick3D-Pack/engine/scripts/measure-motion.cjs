// Run after npm test has compiled the pure modules into .test-build.
const fs=require('node:fs');
const {Vector3}=require('three');
const {createRig,evaluateRig,socketMatrix}=require('../.test-build/rig');
const {createLocomotion,evaluateLocomotion}=require('../.test-build/locomotion');
const {evaluateMotion}=require('../.test-build/motions');
const {createStairPlan,evaluateStairs}=require('../.test-build/stairs');
const {inspectMotion}=require('../.test-build/motionDiagnostics');
const {CHARACTERS}=require('../.test-build/characterPresets');
const sequences=[];
function measure(name,rig,sample,frames,ground=()=>0){
 let previous,previousFeet,maxContactError=0,maxPlantedSpeed=0,maxSolePenetration=0;
 const issueCounts={};
 for(let f=0;f<frames;f++){
  const state=sample(f),e=evaluateRig(rig,state.pose,state.transform),feet={};
  for(const side of ['L','R']){
   const foot=new Vector3().setFromMatrixPosition(socketMatrix(rig,e,'foot'+side));feet[side]=foot;
   const contact=state.contacts[side];
   maxContactError=Math.max(maxContactError,foot.distanceTo(new Vector3(...contact.position)));
   maxSolePenetration=Math.max(maxSolePenetration,ground(foot.x,foot.z)-foot.y);
   if(previous&&contact.planted&&previous.contacts[side].planted&&contact.id===previous.contacts[side].id)
    maxPlantedSpeed=Math.max(maxPlantedSpeed,foot.distanceTo(previousFeet[side])*60);
  }
  for(const issue of inspectMotion(rig,state,{previous,dt:1/60,ground}))issueCounts[issue.code]=(issueCounts[issue.code]??0)+1;
  previous=state;previousFeet=feet;
 }
 sequences.push({name,frames,fps:60,maxContactError,maxPlantedSpeed,maxSolePenetration,issueCounts});
}
for(const [cast,preset] of Object.entries(CHARACTERS))for(const gait of ['walk','fastWalk','run','sprint']){
 const rig=createRig(preset.proportions),plan=createLocomotion(rig,{gait,duration:4,turn:.3});
 measure(`${cast}/${gait}`,rig,f=>evaluateLocomotion(rig,plan,f,60),241);
}
const rig=createRig();
for(const id of ['idle','crouch','sit','stand','jump','turn','crawl','climb'])measure(id,rig,f=>evaluateMotion(rig,id,f,60),241);
for(const direction of ['up','down']){
 const plan=createStairPlan(rig,{direction,count:4,duration:5});
 measure('stairs/'+direction,rig,f=>evaluateStairs(rig,plan,f,60),300,plan.ground);
}
const report={coordinateUnits:'world units; planted speed in units/second',sequences};
fs.writeFileSync('../docs/evidence/phase3-motion-validation.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({sequences:sequences.length,samples:sequences.reduce((n,s)=>n+s.frames,0),flagged:sequences.filter(s=>Object.keys(s.issueCounts).length)}));

const {test}=require('node:test');
const assert=require('node:assert/strict');

test('portrait framing places the subject on the selected third',()=>{
  const {evaluateShot,projectPoint,THIRDS}=require('../.test-build/camera');
  const camera=evaluateShot({size:'medium',subject:()=>[0,2,0],anchor:THIRDS.upperRight},25,30,9/16);
  const point=projectPoint(camera,[0,2,0],9/16);
  assert.ok(Math.abs(point.x-2/3)<1e-6);
  assert.ok(Math.abs(point.y-1/3)<1e-6);
});

test('shot evaluation is seekable and avoids a supplied view blocker',()=>{
  const {evaluateShot,inspectShot}=require('../.test-build/camera');
  const shot={size:'wide',subject:t=>[t*.4,1.7,0],keys:[{time:0,yaw:0},{time:2,yaw:.2}],
    obstacles:[{min:[-.8,0,2],max:[1,4,4]}]};
  const a=evaluateShot(shot,30,30,9/16);
  evaluateShot(shot,55,30,9/16);
  assert.deepEqual(a,evaluateShot(shot,60,60,9/16));
  assert.deepEqual(inspectShot(a,[[.4,1.7,0]],9/16,shot.obstacles),[]);
});

test('weather is frame deterministic and impacts stop at their lifetime',()=>{
  const {sampleParticles}=require('../.test-build/cinematicEffects');
  const rain={kind:'rain',count:20,seed:42,wind:[1,0,0]};
  assert.deepEqual(sampleParticles(rain,12,30),sampleParticles(rain,24,60));
  const burst={kind:'splash',count:12,start:.5,duration:1};
  assert.equal(sampleParticles(burst,14,30).length,0);
  assert.ok(sampleParticles(burst,18,30).length>0);
  assert.ok(sampleParticles(burst,18,30).every(p=>p.position[1]>=0));
  assert.equal(sampleParticles(burst,45,30).length,0);
});

test('transition endpoints preserve the outgoing and incoming scenes exactly',()=>{
  const {transitionAt}=require('../.test-build/cinematicTimeline');
  for(const kind of ['cut','match','dissolve','camera','occlusion','zoom','fade']){
    const spec={kind,start:2,duration:1};
    assert.equal(transitionAt(spec,59,30).incoming,0);
    const end=transitionAt(spec,90,30);
    assert.equal(end.incoming,1);
    assert.equal(end.cover,0);
    assert.equal(end.scale,1);
  }
  assert.equal(transitionAt({kind:'fade',start:2,duration:1},75,30).cover,1);
});

test('visibility planning chooses one clear heading for a complete take',()=>{
  const {evaluateShot,planShotVisibility,inspectShot}=require('../.test-build/camera');
  const {cameraMotion}=require('../.test-build/composition');
  const subject=t=>[t*.2,1.7,0],obstacles=[{min:[-.25,0,2],max:[.45,4,4]}];
  const aspect=9/16,range={startFrame:0,endFrame:60,fps:30,aspect};
  const take=planShotVisibility({size:'wide',subject,obstacles},range);
  assert.ok(take&&take.offset!==0);
  let previous;
  for(let frame=0;frame<=60;frame++){
    const view=evaluateShot(take.shot,frame,30,aspect);
    assert.deepEqual(inspectShot(view,[subject(frame/30)],aspect,obstacles),[]);
    if(previous)assert.ok(cameraMotion(previous,view,1/30).travelPerSecond<.21);
    previous=view;
  }
});

test('POV framing preserves the authored eye position and composition flags caption overlap',()=>{
  const {evaluateShot}=require('../.test-build/camera');
  const {measureComposition,leadingLineError}=require('../.test-build/composition');
  const aspect=9/16;
  const view=evaluateShot({size:'wide',angle:'pov',eye:()=>[0,2,0],subject:()=>[0,2,8],anchor:[.4,.33]},0,30,aspect);
  assert.deepEqual(view.position,[0,2,0]);
  const report=measureComposition(view,aspect,[{points:[[-1,.4,8],[1,3,8]]}]);
  assert.equal(report.captionClear,false);
  assert.ok(leadingLineError(view,aspect,[[-1,2,8],[1,2,8]],[0,2,8])<1e-9);
});

test('every particle recipe is bounded and electrical arcs meet authored endpoints',()=>{
  const {sampleParticles,sampleArc}=require('../.test-build/cinematicEffects');
  for(const kind of ['rain','snow','mist','dust','fire','smoke','sparks','splash','debris','wind','impact','motes']){
    const samples=sampleParticles({kind,count:1600},3,30);
    assert.ok(samples.length>0&&samples.length<=1200,kind);
    assert.ok(samples.every(p=>p.opacity>=0&&p.opacity<=1&&p.position.every(Number.isFinite)),kind);
  }
  const cue={kind:'lightning',origin:[2,6,0],end:[3,0,-1],duration:.3};
  const result=sampleArc(cue,2,30);
  assert.deepEqual(result.lines[0][0],cue.origin);
  assert.deepEqual(result.lines[0].at(-1),cue.end);
  assert.deepEqual(sampleArc(cue,10,30).lines,[]);
});

test('lighting transitions preserve preset endpoints and blend working lights',()=>{
  const {blendLightRigs,LIGHT_RIGS}=require('../.test-build/cinematicLight');
  const {night,daylight}=LIGHT_RIGS;
  assert.deepEqual(blendLightRigs(night,daylight,0),night);
  assert.deepEqual(blendLightRigs(night,daylight,1),daylight);
  const mid=blendLightRigs(night,daylight,.5);
  assert.ok(night.key.intensity<mid.key.intensity&&mid.key.intensity<daylight.key.intensity);
  assert.ok(mid.fog.near<mid.fog.far);
});

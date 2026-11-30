const {test}=require('node:test');
const assert=require('node:assert/strict');
const fixture=()=>({version:1,id:'test',title:'Test',context:'A person studies a lantern.',duration:4,fps:30,
  actors:[{id:'a',profile:'engineer',position:[0,.025,0],yaw:0}],objects:[],
  scenes:[{id:'room',start:0,end:4,objective:'Study the light',environment:'laboratory',lighting:'laboratory',
    actors:['a'],objects:[],shots:[{id:'view',start:0,end:4,intent:'establish',motivation:'Locate the subject',
      subject:{actor:'a',point:'body'},protect:[{actor:'a',point:'head'},{actor:'a',point:'root'}]}]}]});

test('three story productions pass full-frame preflight and preserve their specifications',()=>{
  const {PRODUCTIONS}=require('../.test-build/productions');
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  assert.equal(Object.keys(PRODUCTIONS).length,3);
  for(const spec of Object.values(PRODUCTIONS)){
    assert.ok(spec.duration>=25&&spec.duration<=45);
    const before=JSON.stringify(spec),c=compileProduction(spec),report=preflightProduction(c);
    assert.equal(report.ok,true,JSON.stringify(report.issues));
    assert.ok(c.allShots.length>=5);assert.equal(JSON.stringify(spec),before);
  }
});
test('circuit current requires a closed contact and the rendered handle matches the contact target',()=>{
  const {circuitState}=require('../.test-build/concepts');
  const keys=[{time:0,value:0},{time:2,value:1},{time:4,value:1},{time:6,value:0}];
  assert.equal(circuitState(keys,0).powered,false);assert.equal(circuitState(keys,3).powered,true);
  assert.equal(circuitState(keys,6).powered,false);
  assert.ok(circuitState(keys,3).handle.every((v,i)=>Math.abs(v-[.15,1.8,.14][i])<1e-12));
});

test('scene parsing reports paths for missing assets, unknown fields and nonfinite coordinates',()=>{
  const {parseProduction}=require('../.test-build/sceneSpec');
  for(const mutate of [s=>s.actors[0].profile='missing',s=>s.actors[0].position[0]=NaN,
    s=>s.scenes[0].shots[0].typo=true,s=>s.scenes[0].environment='missing']){
    const s=fixture();mutate(s);const r=parseProduction(s);assert.equal(r.ok,false);assert.ok(r.issues[0].path.length);
  }
  assert.equal(parseProduction(fixture()).ok,true);
});
test('scene validation rejects gaps, duplicate identities, unresolved references and overlapping ownership',()=>{
  const {parseProduction}=require('../.test-build/sceneSpec');
  for(const mutate of [s=>s.scenes[0].shots[0].start=.5,s=>s.actors.push({...s.actors[0]}),
    s=>s.scenes[0].actors=['ghost'],s=>s.scenes[0].shots[0].end=0,
    s=>s.actors[0].gestures=[{id:'waving',start:0,end:3},{id:'pointing',start:2,end:4}],
    s=>s.scenes[0].shots[0].transition={kind:'dissolve',duration:5}]){
    const s=fixture();mutate(s);assert.equal(parseProduction(s).ok,false,JSON.stringify(s));
  }
});
test('director preserves world state across cuts and equivalent fps seeks',()=>{
  const {compileProduction}=require('../.test-build/director');
  const s=fixture();s.actors[0].travel=[{start:0,end:3,gait:'walk',speed:.4}];
  const first=s.scenes[0].shots[0];first.end=2;
  s.scenes[0].shots.push({...first,id:'detail',start:2,end:4,intent:'reveal'});
  const c=compileProduction(s),a=c.evaluate(60,30);c.evaluate(110,30);
  assert.deepEqual(c.evaluate(120,60).actors,a.actors);
  assert.equal(a.shot.id,'detail');
  assert.ok(a.actors.a.sample.transform.position[2]>.3);
  assert.ok(Math.abs(c.actorAt('a',2.001).sample.transform.position[2]-c.actorAt('a',1.999).sample.transform.position[2])<.002);
  assert.deepEqual(c.actorAt('a',3).sample.transform,c.actorAt('a',4).sample.transform);
});
test('attachment release preserves the world transform and does not follow the former owner',()=>{
  const {compileProduction}=require('../.test-build/director');
  const s=fixture();s.actors[0].travel=[{start:0,end:4,gait:'walk',speed:.4}];
  s.objects=[{id:'lamp',asset:'lantern',position:[0,0,0],anchor:'grip',scale:.7,
    heldBy:{actor:'a',socket:'handL'},ownership:[{time:2}]}];s.scenes[0].objects=['lamp'];
  const c=compileProduction(s),at=t=>c.objectAt('lamp',t).matrix.elements;
  assert.ok(at(1.999).every((v,i)=>Math.abs(v-at(2)[i])<.003));assert.deepEqual(at(2),at(3.8));
});
test('preflight exposes impossible contacts, camera crop, collisions and floating props',()=>{
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  const s=fixture();s.actors[0].reaches=[{side:'L',start:0,end:4,keys:[{time:0,value:[8,8,8]}]}];
  s.scenes[0].obstacles=[{id:'solid',min:[-.5,0,-.5],max:[.5,2,.5]}];
  s.scenes[0].shots[0].camera={size:'extreme',keys:[{time:0,distance:.5}]};
  s.objects=[{id:'floating',asset:'crate',position:[2,2,0],supportY:0}];s.scenes[0].objects=['floating'];
  const report=preflightProduction(compileProduction(s));
  for(const code of ['unreachable','framing','collision','unsupported'])assert.ok(report.issues.some(i=>i.code===code),code);
  assert.equal(report.ok,false);
});

test('automatic framing uses one reported correction for the entire shot without mutating authored cameras',()=>{
  const {compileProduction}=require('../.test-build/director');
  const s=fixture();s.scenes[0].shots[0].protect.push({position:[4,3,0]});
  const c=compileProduction(s);
  assert.ok(c.cameraAdjustments.length>0);
  assert.equal(c.cameraAdjustments[0].shot,'view');
  const {inspectShot}=require('../.test-build/camera');
  for(const t of [0,2,3.9])assert.deepEqual(inspectShot(c.evaluate(t*30).camera,[[4,3,0]],9/16),[]);
  assert.equal(s.scenes[0].shots[0].camera,undefined);
});
test('preflight rejects a hand grabbing a distant prop even when attachment matrices stay continuous',()=>{
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  const s=fixture();s.objects=[{id:'lamp',asset:'lantern',anchor:'grip',position:[5,.75,0],ownership:[{time:1,owner:{actor:'a',socket:'handL'}}]}];
  s.scenes[0].objects=['lamp'];
  const report=preflightProduction(compileProduction(s));
  assert.ok(report.issues.some(i=>i.code==='attachment-contact'));
});

test('ingestion rejects inherited asset sockets and ambiguous time-zero ownership',()=>{
  const {parseProduction}=require('../.test-build/sceneSpec');
  for(const anchor of ['constructor','toString','__proto__']){
    const s=fixture();s.objects=[{id:'x',asset:'lantern',position:[0,0,0],anchor}];
    assert.equal(parseProduction(s).ok,false,anchor);
  }
  const s=fixture();s.objects=[{id:'x',asset:'lantern',position:[0,0,0],heldBy:{actor:'a',socket:'handL'},ownership:[{time:0}]}];
  assert.equal(parseProduction(s).ok,false);
});
test('concept identities cannot silently bind a reach to another scene',()=>{
  const {parseProduction}=require('../.test-build/sceneSpec');
  const s=fixture();s.scenes[0].end=2;s.scenes[0].shots[0].end=2;
  s.scenes[0].concepts=[{id:'switch',kind:'circuit',position:[0,0,0],switch:[{time:0,value:0}]}];
  s.scenes.push({...s.scenes[0],id:'second',start:2,end:4,concepts:[{id:'switch',kind:'circuit',position:[9,0,0],switch:[{time:2,value:0}]}],
    shots:[{...s.scenes[0].shots[0],id:'second-view',start:2,end:4}]});
  assert.equal(parseProduction(s).ok,false);
});
test('outgoing shot tracking continues during overlap and its obstruction remains checked',()=>{
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  const s=fixture();s.actors[0].travel=[{start:0,end:4,gait:'walk',speed:.4}];
  s.scenes[0].shots[0].end=2;s.scenes[0].shots[0].camera={size:'wide'};
  s.scenes[0].shots.push({...s.scenes[0].shots[0],id:'next',start:2,end:4,transition:{kind:'dissolve',duration:.5}});
  let c=compileProduction(s),scene=c.spec.scenes[0],shot=scene.shots[0];
  assert.ok(c.shotAt(scene,shot,2.4).target[2]-c.shotAt(scene,shot,2).target[2]>.12);
  s.scenes[0].obstacles=[{id:'wall',min:[-.4,0,4],max:[.4,4,5]}];
  c=compileProduction(s);const report=preflightProduction(c);
  assert.ok(report.issues.some(i=>i.code==='transition-occluded'));
});

test('geometrically invalid camera targets produce a frame-indexed preflight report',()=>{
  const {compileProduction}=require('../.test-build/director');
  const {preflightProduction}=require('../.test-build/sceneValidation');
  const s=fixture();s.scenes[0].shots[0].camera={angle:'pov',eye:{actor:'a',point:'body'}};
  const report=preflightProduction(compileProduction(s));
  assert.equal(report.ok,false);assert.equal(report.issues[0].code,'evaluation');
  assert.equal(report.issues[0].firstFrame,0);assert.match(report.issues[0].message,/separated/);
});

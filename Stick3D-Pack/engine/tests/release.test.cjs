const {test}=require('node:test');
const assert=require('node:assert/strict');
test('explicit required audio is checked even without a legacy manifest',async()=>{
 const {validateAssets}=await import('../scripts/assets.mjs');
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-assets-'));
 try{assert.throws(()=>validateAssets(dir,'custom',['missing.wav']),/Missing required asset/);}
 finally{fs.rmdirSync(dir);}
});
test('release quality names retain legacy budgets',()=>{
 const {CINEMA_QUALITY:q}=require('../.test-build/cinematicTimeline');
 assert.deepEqual(q.standard,q.cinema);assert.deepEqual(q.cinematic,q.hero);
 assert.ok(q.preview.particles<q.standard.particles&&q.standard.shadowSize<q.cinematic.shadowSize);
});
test('auto-frame invalid cameras and misspelled material slots cannot bypass diagnostics',()=>{
 const {parseProduction}=require('../.test-build/sceneSpec');
 const {compileProduction}=require('../.test-build/director');
 const {preflightProduction}=require('../.test-build/sceneValidation');
 const {PRODUCTIONS}=require('../.test-build/productions');
 const spec=structuredClone(PRODUCTIONS.ScienceV5);
 spec.scenes[0].shots[0].camera={angle:'pov',eye:spec.scenes[0].shots[0].subject,autoFrame:true};
 const parsed=parseProduction(spec);
 if(parsed.ok){const report=preflightProduction(compileProduction(spec));assert.equal(report.ok,false);}
 spec.objects[0].materials={gloow:{color:'#ff0000'}};
 assert.equal(parseProduction(spec).ok,false);
});
test('caption groups use output fps, respect gaps and never show future words',()=>{
 const {captionAt}=require('../.test-build/media');
 const words=[{text:'Switch',start:1,end:1.4},{text:'closed.',start:1.5,end:2},{text:'Light!',start:3,end:3.5}];
 assert.equal(captionAt(words,0,30),null);
 assert.equal(captionAt(words,30,30).text,'Switch closed');
 assert.deepEqual(captionAt(words,45,30),captionAt(words,90,60));
 assert.equal(captionAt(words,75,30),null);assert.equal(captionAt(words,105,30),null);
});
test('media ingestion rejects unsafe audio paths, missing captions and invalid word times',()=>{
 const {parseProduction}=require('../.test-build/sceneSpec');
 const {PRODUCTIONS}=require('../.test-build/productions');
 const spec=structuredClone(PRODUCTIONS.ScienceV5);
 for(const audio of ['../secret.wav','https://example.com/a.wav','C:/a.wav','x\\..\\a.wav'])
  assert.equal(parseProduction({...spec,media:{audio}}).ok,false,audio);
 assert.equal(parseProduction({...spec,captions:true}).ok,false);
 assert.equal(parseProduction({...spec,media:{words:[{text:'late',start:29,end:31}]}}).ok,false);
 assert.equal(parseProduction({...spec,quality:'standard',captions:true,media:{audio:'voice.wav',words:[{text:'Hello',start:0,end:1}]}}).ok,true);
});

const {test}=require('node:test'),assert=require('node:assert/strict');
test('PBR map roles include displacement and texture choice fits actual cached variants',()=>{
 const {texturePlan,selectTextureVariant}=require('../.test-build/hybridRegistry');
 const source={files:{color:{path:'c'},normal:{path:'shared'},displacement:{path:'d'}}};
 assert.deepEqual(texturePlan(source).map(p=>[p.channel,p.color]),[['color',true],['normal',false],['displacement',false]]);
 const variants=[{resolution:1024,bytes:1,id:'small'},{resolution:4096,bytes:16,id:'large'},{resolution:2048,bytes:4,id:'medium'}];
 assert.equal(selectTextureVariant(variants,1600,8).id,'medium');
 assert.equal(selectTextureVariant(variants,3000,20).id,'large');
 assert.throws(()=>selectTextureVariant(variants,1600,.5));
});
test('hybrid registry rejects remote runtime paths, duplicate identities and unreviewed permissions',()=>{
 const {parseHybridRegistry}=require('../.test-build/hybridRegistry');
 const file={path:'hybrid/files/a.glb',sha256:'a'.repeat(64),bytes:10,extension:'glb',sourceUrl:'https://example.org/a'};
 const a={id:'rock',type:'model',name:'Rock',description:'A rock',author:'Author',source:{provider:'user',url:'https://example.org',licenseUrl:'https://example.org/license'},license:'CC0-1.0',permission:'reviewed',commercialUse:true,modificationAllowed:true,attribution:'Author',dimensionsMeters:[1,1,1],normalization:{metersPerUnit:1,upAxis:'Y',note:'Y up'},files:{model:file}};
 assert.equal(parseHybridRegistry({schemaVersion:1,assets:[a]}).assets.length,1);
 for(const path of ['https://a/model.glb','../a','/a','a\\b'])assert.throws(()=>parseHybridRegistry({schemaVersion:1,assets:[{...a,files:{model:{...file,path}}}]}));
 assert.throws(()=>parseHybridRegistry({schemaVersion:1,assets:[a,a]}));
 assert.throws(()=>parseHybridRegistry({schemaVersion:1,assets:[{...a,commercialUse:false}]}));
});
test('ultra and scene-specific budgets/grades are explicit while legacy defaults remain stable',()=>{
 const {CINEMA_QUALITY}=require('../.test-build/cinematicTimeline');
 assert.ok(CINEMA_QUALITY.ultra.shadowSize>CINEMA_QUALITY.cinematic.shadowSize);
 const {parseProduction}=require('../.test-build/sceneSpec');
 const {PRODUCTIONS}=require('../.test-build/productions');
 const s=structuredClone(PRODUCTIONS.ScienceV5);s.quality='ultra';s.scenes[0].quality='standard';s.scenes[0].grade={vibrance:.2,whiteBalance:[1.03,1,.95],shadowTint:'#193555',highlightTint:'#ffdeb1'};
 assert.equal(parseProduction(s).ok,true);
});

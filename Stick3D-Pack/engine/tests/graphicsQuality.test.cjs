const {test}=require('node:test');
const assert=require('node:assert/strict');

test('shadow stabilization snaps only light-space axes and preserves key direction',()=>{
 const {stableShadowFrame}=require('../.test-build/shadowProjection');
 const view=stableShadowFrame([.004,1.003,2],[0,0,8],8,1024);
 assert.deepEqual(view.target,[0,1,2]);
 assert.deepEqual(view.position,[0,1,10]);
 assert.deepEqual(stableShadowFrame([.005,1.004,2],[0,0,8],8,1024),view);
 const vertical=stableShadowFrame([1.001,2,3.002],[0,8,0],8,1024);
 assert.ok([...vertical.target,...vertical.position].every(Number.isFinite));
 assert.deepEqual(vertical.position.map((v,i)=>v-vertical.target[i]),[0,8,0]);
 assert.throws(()=>stableShadowFrame([0,0,0],[0,0,0],8,1024));
});

test('botanical scatter keeps full plants outside the action corridor and is seek independent',()=>{
 const {botanicalPlacement}=require('../.test-build/scenicLayout');
 const plants=botanicalPlacement({seed:'test-garden',count:64,width:24,depth:28,corridor:2.5});
 assert.ok(plants.length>20);
 for(const p of plants){
  assert.ok(Math.abs(p.position[0])-p.scale>=2.5);
  assert.ok(p.position[2]>=-28&&p.position[2]<=3);
 }
 botanicalPlacement({seed:'another-garden',count:20,width:24,depth:28,corridor:2.5});
 assert.deepEqual(plants,botanicalPlacement({seed:'test-garden',count:64,width:24,depth:28,corridor:2.5}));
 assert.throws(()=>botanicalPlacement({seed:1,count:10,width:-1,depth:20,corridor:2}));
});

test('botanical roots use the authored support surface instead of a fixed floating height',()=>{
 const {botanicalPlacement}=require('../.test-build/scenicLayout');
 const plants=botanicalPlacement({seed:4,count:8,width:20,depth:20,heightAt:()=>2});
 assert.equal(plants.length,8);
 assert.ok(plants.every(p=>p.position[1]===2));
 assert.throws(()=>botanicalPlacement({seed:4,count:8,width:20,depth:20,heightAt:()=>NaN}));
});

test('leaf geometry has a raised midrib, continuous UVs and valid indexed triangles',()=>{
 const {leafBladeData}=require('../.test-build/scenicLayout');
 const leaf=leafBladeData(12);
 assert.equal(leaf.positions.length,13*3*3);
 assert.equal(leaf.uvs.length,13*3*2);
 assert.equal(leaf.indices.length,12*12);
 assert.ok(Array.from(leaf.positions).every(Number.isFinite));
 assert.ok(Array.from(leaf.indices).every(i=>i>=0&&i<39));
 assert.ok(leaf.positions[6*9+4]>leaf.positions[6*9+1]);
 assert.deepEqual(Array.from(leaf.uvs.slice(0,2)),[0,0]);
 assert.deepEqual(Array.from(leaf.uvs.slice(-2)),[1,1]);
 // A unit-radius root exclusion encloses every vertex after plant scaling, for any wind rotation.
 for(let i=0;i<leaf.positions.length;i+=3)assert.ok(Math.hypot(leaf.positions[i]*.55,leaf.positions[i+1]*.7,leaf.positions[i+2]*.55)<1);
});

test('procedural surface recipes reject corrupt inputs and wet stone reduces roughness',()=>{
 const {buildProceduralTextures}=require('../.test-build/proceduralMaterials');
 assert.throws(()=>buildProceduralTextures({kind:'stone',wetness:NaN}));
 assert.throws(()=>buildProceduralTextures({kind:'stone',repeat:[0,1]}));
 const dry=buildProceduralTextures({kind:'stone',seed:42});
 const wet=buildProceduralTextures({kind:'stone',seed:42,wetness:.8});
 const again=buildProceduralTextures({kind:'stone',seed:42});
 try{
  assert.deepEqual(dry.map.image.data,again.map.image.data);
  let d=0,w=0;
  for(let i=0;i<dry.roughnessMap.image.data.length;i+=4){d+=dry.roughnessMap.image.data[i];w+=wet.roughnessMap.image.data[i];}
  assert.ok(w<d*.8);
 }finally{dry.dispose();wet.dispose();again.dispose();}
});

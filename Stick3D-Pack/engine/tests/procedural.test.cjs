const test = require('node:test');
const assert = require('node:assert/strict');
const api = () => require('../.test-build/procedural.js');

test('seeded terrain is reproducible, varies by seed, and has indexed upward normals', () => {
  const {generateTerrain,terrainHeightAt} = api();
  const params = {seed:'ridge',width:20,depth:16,segmentsX:12,segmentsZ:10,amplitude:3};
  const a=generateTerrain(params), b=generateTerrain(params), c=generateTerrain({...params,seed:'other'});
  assert.deepEqual(a,b);
  assert.notDeepEqual(a.positions,c.positions);
  assert.equal(a.positions.length,13*11*3);
  assert.equal(a.indices.length,12*10*6);
  for(let i=0;i<a.normals.length;i+=3) {
    assert.ok(Math.abs(Math.hypot(...a.normals.slice(i,i+3))-1)<1e-5);
    assert.ok(a.normals[i+1]>0);
    assert.ok(Math.abs(terrainHeightAt(params,a.positions[i],a.positions[i+2])-a.positions[i+1])<1e-5);
  }
  const flat=generateTerrain({...params,amplitude:0,baseHeight:2});
  assert.deepEqual(Array.from(flat.normals.slice(0,3)),[0,1,0]);
  const [i,j,k]=flat.indices;
  const p=flat.positions;
  assert.ok((p[j*3+2]-p[i*3+2])*(p[k*3]-p[i*3])-(p[j*3]-p[i*3])*(p[k*3+2]-p[i*3+2])>0);
});

test('scatter respects path corridors, density, sampled height, and minimum spacing', () => {
  const {scatterPoints}=api();
  const params={seed:42,count:100,width:24,depth:20,minSpacing:.7,scale:[.7,1.8],
    exclusionPaths:[{points:[[0,-10],[0,0],[5,10]],radius:2}],
    density:(x)=>x<0?1:0,heightAt:(x,z)=>x*.1+z*.2};
  const a=scatterPoints(params);
  assert.deepEqual(a,scatterPoints(params));
  assert.equal(a.length,100);
  assert.notDeepEqual(a,scatterPoints({...params,seed:43}));
  for(const p of a) {
    const [x,y,z]=p.position;
    assert.ok(x<0);
    if(z<=0) assert.ok(x<=-2);
    const t=Math.max(0,Math.min(1,(x*5+z*10)/125));
    assert.ok(Math.hypot(x-5*t,z-10*t)>=2);
    assert.equal(y,x*.1+z*.2);
    assert.ok(p.scale>=.7&&p.scale<=1.8);
    for(const q of a) if(q!==p) assert.ok(Math.hypot(x-q.position[0],z-q.position[2])>=.7-1e-9);
  }
  assert.deepEqual(scatterPoints({...params,density:()=>0}),[]);
});

test('wind and waves are finite pure frame-derived samples, including seeks', () => {
  const {windAt,waveAt}=api();
  const options={seed:'storm',strength:.4,speed:1.2};
  const a=windAt([2,3,-4],1.5,options);
  windAt([2,3,-4],8,options);
  assert.deepEqual(a,windAt([2,3,-4],1.5,options));
  assert.notDeepEqual(a,windAt([2,3,-4],2,options));
  assert.ok(a.every(Number.isFinite));
  assert.deepEqual(windAt([2,3,-4],2,{strength:0}),[0,0,0]);
  const w=waveAt(2,-3,1.5,{amplitude:.2});
  assert.equal(w,waveAt(2,-3,1.5,{amplitude:.2}));
  assert.notEqual(w,waveAt(2,-3,2,{amplitude:.2}));
  assert.equal(waveAt(2,-3,2,{amplitude:0}),0);
  assert.ok(Math.abs(w)<=.2);
});

test('invalid procedural inputs fail before allocating or producing NaNs', () => {
  const {generateTerrain,scatterPoints,windAt,waveAt}=api();
  assert.throws(()=>generateTerrain({seed:1,width:0,depth:2}),/width/i);
  assert.throws(()=>generateTerrain({seed:1,width:2,depth:2,segmentsX:1.2}),/segment/i);
  assert.throws(()=>scatterPoints({seed:1,width:2,depth:2,count:-1}),/count/i);
  assert.throws(()=>scatterPoints({seed:1,width:2,depth:2,count:1,density:()=>NaN}),/density/i);
  assert.throws(()=>windAt([0,0,0],NaN),/time/i);
  assert.throws(()=>waveAt(0,0,0,{wavelength:0}),/wavelength/i);
});

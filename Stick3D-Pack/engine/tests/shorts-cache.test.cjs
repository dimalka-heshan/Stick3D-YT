const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function film() {
  const shot = (id, start, end) => ({id, start, end, transition:{kind:'cut',duration:0}});
  return {fps:30,duration:3,captions:false,actors:[],objects:[],scenes:[
    {id:'set-a', concepts:[], shots:[shot('a',0,1),shot('b',1,2)]},
    {id:'set-b', concepts:[], shots:[shot('c',2,3)]},
  ]};
}

test('camera edits redraw one shot and any transition that shows it', async () => {
  const {pictureChunks}=await import('../scripts/shorts-cache.mjs');
  const spec=film();
  spec.scenes[1].shots[0].transition={kind:'dissolve',duration:.2};
  const keys=()=>pictureChunks(spec,'renderer',{},()=>null).map(c=>c.key);
  const before=keys();
  spec.scenes[0].shots[1].camera={keys:[{time:0,distance:9}]};
  const after=keys();
  assert.equal(before[0],after[0]);
  assert.notEqual(before[1],after[1]);
  assert.notEqual(before[2],after[2]);
});

test('audio replacements reuse picture and asset replacements invalidate only their scene', async () => {
  const {pictureChunks}=await import('../scripts/shorts-cache.mjs');
  const spec=film();
  const keys=assets=>pictureChunks(spec,'renderer',assets,()=>null).map(c=>c.key);
  const before=keys({'set-b':['old hash']});
  spec.media={audio:'shorts-media/replacement.wav'};
  assert.deepEqual(keys({'set-b':['old hash']}),before);
  const after=keys({'set-b':['new hash']});
  assert.deepEqual(after.slice(0,2),before.slice(0,2));
  assert.notEqual(after[2],before[2]);
});

test('caption changes only invalidate frames whose projected caption changes', async () => {
  const {pictureChunks}=await import('../scripts/shorts-cache.mjs');
  const {captionAt}=require('../.test-build/media');
  const spec=film();
  spec.captions=true;
  spec.media={words:[{text:'Before',start:1.1,end:1.5}]};
  const keys=()=>pictureChunks(spec,'renderer',{},captionAt).map(c=>c.key);
  const before=keys();
  spec.media.words[0].text='After';
  const after=keys();
  assert.equal(before[0],after[0]);
  assert.notEqual(before[1],after[1]);
  assert.equal(before[2],after[2]);
});

test('truncated cache entries are rejected even with a valid marker', async () => {
  const {readCache,fileDigest}=await import('../scripts/shorts-cache.mjs');
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'stick3d-test-'));
  try {
    const picture=path.join(directory,'clip.mp4'), marker=path.join(directory,'report.json');
    const profile={fps:30,width:1080,height:1920}, chunk={key:'cut',start:0,end:29};
    fs.writeFileSync(picture,'complete picture bytes');
    fs.writeFileSync(marker,JSON.stringify({...profile,key:chunk.key,frames:30,sha256:fileDigest(picture)}));
    assert.equal(readCache(picture,marker,chunk,profile),true);
    fs.truncateSync(picture,4);
    assert.equal(readCache(picture,marker,chunk,profile),false);
  } finally { fs.rmSync(directory,{recursive:true,force:true}); }
});

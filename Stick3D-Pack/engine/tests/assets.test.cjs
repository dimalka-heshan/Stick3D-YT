const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
test('video preflight exposes missing required audio instead of entering a stalled render',async()=>{
 const {validateAssets}=await import('../scripts/assets.mjs');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'stick3d-assets-'));
 try{
  fs.mkdirSync(path.join(temp,'public'));
  fs.writeFileSync(path.join(temp,'render-assets.json'),JSON.stringify({Production:['mix.wav']}));
  assert.throws(()=>validateAssets(temp,'Production'),/mix\.wav/);
  fs.writeFileSync(path.join(temp,'public/mix.wav'),'test fixture');
  assert.doesNotThrow(()=>validateAssets(temp,'Production'));
 }finally{
  assert.ok(path.resolve(temp).startsWith(path.resolve(os.tmpdir())+path.sep+'stick3d-assets-'));
  fs.rmSync(temp,{recursive:true,force:true});
 }
});
